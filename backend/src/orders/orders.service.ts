import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { OrdersRepository } from './orders.repository';
import {
  AddToOrderDto,
  OrderLineDto,
  PlaceOrderDto,
} from './dto/place-order.dto';
import { ItemStatus } from '@prisma/client';
import {
  assertTransition,
  assertCancellable,
  assertItemCancellable,
  getTimestampField,
} from './state-machine/item-state.machine';
import {
  ChefRoutingService,
  RoutingDecision,
} from './services/chef-routing.service';
import { EtaCalculatorService } from './services/eta-calculator.service';
import { WaiterAssignmentService } from '../tables/waiter-assignment.service';
import { WaiterGateway } from '../waiter/waiter.gateway';

export interface OrderItemSummary {
  orderItemId: number;
  menuItemId: number;
  status: string;
  guestNickname: string;
  quantity: number;
  merged: boolean;
  assignedChefId: number | null;
  isExpress: boolean;
  isPaid?: boolean;
}

export interface CreatedOrder {
  orderId: number | null;
  tableNumber: string;
  estimatedWait: number;
  total: number;
  itemCount: number;
  items: OrderItemSummary[];
}

export interface TransitionResult {
  itemId: number;
  orderId: number;
  chefId: number;
  newStatus: ItemStatus;
  newQueueTime: number;
  eta: Date | null;
}

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly ordersRepo: OrdersRepository,
    private readonly chefRouting: ChefRoutingService,
    private readonly etaCalculator: EtaCalculatorService,
    private readonly waiterAssignment: WaiterAssignmentService,
    private readonly waiterGateway: WaiterGateway,
  ) {}

  async placeOrder(dto: PlaceOrderDto): Promise<CreatedOrder> {
    // ── 1. Find or create an active TableSession ──────────────────────────────
    let session = await this.ordersRepo.findActiveSession(dto.tableNumber);
    if (!session) {
      session = await this.ordersRepo.createSession(
        dto.tableNumber,
        dto.guestNickname,
      );
    } else if (!session.members.includes(dto.guestNickname)) {
      await this.ordersRepo.addSessionMember(session.id, dto.guestNickname);
    }

    // ── 2. Fetch menu item metadata ───────────────────────────────────────────
    const menuItemIds = dto.items.map((i) => i.menuItemId);
    const menuItems = await this.ordersRepo.findMenuItemsByIds(menuItemIds);
    const prepMap = new Map(menuItems.map((m) => [m.id, m]));

    // ── 3. Cross-order same-guest merge check ─────────────────────────────────
    const priorOrderRows = await this.ordersRepo.findOrderIdsBySession(
      session.id,
    );
    const priorOrderIds = priorOrderRows.map((o) => o.id);

    const existingPending =
      priorOrderIds.length > 0
        ? await this.ordersRepo.findPendingItemsForMerge(
            priorOrderIds,
            menuItemIds,
            dto.guestNickname,
          )
        : [];

    const mergeMap = new Map(
      existingPending.map((item) => [
        `${item.menuItemId}:${item.isExpress}`,
        item,
      ]),
    );

    const toMerge: Array<{
      line: OrderLineDto;
      existing: (typeof existingPending)[0];
    }> = [];
    const toCreate: OrderLineDto[] = [];

    for (const line of dto.items) {
      const existing = mergeMap.get(
        `${line.menuItemId}:${line.isExpress ?? false}`,
      );
      if (existing) {
        toMerge.push({ line, existing });
      } else {
        toCreate.push(line);
      }
    }

    // ── 4. Route new items ────────────────────────────────────────────────────
    const pendingQueueTimes = new Map<number, number>();
    const routingResults: (RoutingDecision | null)[] = [];
    for (const line of toCreate) {
      const meta = prepMap.get(line.menuItemId);
      if (!meta) {
        routingResults.push(null);
        continue;
      }
      const prepTime = meta.estimatedPrepTime * line.quantity;

      let result: RoutingDecision | null = null;
      if (!line.isExpress) {
        result = await this.chefRouting.findBatchableChef(
          line.menuItemId,
          prepTime,
          pendingQueueTimes,
        );
      }
      if (!result) {
        result = await this.chefRouting.routeItem(
          line.menuItemId,
          prepTime,
          pendingQueueTimes,
        );
      }

      if (result)
        pendingQueueTimes.set(
          result.chefId,
          (pendingQueueTimes.get(result.chefId) ?? 0) + prepTime,
        );
      routingResults.push(result);
    }

    // ── 5. Execute merges ─────────────────────────────────────────────────────
    const mergedRows = await Promise.all(
      toMerge.map(({ line, existing }) =>
        this.ordersRepo.mergeOrderItem(existing.id, line.quantity),
      ),
    );

    // ── 6. Create new Order + OrderItems ──────────────────────────────────────
    let newOrderId: number | null = null;
    const createdRows: {
      id: number;
      menuItemId: number;
      status: string;
      guestNickname: string;
      quantity: number;
      isExpress: boolean;
    }[] = [];

    if (toCreate.length > 0) {
      const order = await this.ordersRepo.createOrder(
        session.id,
        dto.total,
        toCreate.map((line, idx) => {
          const routing = routingResults[idx];
          const meta = prepMap.get(line.menuItemId);
          const prepMin = meta?.estimatedPrepTime ?? 0;
          return {
            menuItemId: line.menuItemId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            notes: line.notes ?? undefined,
            isExpress: line.isExpress ?? false,
            guestToken: line.guestToken,
            guestNickname: line.guestNickname,
            assignedChefId: routing?.chefId ?? null,
            eta: routing
              ? this.etaCalculator.calculateEtaDate(
                  routing.queueTime - prepMin,
                  prepMin,
                )
              : null,
          };
        }),
      );
      newOrderId = order.id;
      createdRows.push(...order.OrderItem);
    }

    // ── 7. Sync chef queue times ──────────────────────────────────────────────
    const affectedChefIds = [
      ...new Set([
        ...routingResults.filter(Boolean).map((r) => r!.chefId),
        ...mergedRows
          .map((r) => r.assignedChefId)
          .filter((id): id is number => id !== null),
      ]),
    ];
    await Promise.all(
      affectedChefIds.map((id) => this.etaCalculator.syncChefQueueTime(id)),
    );

    const maxPrep = Math.max(
      ...dto.items.map(
        (i) => prepMap.get(i.menuItemId)?.estimatedPrepTime ?? 15,
      ),
    );
    const estimated = maxPrep + 2;

    // ── 8. Waiter assignment ──────────────────────────────────────────────────
    void this.waiterAssignment
      .assignWaiter(session.id)
      .catch((err: unknown) =>
        this.logger.warn(
          `waiterAssignment.assignWaiter failed: ${err instanceof Error ? err.message : String(err)}`,
        ),
      );
    void this.waiterAssignment
      .upgradeIfNeeded(session.id)
      .catch((err: unknown) =>
        this.logger.warn(
          `waiterAssignment.upgradeIfNeeded failed: ${err instanceof Error ? err.message : String(err)}`,
        ),
      );
    this.waiterGateway.notifyAll();

    const orderId = newOrderId ?? mergedRows[0]?.orderId ?? null;

    this.logger.log(
      `Table ${dto.tableNumber} · ${toMerge.length} cross-order merged, ` +
        `${toCreate.length} new · $${dto.total}` +
        (newOrderId
          ? ` → Order #${newOrderId}`
          : ' (all merged into existing rows)'),
    );

    return {
      orderId,
      tableNumber: dto.tableNumber,
      estimatedWait: estimated,
      total: dto.total,
      itemCount: dto.items.length,
      items: [
        ...mergedRows.map((r) => ({
          orderItemId: r.id,
          menuItemId: r.menuItemId,
          status: r.status,
          guestNickname: r.guestNickname,
          quantity: r.quantity,
          merged: true,
          assignedChefId: r.assignedChefId,
          isExpress: r.isExpress,
        })),
        ...createdRows.map((i) => ({
          orderItemId: i.id,
          menuItemId: i.menuItemId,
          status: i.status,
          guestNickname: i.guestNickname,
          quantity: i.quantity,
          merged: false,
          assignedChefId: null,
          isExpress: i.isExpress,
        })),
      ],
    };
  }

  async rerouteOrphanedItems(chefId: number): Promise<number[]> {
    const chef = await this.ordersRepo.findUserKitchenSection(chefId);
    if (!chef?.kitchenSection) return [];

    const categories = this.chefRouting.categoriesForSection(
      chef.kitchenSection,
    );
    if (categories.length === 0) return [];

    const orphans = await this.ordersRepo.findOrphanedItems(categories);
    if (orphans.length === 0) return [];

    await this.ordersRepo.assignChefToItems(
      orphans.map((o) => o.id),
      chefId,
    );
    await this.etaCalculator.syncChefQueueTime(chefId);

    this.logger.log(
      `Re-routed ${orphans.length} orphaned item(s) to Chef #${chefId}`,
    );

    return [...new Set(orphans.map((o) => o.orderId))];
  }

  async checkCancellable(orderId: number): Promise<boolean> {
    const items = await this.ordersRepo.findOrderItems(orderId);
    return items.every((i) => i.status === ItemStatus.PENDING);
  }

  async cancelOrder(orderId: number): Promise<void> {
    const items = await this.ordersRepo.findOrderItems(orderId);
    assertCancellable(items);
    await this.ordersRepo.cancelOrder(orderId);
    this.logger.log(`Order #${orderId} cancelled`);
  }

  async getOrderItemStatuses(orderId: number): Promise<OrderItemSummary[]> {
    const items = await this.ordersRepo.findOrderItemStatuses(orderId);
    return items.map((i) => ({
      orderItemId: i.id,
      menuItemId: i.menuItemId,
      status: i.status,
      guestNickname: i.guestNickname,
      quantity: i.quantity,
      merged: false,
      assignedChefId: null,
      isExpress: i.isExpress,
      isPaid: i.isPaid,
    }));
  }

  async cancelOrderItem(
    itemId: number,
    guestNickname: string,
    quantity = 1,
  ): Promise<{
    itemId: number;
    orderId: number;
    chefId: number | null;
    remainingQuantity: number;
  }> {
    const item = await this.ordersRepo.findOrderItemById(itemId);

    if (!item || item.guestNickname !== guestNickname) {
      throw new NotFoundException(
        'Order item not found or not owned by this guest.',
      );
    }

    assertItemCancellable(item.status);

    const remaining = item.quantity - quantity;

    if (remaining > 0) {
      await this.ordersRepo.decrementOrderItemQty(itemId, quantity);
      this.logger.log(
        `OrderItem #${itemId} partial cancel: qty ${item.quantity} → ${remaining} (order #${item.orderId})`,
      );
      return {
        itemId,
        orderId: item.orderId,
        chefId: item.assignedChefId,
        remainingQuantity: remaining,
      };
    }

    await this.ordersRepo.deleteOrderItem(itemId);
    this.logger.log(`OrderItem #${itemId} deleted (order #${item.orderId})`);

    const remainingCount = await this.ordersRepo.countOrderItems(item.orderId);
    if (remainingCount === 0) {
      await this.ordersRepo.cancelOrder(item.orderId);
      this.logger.log(
        `Order #${item.orderId} auto-cancelled — no items remain`,
      );
    }

    if (item.assignedChefId) {
      this.etaCalculator
        .syncChefQueueTime(item.assignedChefId)
        .catch((err: unknown) => {
          this.logger.warn(
            `syncChefQueueTime failed after cancelling item #${itemId}: ${err instanceof Error ? err.message : String(err)}`,
          );
        });
    }

    return {
      itemId,
      orderId: item.orderId,
      chefId: item.assignedChefId,
      remainingQuantity: 0,
    };
  }

  async addItemsToOrder(dto: AddToOrderDto): Promise<OrderItemSummary[]> {
    const parentOrder = await this.ordersRepo.findOrderById(dto.orderId);

    const menuItemIds = dto.items.map((i) => i.menuItemId);
    const menuItems = await this.ordersRepo.findMenuItemsByIds(menuItemIds);
    const prepMap = new Map(menuItems.map((m) => [m.id, m]));

    const existingPending = await this.ordersRepo.findPendingItemsOnOrder(
      dto.orderId,
      menuItemIds,
    );

    const pendingMap = new Map(
      existingPending.map((item) => [
        `${item.menuItemId}:${item.guestNickname}:${item.notes ?? ''}:${item.isExpress}`,
        item,
      ]),
    );

    const toMerge: Array<{
      line: (typeof dto.items)[0];
      existing: (typeof existingPending)[0];
    }> = [];
    const toCreate: Array<(typeof dto.items)[0]> = [];

    for (const line of dto.items) {
      const hit = pendingMap.get(
        `${line.menuItemId}:${line.guestNickname}:${line.notes ?? ''}:${line.isExpress ?? false}`,
      );
      if (hit) toMerge.push({ line, existing: hit });
      else toCreate.push(line);
    }

    const results: OrderItemSummary[] = [];

    const mergedRows = await Promise.all(
      toMerge.map(({ line, existing }) =>
        this.ordersRepo.mergeOrderItem(existing.id, line.quantity),
      ),
    );
    for (const row of mergedRows) {
      results.push({
        orderItemId: row.id,
        menuItemId: row.menuItemId,
        status: row.status,
        guestNickname: row.guestNickname,
        quantity: row.quantity,
        merged: true,
        assignedChefId: row.assignedChefId,
        isExpress: row.isExpress,
      });
    }

    if (toCreate.length > 0) {
      const pendingQueueTimes = new Map<number, number>();
      const routingResults: (RoutingDecision | null)[] = [];
      for (const line of toCreate) {
        const meta = prepMap.get(line.menuItemId);
        if (!meta) {
          routingResults.push(null);
          continue;
        }
        const prepTime = meta.estimatedPrepTime * line.quantity;

        let result: RoutingDecision | null = null;
        if (!line.isExpress) {
          result = await this.chefRouting.findBatchableChef(
            line.menuItemId,
            prepTime,
            pendingQueueTimes,
          );
        }
        if (!result) {
          result = await this.chefRouting.routeItem(
            line.menuItemId,
            prepTime,
            pendingQueueTimes,
          );
        }

        if (result)
          pendingQueueTimes.set(
            result.chefId,
            (pendingQueueTimes.get(result.chefId) ?? 0) + prepTime,
          );
        routingResults.push(result);
      }

      const created = await this.ordersRepo.createOrderItems(
        dto.orderId,
        toCreate.map((line, idx) => {
          const routing = routingResults[idx];
          const meta = prepMap.get(line.menuItemId);
          const prepMin = meta?.estimatedPrepTime ?? 0;
          return {
            menuItemId: line.menuItemId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            notes: line.notes ?? undefined,
            isExpress: line.isExpress ?? false,
            guestToken: line.guestToken,
            guestNickname: line.guestNickname,
            assignedChefId: routing?.chefId ?? null,
            eta: routing
              ? this.etaCalculator.calculateEtaDate(
                  routing.queueTime - prepMin,
                  prepMin,
                )
              : null,
          };
        }),
      );

      const affectedChefIds = [
        ...new Set(routingResults.filter(Boolean).map((r) => r!.chefId)),
      ];
      await Promise.all(
        affectedChefIds.map((id) => this.etaCalculator.syncChefQueueTime(id)),
      );

      for (const row of created) {
        results.push({
          orderItemId: row.id,
          menuItemId: row.menuItemId,
          status: row.status,
          guestNickname: row.guestNickname,
          quantity: row.quantity,
          merged: false,
          assignedChefId: null,
          isExpress: row.isExpress,
        });
      }
    }

    void this.waiterAssignment
      .upgradeIfNeeded(parentOrder.sessionId)
      .catch((err: unknown) =>
        this.logger.warn(
          `waiterAssignment.upgradeIfNeeded (addItems) failed: ${err instanceof Error ? err.message : String(err)}`,
        ),
      );

    this.logger.log(
      `Order #${dto.orderId}: ${toMerge.length} merged, ${toCreate.length} created`,
    );
    return results;
  }

  async transitionItemStatus(
    itemId: number,
    toStatus: ItemStatus,
  ): Promise<TransitionResult> {
    const item = await this.ordersRepo.findOrderItemForTransition(itemId);

    assertTransition(item.status, toStatus);

    if (!item.assignedChefId) {
      throw new NotFoundException(`OrderItem #${itemId} has no assigned chef`);
    }

    const timestampField = getTimestampField(toStatus);
    const now = new Date();

    await this.ordersRepo.transitionItem(
      itemId,
      toStatus,
      timestampField,
      now,
      toStatus === ItemStatus.READY,
    );

    const newQueueTime = await this.etaCalculator.syncChefQueueTime(
      item.assignedChefId,
    );

    this.waiterGateway.notifyAll();

    if (toStatus === ItemStatus.READY) {
      const order = await this.ordersRepo.findOrderForReadyNotify(item.orderId);
      const tableNumber = order?.TableSession?.tableNumber;
      if (tableNumber) {
        this.waiterGateway.notifyItemReady(tableNumber);
      }
    }

    return {
      itemId,
      orderId: item.orderId,
      chefId: item.assignedChefId,
      newStatus: toStatus,
      newQueueTime,
      eta: item.eta,
    };
  }
}
