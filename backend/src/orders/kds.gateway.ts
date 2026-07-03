import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Injectable, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { OrdersService } from './orders.service';
import { OrderEventsService } from './services/order-events.service';
import { QueueManagerService } from './services/queue-manager.service';
import { PerformanceService } from './services/performance.service';
import {
  JoinKDSDto,
  TransitionItemDto,
  SetExpressDto,
} from './dto/kds-transition.dto';

@WebSocketGateway({
  namespace: '/kds',
  cors: {
    origin: (process.env.FRONTEND_URL ?? 'http://localhost:3000')
      .split(',')
      .map((s) => s.trim()),
    credentials: true,
  },
})
@Injectable()
export class KdsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(KdsGateway.name);

  @WebSocketServer()
  private readonly server!: Server;

  // Tracks which chef (if any) owns each socket — used to go offline on disconnect
  private readonly socketChefMap = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly ordersService: OrdersService,
    private readonly orderEventsService: OrderEventsService,
    private readonly queueManager: QueueManagerService,
    private readonly performance: PerformanceService,
  ) {}

  handleConnection(socket: Socket): void {
    this.logger.log(`[/kds] connected: ${socket.id}`);
  }

  async handleDisconnect(socket: Socket): Promise<void> {
    const chefId = this.socketChefMap.get(socket.id);
    this.socketChefMap.delete(socket.id);

    if (chefId !== undefined) {
      // Only go offline if this chef has no remaining KDS sockets open
      const stillActive = [...this.socketChefMap.values()].some(
        (id) => id === chefId,
      );
      if (!stillActive) {
        try {
          await this.prisma.db.user.update({
            where: { id: chefId },
            data: { isOnline: false },
          });
          this.logger.log(
            `Chef #${chefId} went OFFLINE (socket ${socket.id} closed)`,
          );
        } catch (err: unknown) {
          // DB may be transiently unreachable — log and continue; the chef's online
          // flag will self-correct on the next successful DB interaction.
          this.logger.warn(
            `Chef #${chefId} offline update failed: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }
    } else {
      this.logger.log(`[/kds] disconnected: ${socket.id}`);
    }
  }

  // ── Chef joins their personal queue room ────────────────────────────────────

  @SubscribeMessage('chef:join')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async handleChefJoin(
    @MessageBody() payload: JoinKDSDto,
    @ConnectedSocket() socket: Socket,
  ): Promise<void> {
    const room = `chef:${payload.chefId}`;
    await socket.join(room);

    // Mark chef as online so order routing can find them
    this.socketChefMap.set(socket.id, payload.chefId);
    await this.prisma.db.user.update({
      where: { id: payload.chefId },
      data: { isOnline: true },
    });

    // Assign any PENDING items that were placed before this chef came online
    try {
      const rerouted = await this.ordersService.rerouteOrphanedItems(
        payload.chefId,
      );
      if (rerouted.length > 0) {
        this.logger.log(
          `Chef #${payload.chefId} online — re-routed ${rerouted.length} orphaned order(s): [${rerouted.join(', ')}]`,
        );
      }
    } catch (err: unknown) {
      this.logger.error(
        `rerouteOrphanedItems failed for Chef #${payload.chefId}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const queue = await this.queueManager.getChefQueue(payload.chefId);
    socket.emit('queue:snapshot', queue);
    this.logger.log(`Chef #${payload.chefId} joined KDS room ${room} → ONLINE`);
  }

  // ── Chef transitions an item status (PENDING→QUEUED→COOKING→READY→SERVED) ──

  @SubscribeMessage('item:transition')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async handleItemTransition(
    @MessageBody() payload: TransitionItemDto,
    @ConnectedSocket() socket: Socket,
  ): Promise<void> {
    try {
      const result = await this.ordersService.transitionItemStatus(
        payload.itemId,
        payload.toStatus,
      );

      // Notify the chef's room with updated queue info
      this.server.to(`chef:${result.chefId}`).emit('item:status_changed', {
        itemId: result.itemId,
        status: result.newStatus,
        chefQueueTime: result.newQueueTime,
      });

      // Push status change to the customer tracking room on /menu namespace
      this.orderEventsService.emitItemUpdate(
        result.orderId,
        result.itemId,
        result.newStatus,
      );

      // Broadcast kitchen load update to all connected managers
      this.server.emit('kitchen:load_update', {
        chefId: result.chefId,
        queueTime: result.newQueueTime,
      });
    } catch (err: unknown) {
      this.emitError(socket, err);
    }
  }

  // ── Chef goes on break — stop receiving new order routing ───────────────────

  @SubscribeMessage('chef:break')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async handleChefBreak(@MessageBody() payload: JoinKDSDto): Promise<void> {
    await this.prisma.db.user.update({
      where: { id: payload.chefId },
      data: { isOnline: false },
    });
    this.logger.log(`Chef #${payload.chefId} ON BREAK`);
  }

  // ── Chef returns from break — resume routing + claim any orphaned items ──────

  @SubscribeMessage('chef:resume')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async handleChefResume(@MessageBody() payload: JoinKDSDto): Promise<void> {
    await this.prisma.db.user.update({
      where: { id: payload.chefId },
      data: { isOnline: true },
    });

    const reroutedOrderIds = await this.ordersService.rerouteOrphanedItems(
      payload.chefId,
    );

    for (const orderId of reroutedOrderIds) {
      const order = await this.prisma.db.order.findUnique({
        where: { id: orderId },
        select: { TableSession: { select: { tableNumber: true } } },
      });
      void this.broadcastOrderToChefs(
        orderId,
        order?.TableSession?.tableNumber ?? 'Unknown',
      );
    }

    this.logger.log(
      `Chef #${payload.chefId} RESUMED — rerouted ${reroutedOrderIds.length} orphaned order(s)`,
    );
  }

  // ── Toggle express priority flag and rebroadcast sorted queue ───────────────

  @SubscribeMessage('item:set_express')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async handleSetExpress(
    @MessageBody() payload: SetExpressDto,
    @ConnectedSocket() socket: Socket,
  ): Promise<void> {
    try {
      const { chefId, queue } = await this.queueManager.setExpressFlag(
        payload.itemId,
        payload.isExpress,
      );
      this.server.to(`chef:${chefId}`).emit('queue:reordered', queue);
    } catch (err: unknown) {
      this.emitError(socket, err, 'EXPRESS_FAILED');
    }
  }

  // ── Public: notify a chef's KDS room that one of their items was cancelled ──

  notifyItemCancelledToChef(itemId: number, chefId: number): void {
    this.server.to(`chef:${chefId}`).emit('item:cancelled', { itemId });
  }

  notifyItemQuantityUpdated(
    itemId: number,
    chefId: number,
    quantity: number,
  ): void {
    this.server
      .to(`chef:${chefId}`)
      .emit('item:quantity_updated', { itemId, quantity });
  }

  // ── Called by OrdersGateway after a new order is placed ─────────────────────
  // Pushes each item to the correct chef's KDS room.
  // Pass `itemIds` to restrict broadcast to specific items (e.g. only new rows on add_to_order).

  async broadcastOrderToChefs(
    orderId: number,
    tableNumber: string,
    itemIds?: number[],
  ): Promise<void> {
    const order = await this.prisma.db.order.findUnique({
      where: { id: orderId },
      select: { createdAt: true },
    });

    const items = await this.prisma.db.orderItem.findMany({
      where: { orderId, ...(itemIds ? { id: { in: itemIds } } : {}) },
      select: {
        id: true,
        assignedChefId: true,
        quantity: true,
        notes: true,
        isExpress: true,
        eta: true,
        guestNickname: true,
        MenuItem: { select: { name: true } },
      },
    });

    // Collect unique chef IDs and fetch their sections in one query
    const chefIds = [
      ...new Set(items.map((i) => i.assignedChefId).filter(Boolean)),
    ] as number[];
    const chefData = await this.prisma.db.user.findMany({
      where: { id: { in: chefIds } },
      select: { id: true, kitchenSection: true },
    });
    const sectionMap = new Map(chefData.map((c) => [c.id, c.kitchenSection]));

    // Group items by assigned chef
    const byChef = new Map<number, typeof items>();
    for (const item of items) {
      if (!item.assignedChefId) continue;
      const list = byChef.get(item.assignedChefId) ?? [];
      list.push(item);
      byChef.set(item.assignedChefId, list);
    }

    for (const [chefId, chefItems] of byChef) {
      this.server.to(`chef:${chefId}`).emit('queue:new_item', {
        orderId,
        tableNumber,
        orderPlacedAt:
          order?.createdAt?.toISOString() ?? new Date().toISOString(),
        kitchenSection: sectionMap.get(chefId) ?? null,
        items: chefItems.map((i) => ({
          id: i.id,
          menuItemName: i.MenuItem?.name ?? 'Unknown',
          quantity: i.quantity,
          notes: i.notes,
          isExpress: i.isExpress,
          eta: i.eta?.toISOString() ?? null,
          status: 'PENDING',
          guestNickname: i.guestNickname,
        })),
      });
    }
  }

  private emitError(
    socket: Socket,
    err: unknown,
    fallbackCode = 'KDS_ERROR',
  ): void {
    if (err != null && typeof err === 'object' && 'getResponse' in err) {
      const resp = (err as { getResponse: () => unknown }).getResponse();
      socket.emit(
        'kds:error',
        typeof resp === 'object' ? resp : { message: String(resp) },
      );
    } else {
      socket.emit('kds:error', {
        code: fallbackCode,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }
}
