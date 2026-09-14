import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Injectable, Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { WaiterAssignmentService } from '../tables/waiter-assignment.service';
import { WaiterGateway } from '../waiter/waiter.gateway';
import { StatusGateway } from '../status/status.gateway';

// Mirrors Prisma's InputJsonValue — avoids importing internal generated types
type JsonInput =
  | string
  | number
  | boolean
  | { [k: string]: JsonInput }
  | JsonInput[];

interface GroupMember {
  socketId: string;
  nickname: string;
}

interface GroupCartItem {
  menuItemId: number;
  name: string;
  price: number;
  imageUrl: string | null;
  category: string;
  estimatedPrepTime: number;
  aiTags: string[];
  isAvailable: boolean;
  quantity: number;
  addedBy: string;
}

interface GroupSession {
  tableNumber: string;
  dbSessionId: string;
  members: GroupMember[];
  cart: GroupCartItem[];
  createdAt: number;
  isExpress?: boolean;
  expressToggledBy?: string;
}

@Injectable()
@WebSocketGateway({
  namespace: '/group',
  cors: {
    origin: true,
    credentials: true,
  },
})
export class GroupOrderGateway implements OnGatewayDisconnect {
  private readonly logger = new Logger(GroupOrderGateway.name);

  @WebSocketServer()
  private readonly server: Server;

  private readonly sessions = new Map<string, GroupSession>();
  private readonly socketMap = new Map<string, string>();
  /** Debounced DB cart-sync timers (500 ms after last mutation) */
  private readonly syncTimers = new Map<string, NodeJS.Timeout>();
  /** Grace-period timers before broadcasting member removal (handles browser refresh) */
  private readonly disconnectTimers = new Map<string, NodeJS.Timeout>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly waiterAssignment: WaiterAssignmentService,
    private readonly waiterGateway: WaiterGateway,
    private readonly statusGateway: StatusGateway,
  ) {}

  // ── Disconnect ─────────────────────────────────────────────────────────────

  handleDisconnect(socket: Socket): void {
    const tableNumber = this.socketMap.get(socket.id);
    if (!tableNumber) return;

    this.socketMap.delete(socket.id);
    const session = this.sessions.get(tableNumber);
    if (!session) return;

    const member = session.members.find((m) => m.socketId === socket.id);
    session.members = session.members.filter((m) => m.socketId !== socket.id);

    if (!member) return;

    this.logger.log(
      `[disconnect] "${member.nickname}" (${socket.id}) · table ${tableNumber} · ${session.members.length} remaining`,
    );

    // 3-second grace period: if the same nickname reconnects within 3 s
    // (e.g. browser refresh) we skip the member-removed broadcast so other
    // tabs don't see a spurious leave/join flicker.
    const timerKey = `${tableNumber}:${member.nickname}`;
    const existing = this.disconnectTimers.get(timerKey);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      this.disconnectTimers.delete(timerKey);
      const s = this.sessions.get(tableNumber);
      if (!s || s.members.some((m) => m.nickname === member.nickname)) return;

      this.server.to(`table:${tableNumber}`).emit('group:members_updated', {
        members: s.members.map(({ nickname }) => ({ nickname })),
      });

      if (s.members.length === 0) {
        setTimeout(
          () => {
            const sess = this.sessions.get(tableNumber);
            if (sess && sess.members.length === 0) {
              this.sessions.delete(tableNumber);
              this.logger.log(
                `[cleanup] session for table ${tableNumber} expired`,
              );
            }
          },
          10 * 60 * 1_000,
        );
      }
    }, 15_000); // 15 s — covers slow mobile page reloads

    this.disconnectTimers.set(timerKey, timer);
  }

  // ── Join ──────────────────────────────────────────────────────────────────

  @SubscribeMessage('group:join')
  async handleJoin(
    @MessageBody() payload: { tableNumber: string; nickname: string },
    @ConnectedSocket() socket: Socket,
  ): Promise<void> {
    const { tableNumber, nickname } = payload;

    // Cancel pending disconnect timer for this nickname (reconnect after refresh)
    const timerKey = `${tableNumber}:${nickname}`;
    const pending = this.disconnectTimers.get(timerKey);
    if (pending) {
      clearTimeout(pending);
      this.disconnectTimers.delete(timerKey);
    }

    // Leave any previous table room
    const prev = this.socketMap.get(socket.id);
    if (prev && prev !== tableNumber) {
      await socket.leave(`table:${prev}`);
      const prevSession = this.sessions.get(prev);
      if (prevSession) {
        prevSession.members = prevSession.members.filter(
          (m) => m.socketId !== socket.id,
        );
        this.server.to(`table:${prev}`).emit('group:members_updated', {
          members: prevSession.members.map(({ nickname: n }) => ({
            nickname: n,
          })),
        });
      }
    }

    // Resolve canonical tableNumber from DB (handles QR-code casing/format drift)
    const registeredTable = await this.prisma.db.restaurantTable.findUnique({
      where: { tableNumber },
      select: { tableNumber: true },
    });

    if (!registeredTable) {
      this.logger.warn(
        `[group:join] table "${tableNumber}" not in RestaurantTable — proceeding with raw value`,
      );
    }

    const canonicalTableNumber = registeredTable?.tableNumber ?? tableNumber;

    // ── DB: find or create ACTIVE TableSession ────────────────────────────
    let dbSession = await this.prisma.db.tableSession.findFirst({
      where: { tableNumber: canonicalTableNumber, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    });

    const isNewSession = !dbSession;

    if (!dbSession) {
      dbSession = await this.prisma.db.tableSession.create({
        data: {
          tableNumber: canonicalTableNumber,
          members: [nickname],
          status: 'ACTIVE',
        },
      });
    }

    // ── In-memory session ─────────────────────────────────────────────────
    if (!this.sessions.has(canonicalTableNumber)) {
      // Restore cart from DB — covers server restart or >10 min gap
      const savedCart = Array.isArray(dbSession.groupCart)
        ? (dbSession.groupCart as unknown as GroupCartItem[])
        : [];

      this.sessions.set(canonicalTableNumber, {
        tableNumber: canonicalTableNumber,
        dbSessionId: dbSession.id,
        members: [],
        cart: savedCart,
        createdAt: Date.now(),
      });
    }

    const session = this.sessions.get(canonicalTableNumber)!;
    session.dbSessionId = dbSession.id;

    // Remove any stale entry for this exact socket OR for this nickname IF that
    // socket is no longer connected (i.e. it's the same person reconnecting, not
    // a different person who happens to share a nickname).
    const connectedSocketIds = new Set(
      (this.server.sockets as unknown as Map<string, Socket>).keys(),
    );
    session.members = session.members.filter((m) => {
      if (m.socketId === socket.id) return false; // same socket — stale
      if (m.nickname === nickname && !connectedSocketIds.has(m.socketId))
        return false; // same name, stale socket
      return true;
    });

    // Two different guests can't share a nickname while both are live at the
    // table. Since guestNickname is the sole identifier used to attribute
    // cart items, order items, and itemized payments to a specific person, a
    // collision would silently merge two strangers' bills together. Reject
    // the join outright and let the guest pick a different name — rather
    // than silently renaming them, which would confuse split-bill attribution.
    const takenByOthers = session.members.some((m) => m.nickname === nickname);
    if (takenByOthers) {
      this.logger.warn(
        `[group:join] rejected — "${nickname}" already taken at table ${canonicalTableNumber}`,
      );
      socket.emit('group:nickname_taken', {
        nickname,
        message: `Someone at this table is already using the name "${nickname}". Please choose a different name.`,
      });
      return;
    }

    session.members.push({ socketId: socket.id, nickname });
    this.socketMap.set(socket.id, canonicalTableNumber);

    if (isNewSession) {
      void this.waiterAssignment
        .assignWaiter(dbSession.id)
        .catch((err: unknown) =>
          this.logger.warn(
            `assignWaiter failed: ${err instanceof Error ? err.message : String(err)}`,
          ),
        );
      this.waiterGateway.notifyAll();
      this.statusGateway.broadcastToStaff('table:seated', {
        tableNumber: canonicalTableNumber,
      });
    } else if (!dbSession.members.includes(nickname)) {
      dbSession = await this.prisma.db.tableSession.update({
        where: { id: dbSession.id },
        data: { members: { push: nickname } },
      });
    }

    await socket.join(`table:${canonicalTableNumber}`);

    // ── Check for a confirmed order on this session ───────────────────────
    const confirmedOrder = await this.prisma.db.order.findFirst({
      where: { sessionId: dbSession.id, status: 'CONFIRMED' },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        OrderItem: { select: { id: true, menuItemId: true, status: true } },
      },
    });

    const activeOrder = confirmedOrder
      ? {
          orderId: confirmedOrder.id,
          estimatedWait: 0, // exact wait not stored; 0 is fine for a restored session
          items: confirmedOrder.OrderItem.map((i) => ({
            orderItemId: i.id,
            menuItemId: i.menuItemId,
            status: i.status,
          })),
          confirmedCart: Array.isArray(dbSession.confirmedCart)
            ? (dbSession.confirmedCart as unknown as GroupCartItem[])
            : [],
        }
      : null;

    // Send current state only to the joining socket.
    // tableNumber is the canonical form — client must use this for all subsequent events.
    socket.emit('group:cart_synced', {
      cart: session.cart,
      sessionId: session.dbSessionId,
      tableNumber: canonicalTableNumber,
      nickname,
      activeOrder,
      isExpress: session.isExpress ?? false,
      expressToggledBy: session.expressToggledBy ?? null,
    });

    // Broadcast updated member list to everyone in the room
    this.server
      .to(`table:${canonicalTableNumber}`)
      .emit('group:members_updated', {
        members: session.members.map(({ nickname: n }) => ({ nickname: n })),
      });

    this.logger.log(
      `[group:join] "${nickname}" · table ${canonicalTableNumber} · session ${dbSession.id} · ${session.members.length} member(s)`,
    );
  }

  // ── Cart mutations ────────────────────────────────────────────────────────

  @SubscribeMessage('group:cart_add')
  handleCartAdd(
    @MessageBody()
    payload: {
      tableNumber: string;
      nickname: string;
      menuItemId: number;
      name: string;
      price: number;
      imageUrl: string | null;
      category: string;
      estimatedPrepTime: number;
      aiTags: string[];
      isAvailable: boolean;
      quantity: number;
    },
  ): void {
    const session = this.sessions.get(payload.tableNumber);
    if (!session) return;

    const existing = session.cart.find(
      (c) =>
        c.menuItemId === payload.menuItemId && c.addedBy === payload.nickname,
    );

    if (existing) {
      existing.quantity += payload.quantity;
    } else {
      session.cart.push({
        menuItemId: payload.menuItemId,
        name: payload.name,
        price: payload.price,
        imageUrl: payload.imageUrl,
        category: payload.category,
        estimatedPrepTime: payload.estimatedPrepTime,
        aiTags: payload.aiTags,
        isAvailable: payload.isAvailable,
        quantity: payload.quantity,
        addedBy: payload.nickname,
      });
    }

    this.server.to(`table:${payload.tableNumber}`).emit('group:cart_updated', {
      cart: session.cart,
    });
    this.syncCartToDb(payload.tableNumber);
  }

  @SubscribeMessage('group:cart_decrement')
  handleCartDecrement(
    @MessageBody()
    payload: {
      tableNumber: string;
      menuItemId: number;
      nickname: string;
    },
  ): void {
    const session = this.sessions.get(payload.tableNumber);
    if (!session) return;

    const idx = session.cart.findIndex(
      (c) =>
        c.menuItemId === payload.menuItemId && c.addedBy === payload.nickname,
    );
    if (idx === -1) return;

    if (session.cart[idx].quantity <= 1) {
      session.cart.splice(idx, 1);
    } else {
      session.cart[idx].quantity -= 1;
    }

    this.server.to(`table:${payload.tableNumber}`).emit('group:cart_updated', {
      cart: session.cart,
    });
    this.syncCartToDb(payload.tableNumber);
  }

  @SubscribeMessage('group:cart_remove')
  handleCartRemove(
    @MessageBody()
    payload: {
      tableNumber: string;
      menuItemId: number;
      nickname: string;
    },
  ): void {
    const session = this.sessions.get(payload.tableNumber);
    if (!session) return;

    session.cart = session.cart.filter(
      (c) =>
        !(
          c.menuItemId === payload.menuItemId && c.addedBy === payload.nickname
        ),
    );

    this.server.to(`table:${payload.tableNumber}`).emit('group:cart_updated', {
      cart: session.cart,
    });
    this.syncCartToDb(payload.tableNumber);
  }

  @SubscribeMessage('group:cart_clear')
  handleCartClear(@MessageBody() payload: { tableNumber: string }): void {
    const session = this.sessions.get(payload.tableNumber);
    if (!session) return;

    session.cart = [];
    session.isExpress = false;
    session.expressToggledBy = undefined;
    this.server
      .to(`table:${payload.tableNumber}`)
      .emit('group:cart_updated', { cart: [] });

    // Write immediately — clear is definitive, no need to debounce
    this.prisma.db.tableSession
      .update({
        where: { id: session.dbSessionId },
        data: { groupCart: [] },
      })
      .catch((err: unknown) =>
        this.logger.warn(`clearCart DB: ${String(err)}`),
      );
  }

  /** Member toggles Express Priority for the entire table. */
  @SubscribeMessage('group:toggle_express')
  handleToggleExpress(
    @MessageBody()
    payload: {
      tableNumber: string;
      nickname: string;
      isExpress: boolean;
    },
  ): void {
    const session = this.sessions.get(payload.tableNumber);
    if (!session) return;

    session.isExpress = payload.isExpress;
    session.expressToggledBy = payload.isExpress ? payload.nickname : undefined;

    this.server
      .to(`table:${payload.tableNumber}`)
      .emit('group:express_updated', {
        isExpress: payload.isExpress,
        toggledBy: payload.nickname,
      });

    this.logger.log(
      `[group:toggle_express] table ${payload.tableNumber} · "${payload.nickname}" → isExpress: ${payload.isExpress}`,
    );
  }

  /** Customer requests a waiter — notifies the assigned waiter. */
  @SubscribeMessage('group:call_waiter')
  handleCallWaiter(
    @MessageBody() payload: { tableNumber: string; nickname: string },
  ): void {
    this.logger.log(
      `[group:call_waiter] table ${payload.tableNumber} · "${payload.nickname}"`,
    );
    void this.waiterGateway
      .broadcastCall(payload.tableNumber, payload.nickname)
      .catch((err: unknown) =>
        this.logger.warn(
          `broadcastCall failed: ${err instanceof Error ? err.message : String(err)}`,
        ),
      );
  }

  /** Broadcasts to the room that a member has started placing the order. */
  @SubscribeMessage('group:order_placing_broadcast')
  handleOrderPlacingBroadcast(
    @MessageBody() payload: { tableNumber: string; nickname: string },
  ): void {
    this.server.to(`table:${payload.tableNumber}`).emit('group:order_placing', {
      placingBy: payload.nickname,
    });
    this.logger.log(
      `[group:order_placing_broadcast] "${payload.nickname}" is placing on table ${payload.tableNumber}`,
    );
  }

  @SubscribeMessage('group:items_added_broadcast')
  handleItemsAddedBroadcast(
    @MessageBody()
    payload: {
      tableNumber: string;
      placedBy: string;
      cartSnapshot: GroupCartItem[];
      orderItems: unknown[];
    },
    @ConnectedSocket() socket: Socket,
  ): void {
    // socket.to() broadcasts to everyone in the room EXCEPT the sender,
    // so the placer never receives their own snapshot and won't double-append.
    socket.to(`table:${payload.tableNumber}`).emit('group:items_added', {
      cartSnapshot: payload.cartSnapshot,
      orderItems: payload.orderItems,
    });
    this.logger.log(
      `[group:items_added_broadcast] "${payload.placedBy}" · table ${payload.tableNumber} · ${payload.cartSnapshot.length} item(s)`,
    );
  }

  @SubscribeMessage('group:item_cancelled_broadcast')
  handleItemCancelledBroadcast(
    @MessageBody()
    payload: {
      tableNumber: string;
      orderItemId: number;
      menuItemId: number;
      guestNickname: string;
      remainingQuantity: number;
    },
    @ConnectedSocket() socket: Socket,
  ): void {
    // socket.to() excludes the canceller — they already updated their own state locally.
    socket.to(`table:${payload.tableNumber}`).emit('group:item_cancelled', {
      orderItemId: payload.orderItemId,
      menuItemId: payload.menuItemId,
      guestNickname: payload.guestNickname,
      remainingQuantity: payload.remainingQuantity,
    });
    this.logger.log(
      `[group:item_cancelled_broadcast] table ${payload.tableNumber} · item #${payload.orderItemId} · remaining=${payload.remainingQuantity}`,
    );
  }

  @SubscribeMessage('group:order_confirmed_broadcast')
  handleOrderConfirmedBroadcast(
    @MessageBody()
    payload: {
      tableNumber: string;
      orderId: number;
      estimatedWait: number;
      cartSnapshot: GroupCartItem[];
      orderItems: unknown[]; // forwarded as-is to non-placing members
    },
    @ConnectedSocket() socket: Socket,
  ): void {
    const session = this.sessions.get(payload.tableNumber);

    // Persist snapshot so members can restore confirmed-screen state after a refresh
    if (session) {
      this.prisma.db.tableSession
        .update({
          where: { id: session.dbSessionId },
          data: {
            confirmedCart: payload.cartSnapshot as unknown as JsonInput,
          },
        })
        .catch((err: unknown) =>
          this.logger.warn(`confirmedCart DB: ${String(err)}`),
        );
    }

    // socket.to() excludes the sender — the placing member already confirmed via their
    // own order_confirmed event; broadcasting back risks the handler overwriting their
    // confirmedEntries and creating a race with appendConfirmedItems.
    socket.to(`table:${payload.tableNumber}`).emit('group:order_confirmed', {
      orderId: payload.orderId,
      estimatedWait: payload.estimatedWait,
      cartSnapshot: payload.cartSnapshot,
      orderItems: payload.orderItems,
    });
    this.logger.log(
      `[group:order_confirmed_broadcast] table ${payload.tableNumber} · order #${payload.orderId}`,
    );
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Debounced DB write — coalesces rapid cart mutations into one query */
  private syncCartToDb(tableNumber: string): void {
    const existing = this.syncTimers.get(tableNumber);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      this.syncTimers.delete(tableNumber);
      const session = this.sessions.get(tableNumber);
      if (!session) return;
      // updateMany silently returns { count: 0 } when the session is already
      // COMPLETED (e.g. payment just finished) instead of throwing P2025.
      this.prisma.db.tableSession
        .updateMany({
          where: { id: session.dbSessionId, status: 'ACTIVE' },
          data: { groupCart: session.cart as unknown as JsonInput },
        })
        .catch((err: unknown) =>
          this.logger.warn(`syncCartToDb table ${tableNumber}: ${String(err)}`),
        );
    }, 500);

    this.syncTimers.set(tableNumber, timer);
  }
}
