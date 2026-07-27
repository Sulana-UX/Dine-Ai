import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { TablesRepository } from './tables.repository';
import { WaiterGateway } from '../waiter/waiter.gateway';
import { OrderEventsService } from '../orders/services/order-events.service';
import { CreateTableDto } from './dto/create-table.dto';
import { UpdateQrDto } from './dto/update-qr.dto';

type TableStatus =
  | 'AVAILABLE'
  | 'SEATED'
  | 'ORDERED'
  | 'PREPARING'
  | 'READY'
  | 'PAID';

type OrderItemData = {
  id: number;
  status: string;
  orderId: number;
  notes: string | null;
  quantity: number;
  isExpress: boolean;
  servedAt: Date | null;
  cookingAt: Date | null;
  completedAt: Date | null;
  MenuItem: { name: string };
};

type OrderData = {
  id: number;
  createdAt: Date;
  OrderItem: OrderItemData[];
};

type OrderWithPaymentData = OrderData & {
  Payment: { id: number }[];
};

type SessionData = {
  createdAt: Date;
  endedAt: Date | null;
  assignedWaiterIds?: number[];
  Order: OrderData[];
};

type SessionWithPaymentData = Omit<SessionData, 'Order'> & {
  Order: OrderWithPaymentData[];
};

@Injectable()
export class TablesService {
  constructor(
    private readonly tablesRepo: TablesRepository,
    private readonly waiterGateway: WaiterGateway,
    private readonly orderEventsService: OrderEventsService,
  ) {}

  async findWaiterStatus() {
    try {
      const tables = await this.tablesRepo.findActiveTables();
      const [waiterMap, assignmentMap] = await Promise.all([
        this.buildWaiterNameMap(),
        this.tablesRepo.findAssignedWaiterIds(tables.map((t) => t.tableNumber)),
      ]);
      const rows = await Promise.all(
        tables.map((t) => this.buildTableRow(t, waiterMap, assignmentMap)),
      );
      return rows;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[TablesService.findWaiterStatus]', msg);
      throw new InternalServerErrorException(
        `Failed to fetch waiter status: ${msg}`,
      );
    }
  }

  async findMyTables(waiterId: number) {
    try {
      const tables = await this.tablesRepo.findActiveTables();
      const [waiterMap, assignmentMap] = await Promise.all([
        this.buildWaiterNameMap(),
        this.tablesRepo.findAssignedWaiterIds(tables.map((t) => t.tableNumber)),
      ]);
      const rows = await Promise.all(
        tables.map((t) => this.buildTableRow(t, waiterMap, assignmentMap)),
      );
      return rows.filter((r) => r.assignedWaiterIds.includes(waiterId));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[TablesService.findMyTables]', msg);
      throw new InternalServerErrorException(
        `Failed to fetch my tables: ${msg}`,
      );
    }
  }

  // Historical view for the Completed tab's date picker — unlike findMyTables
  // (live TableSession state), this reads completed sessions from any past
  // day, scoped to tables this waiter was assigned to.
  async findCompletedForWaiter(waiterId: number, dateStr?: string) {
    const date = dateStr ? new Date(dateStr) : new Date();
    if (isNaN(date.getTime())) {
      throw new BadRequestException('Invalid date');
    }

    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    try {
      const sessions = await this.tablesRepo.findCompletedSessionsForWaiter(
        waiterId,
        dayStart,
        dayEnd,
      );

      return sessions.map((session) => {
        const orders = session.Order;
        const items = orders
          .flatMap((o) => o.OrderItem)
          .map((i) => ({
            id: i.id,
            name: i.MenuItem.name,
            quantity: i.quantity,
            isExpress: i.isExpress,
            ...(i.notes ? { notes: i.notes } : {}),
            ...(i.guestNickname ? { guestNickname: i.guestNickname } : {}),
          }));
        const payments = orders.flatMap((o) =>
          o.Payment.map((p) => ({
            nickname: p.guestNickname || 'Guest',
            amount: Math.round(Number(p.amount) * 100) / 100,
            method: p.paymentMethod,
            splitType: p.splitType,
          })),
        );
        const total = payments.reduce((sum, p) => sum + p.amount, 0);
        const latestOrder = orders.at(-1);

        return {
          id: session.id,
          tableNumber: session.tableNumber ?? '—',
          completedAt: session.endedAt!.toISOString(),
          items,
          total: Math.round(total * 100) / 100,
          members: session.members ?? [],
          payments,
          ...(latestOrder ? { orderId: `ORD-${latestOrder.id}` } : {}),
        };
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[TablesService.findCompletedForWaiter]', msg);
      throw new InternalServerErrorException(
        `Failed to fetch completed orders: ${msg}`,
      );
    }
  }

  private async buildTableRow(
    table: { id: number; tableNumber: string; createdAt: Date },
    waiterMap: Map<number, string>,
    assignmentMap: Map<string, number[]>,
  ) {
    const session = (await this.tablesRepo.findActiveSession(
      table.tableNumber,
      true,
    )) as SessionData | null;

    const allItems = session?.Order?.flatMap((o) => o.OrderItem) ?? [];
    const active = allItems.filter(
      (i) => i.status !== 'SERVED' && i.status !== 'CANCELLED',
    );

    let status: TableStatus = 'AVAILABLE';
    let statusSince: Date = new Date();

    if (!session) {
      status = 'AVAILABLE';
      statusSince = table.createdAt;
    } else if (session.endedAt) {
      // Session fully ended (payment complete) — always PAID regardless of item states
      status = 'PAID';
      statusSince = session.endedAt;
    } else if (allItems.length === 0) {
      status = 'SEATED';
      statusSince = session.createdAt;
    } else if (active.length === 0) {
      status = 'PAID';
      const servedTimes = allItems
        .filter((i) => i.servedAt)
        .map((i) => i.servedAt!.getTime());
      statusSince =
        servedTimes.length > 0
          ? new Date(Math.max(...servedTimes))
          : session.createdAt;
    } else if (active.some((i) => i.status === 'READY')) {
      // At least one item is ready to be served — surface this immediately
      // even if other items on the table are still pending/cooking, so the
      // waiter sees it in "Ready to Serve" as soon as the chef finishes it.
      status = 'READY';
      const times = active
        .filter((i) => i.completedAt)
        .map((i) => i.completedAt!.getTime());
      statusSince =
        times.length > 0 ? new Date(Math.max(...times)) : session.createdAt;
    } else if (
      active.some((i) => i.status === 'PENDING' || i.status === 'QUEUED')
    ) {
      status = 'ORDERED';
      statusSince = session.Order[0]?.createdAt ?? session.createdAt;
    } else if (active.some((i) => i.status === 'COOKING')) {
      status = 'PREPARING';
      const times = active
        .filter((i) => i.cookingAt)
        .map((i) => i.cookingAt!.getTime());
      statusSince =
        times.length > 0 ? new Date(Math.min(...times)) : session.createdAt;
    }

    const displayItems = status === 'PAID' ? allItems : active;
    const orderItems = displayItems.map((i) => ({
      id: i.id,
      name: i.MenuItem.name,
      quantity: i.quantity,
      status: i.status,
      isExpress: i.isExpress,
      ...(i.notes ? { notes: i.notes } : {}),
    }));

    const assignedWaiterIds: number[] =
      assignmentMap.get(table.tableNumber) ?? session?.assignedWaiterIds ?? [];
    const assignedWaiterNames = assignedWaiterIds
      .map((id: number) => waiterMap.get(id) ?? `Waiter #${id}`)
      .filter(Boolean);

    const latestOrder = session?.Order?.at(-1);

    return {
      id: String(table.id),
      tableNumber: table.tableNumber,
      seats: 0,
      status,
      statusSince: statusSince.toISOString(),
      orderItems,
      waiterCall: false,
      hasPaid: session?.endedAt != null,
      assignedWaiterIds,
      assignedWaiterNames,
      ...(latestOrder ? { orderId: `ORD-${latestOrder.id}` } : {}),
    };
  }

  async findLiveOpsStatus() {
    try {
      const tables = await this.tablesRepo.findAllActiveTables();
      const [waiterMap, assignmentMap] = await Promise.all([
        this.buildWaiterNameMap(),
        this.tablesRepo.findAssignedWaiterIds(tables.map((t) => t.tableNumber)),
      ]);
      return Promise.all(
        tables.map((t) => this.buildLiveOpsRow(t, waiterMap, assignmentMap)),
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[TablesService.findLiveOpsStatus]', msg);
      throw new InternalServerErrorException(
        `Failed to fetch live ops status: ${msg}`,
      );
    }
  }

  private async buildLiveOpsRow(
    table: { id: number; tableNumber: string; createdAt: Date },
    waiterMap: Map<number, string>,
    assignmentMap: Map<string, number[]>,
  ) {
    const session = (await this.tablesRepo.findActiveSessionForLiveOps(
      table.tableNumber,
    )) as SessionWithPaymentData | null;

    const allItems = session?.Order?.flatMap((o) => o.OrderItem) ?? [];
    const active = allItems.filter((i) => i.status !== 'SERVED');
    const hasPaid = (session?.Order ?? []).some((o) => o.Payment.length > 0);

    let status: TableStatus = 'AVAILABLE';
    let statusSince: Date = new Date();

    if (!session) {
      status = 'AVAILABLE';
      statusSince = table.createdAt;
    } else if (allItems.length === 0) {
      status = 'SEATED';
      statusSince = session.createdAt;
    } else if (active.length === 0) {
      status = 'PAID';
      statusSince = session.endedAt ?? new Date();
    } else if (
      active.some((i) => i.status === 'PENDING' || i.status === 'QUEUED')
    ) {
      status = 'ORDERED';
      statusSince = session.Order[0]?.createdAt ?? session.createdAt;
    } else if (active.some((i) => i.status === 'COOKING')) {
      status = 'PREPARING';
      const times = active
        .filter((i) => i.cookingAt)
        .map((i) => i.cookingAt!.getTime());
      statusSince =
        times.length > 0 ? new Date(Math.min(...times)) : session.createdAt;
    } else if (active.every((i) => i.status === 'READY')) {
      status = 'READY';
      const times = active
        .filter((i) => i.completedAt)
        .map((i) => i.completedAt!.getTime());
      statusSince =
        times.length > 0 ? new Date(Math.max(...times)) : session.createdAt;
    }

    const orderItems = allItems.map((i) => ({
      id: i.id,
      name: i.MenuItem.name,
      quantity: i.quantity,
      status: i.status,
      ...(i.notes ? { notes: i.notes } : {}),
    }));

    const assignedWaiterIds = assignmentMap.get(table.tableNumber) ?? [];
    const assignedWaiterNames = assignedWaiterIds
      .map((id: number) => waiterMap.get(id) ?? `Waiter #${id}`)
      .filter(Boolean);

    const latestOrder = session?.Order?.at(-1);

    return {
      id: String(table.id),
      tableNumber: table.tableNumber,
      seats: 0,
      status,
      statusSince: statusSince.toISOString(),
      orderItems,
      hasPaid,
      waiterCall: false,
      assignedWaiterIds,
      assignedWaiterNames,
      ...(latestOrder ? { orderId: `ORD-${latestOrder.id}` } : {}),
    };
  }

  private async buildWaiterNameMap(): Promise<Map<number, string>> {
    const waiters = await this.tablesRepo.findWaiters();
    return new Map(waiters.map((w) => [w.id, w.name]));
  }

  async findAll() {
    try {
      return await this.tablesRepo.findAllActiveTables();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[TablesService.findAll]', msg);
      throw new InternalServerErrorException(`Failed to fetch tables: ${msg}`);
    }
  }

  async create(dto: CreateTableDto) {
    const existing = await this.tablesRepo.findTableByNumber(dto.tableNumber);
    if (existing) {
      if (!existing.isActive) {
        return this.tablesRepo.reactivateTable(existing.id);
      }
      throw new ConflictException(`Table "${dto.tableNumber}" already exists.`);
    }
    return this.tablesRepo.createTable(dto.tableNumber);
  }

  async updateQr(id: number, dto: UpdateQrDto) {
    await this.assertExists(id);
    return this.tablesRepo.updateQr(id, dto.qrCodeUrl ?? null);
  }

  async deactivate(id: number) {
    await this.assertExists(id);
    return this.tablesRepo.deactivateTable(id);
  }

  async markItemServed(itemId: number) {
    try {
      const updated = await this.tablesRepo.markItemServed(itemId);
      this.waiterGateway.notifyAll();
      this.orderEventsService.emitItemUpdate(updated.orderId, itemId, 'SERVED');
      return { updated: 1 };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new InternalServerErrorException(
        `Failed to mark item served: ${msg}`,
      );
    }
  }

  async markTableServed(tableNumber: string) {
    try {
      const rawSession =
        await this.tablesRepo.findActiveSessionWithConfirmedOrders(tableNumber);
      const session = rawSession as unknown as {
        Order: { id: number }[];
      } | null;
      if (!session) return { updated: 0 };

      const orderIds = session.Order.map((o) => o.id);
      const readyItems = await this.tablesRepo.findReadyItemsOnTable(orderIds);

      if (readyItems.length === 0) return { updated: 0 };

      const now = new Date();
      await this.tablesRepo.markItemsServed(
        readyItems.map((i) => i.id),
        now,
      );

      for (const item of readyItems) {
        this.orderEventsService.emitItemUpdate(item.orderId, item.id, 'SERVED');
      }

      this.waiterGateway.notifyAll();
      return { updated: readyItems.length };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new InternalServerErrorException(`Failed to mark served: ${msg}`);
    }
  }

  async clearSeatedTable(tableNumber: string) {
    const session =
      await this.tablesRepo.findActiveSessionForClear(tableNumber);

    if (!session) {
      throw new NotFoundException(
        `No active session found for table ${tableNumber}.`,
      );
    }

    // Block only if there are active (non-cancelled) orders with live items
    if (session.Order.length > 0) {
      throw new BadRequestException(
        `Table ${tableNumber} has active orders and cannot be cleared.`,
      );
    }

    // Cascade-delete any cancelled orders/items then remove the session
    await this.tablesRepo.deleteSessionCascade(session.id);
    this.waiterGateway.notifyAll();
    return { cleared: true };
  }

  private async assertExists(id: number) {
    const table = await this.tablesRepo.findTableById(id);
    if (!table || !table.isActive) {
      throw new NotFoundException(`Table #${id} not found.`);
    }
  }
}
