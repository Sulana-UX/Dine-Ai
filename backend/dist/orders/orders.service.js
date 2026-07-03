"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "OrdersService", {
    enumerable: true,
    get: function() {
        return OrdersService;
    }
});
const _common = require("@nestjs/common");
const _ordersrepository = require("./orders.repository");
const _client = require("@prisma/client");
const _itemstatemachine = require("./state-machine/item-state.machine");
const _chefroutingservice = require("./services/chef-routing.service");
const _etacalculatorservice = require("./services/eta-calculator.service");
const _waiterassignmentservice = require("../tables/waiter-assignment.service");
const _waitergateway = require("../waiter/waiter.gateway");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let OrdersService = class OrdersService {
    async placeOrder(dto) {
        // ── 1. Find or create an active TableSession ──────────────────────────────
        let session = await this.ordersRepo.findActiveSession(dto.tableNumber);
        if (!session) {
            session = await this.ordersRepo.createSession(dto.tableNumber, dto.guestNickname);
        } else if (!session.members.includes(dto.guestNickname)) {
            await this.ordersRepo.addSessionMember(session.id, dto.guestNickname);
        }
        // ── 2. Fetch menu item metadata ───────────────────────────────────────────
        const menuItemIds = dto.items.map((i)=>i.menuItemId);
        const menuItems = await this.ordersRepo.findMenuItemsByIds(menuItemIds);
        const prepMap = new Map(menuItems.map((m)=>[
                m.id,
                m
            ]));
        // ── 3. Cross-order same-guest merge check ─────────────────────────────────
        const priorOrderRows = await this.ordersRepo.findOrderIdsBySession(session.id);
        const priorOrderIds = priorOrderRows.map((o)=>o.id);
        const existingPending = priorOrderIds.length > 0 ? await this.ordersRepo.findPendingItemsForMerge(priorOrderIds, menuItemIds, dto.guestNickname) : [];
        const mergeMap = new Map(existingPending.map((item)=>[
                `${item.menuItemId}:${item.isExpress}`,
                item
            ]));
        const toMerge = [];
        const toCreate = [];
        for (const line of dto.items){
            const existing = mergeMap.get(`${line.menuItemId}:${line.isExpress ?? false}`);
            if (existing) {
                toMerge.push({
                    line,
                    existing
                });
            } else {
                toCreate.push(line);
            }
        }
        // ── 4. Route new items ────────────────────────────────────────────────────
        const pendingQueueTimes = new Map();
        const routingResults = [];
        for (const line of toCreate){
            const meta = prepMap.get(line.menuItemId);
            if (!meta) {
                routingResults.push(null);
                continue;
            }
            const prepTime = meta.estimatedPrepTime * line.quantity;
            let result = null;
            if (!line.isExpress) {
                result = await this.chefRouting.findBatchableChef(line.menuItemId, prepTime, pendingQueueTimes);
            }
            if (!result) {
                result = await this.chefRouting.routeItem(line.menuItemId, prepTime, pendingQueueTimes);
            }
            if (result) pendingQueueTimes.set(result.chefId, (pendingQueueTimes.get(result.chefId) ?? 0) + prepTime);
            routingResults.push(result);
        }
        // ── 5. Execute merges ─────────────────────────────────────────────────────
        const mergedRows = await Promise.all(toMerge.map(({ line, existing })=>this.ordersRepo.mergeOrderItem(existing.id, line.quantity)));
        // ── 6. Create new Order + OrderItems ──────────────────────────────────────
        let newOrderId = null;
        const createdRows = [];
        if (toCreate.length > 0) {
            const order = await this.ordersRepo.createOrder(session.id, dto.total, toCreate.map((line, idx)=>{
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
                    eta: routing ? this.etaCalculator.calculateEtaDate(routing.queueTime - prepMin, prepMin) : null
                };
            }));
            newOrderId = order.id;
            createdRows.push(...order.OrderItem);
        }
        // ── 7. Sync chef queue times ──────────────────────────────────────────────
        const affectedChefIds = [
            ...new Set([
                ...routingResults.filter(Boolean).map((r)=>r.chefId),
                ...mergedRows.map((r)=>r.assignedChefId).filter((id)=>id !== null)
            ])
        ];
        await Promise.all(affectedChefIds.map((id)=>this.etaCalculator.syncChefQueueTime(id)));
        const maxPrep = Math.max(...dto.items.map((i)=>prepMap.get(i.menuItemId)?.estimatedPrepTime ?? 15));
        const estimated = maxPrep + 2;
        // ── 8. Waiter assignment ──────────────────────────────────────────────────
        void this.waiterAssignment.assignWaiter(session.id).catch((err)=>this.logger.warn(`waiterAssignment.assignWaiter failed: ${err instanceof Error ? err.message : String(err)}`));
        void this.waiterAssignment.upgradeIfNeeded(session.id).catch((err)=>this.logger.warn(`waiterAssignment.upgradeIfNeeded failed: ${err instanceof Error ? err.message : String(err)}`));
        this.waiterGateway.notifyAll();
        const orderId = newOrderId ?? mergedRows[0]?.orderId ?? null;
        this.logger.log(`Table ${dto.tableNumber} · ${toMerge.length} cross-order merged, ` + `${toCreate.length} new · $${dto.total}` + (newOrderId ? ` → Order #${newOrderId}` : ' (all merged into existing rows)'));
        return {
            orderId,
            tableNumber: dto.tableNumber,
            estimatedWait: estimated,
            total: dto.total,
            itemCount: dto.items.length,
            items: [
                ...mergedRows.map((r)=>({
                        orderItemId: r.id,
                        menuItemId: r.menuItemId,
                        status: r.status,
                        guestNickname: r.guestNickname,
                        quantity: r.quantity,
                        merged: true,
                        assignedChefId: r.assignedChefId,
                        isExpress: r.isExpress
                    })),
                ...createdRows.map((i)=>({
                        orderItemId: i.id,
                        menuItemId: i.menuItemId,
                        status: i.status,
                        guestNickname: i.guestNickname,
                        quantity: i.quantity,
                        merged: false,
                        assignedChefId: null,
                        isExpress: i.isExpress
                    }))
            ]
        };
    }
    async rerouteOrphanedItems(chefId) {
        const chef = await this.ordersRepo.findUserKitchenSection(chefId);
        if (!chef?.kitchenSection) return [];
        const categories = this.chefRouting.categoriesForSection(chef.kitchenSection);
        if (categories.length === 0) return [];
        const orphans = await this.ordersRepo.findOrphanedItems(categories);
        if (orphans.length === 0) return [];
        await this.ordersRepo.assignChefToItems(orphans.map((o)=>o.id), chefId);
        await this.etaCalculator.syncChefQueueTime(chefId);
        this.logger.log(`Re-routed ${orphans.length} orphaned item(s) to Chef #${chefId}`);
        return [
            ...new Set(orphans.map((o)=>o.orderId))
        ];
    }
    async checkCancellable(orderId) {
        const items = await this.ordersRepo.findOrderItems(orderId);
        return items.every((i)=>i.status === _client.ItemStatus.PENDING);
    }
    async cancelOrder(orderId) {
        const items = await this.ordersRepo.findOrderItems(orderId);
        (0, _itemstatemachine.assertCancellable)(items);
        await this.ordersRepo.cancelOrder(orderId);
        this.logger.log(`Order #${orderId} cancelled`);
    }
    async getOrderItemStatuses(orderId) {
        const items = await this.ordersRepo.findOrderItemStatuses(orderId);
        return items.map((i)=>({
                orderItemId: i.id,
                menuItemId: i.menuItemId,
                status: i.status,
                guestNickname: i.guestNickname,
                quantity: i.quantity,
                merged: false,
                assignedChefId: null,
                isExpress: i.isExpress,
                isPaid: i.isPaid
            }));
    }
    async cancelOrderItem(itemId, guestNickname, quantity = 1) {
        const item = await this.ordersRepo.findOrderItemById(itemId);
        if (!item || item.guestNickname !== guestNickname) {
            throw new _common.NotFoundException('Order item not found or not owned by this guest.');
        }
        (0, _itemstatemachine.assertItemCancellable)(item.status);
        const remaining = item.quantity - quantity;
        if (remaining > 0) {
            await this.ordersRepo.decrementOrderItemQty(itemId, quantity);
            this.logger.log(`OrderItem #${itemId} partial cancel: qty ${item.quantity} → ${remaining} (order #${item.orderId})`);
            return {
                itemId,
                orderId: item.orderId,
                chefId: item.assignedChefId,
                remainingQuantity: remaining
            };
        }
        await this.ordersRepo.deleteOrderItem(itemId);
        this.logger.log(`OrderItem #${itemId} deleted (order #${item.orderId})`);
        const remainingCount = await this.ordersRepo.countOrderItems(item.orderId);
        if (remainingCount === 0) {
            await this.ordersRepo.cancelOrder(item.orderId);
            this.logger.log(`Order #${item.orderId} auto-cancelled — no items remain`);
        }
        if (item.assignedChefId) {
            this.etaCalculator.syncChefQueueTime(item.assignedChefId).catch((err)=>{
                this.logger.warn(`syncChefQueueTime failed after cancelling item #${itemId}: ${err instanceof Error ? err.message : String(err)}`);
            });
        }
        return {
            itemId,
            orderId: item.orderId,
            chefId: item.assignedChefId,
            remainingQuantity: 0
        };
    }
    async addItemsToOrder(dto) {
        const parentOrder = await this.ordersRepo.findOrderById(dto.orderId);
        const menuItemIds = dto.items.map((i)=>i.menuItemId);
        const menuItems = await this.ordersRepo.findMenuItemsByIds(menuItemIds);
        const prepMap = new Map(menuItems.map((m)=>[
                m.id,
                m
            ]));
        const existingPending = await this.ordersRepo.findPendingItemsOnOrder(dto.orderId, menuItemIds);
        const pendingMap = new Map(existingPending.map((item)=>[
                `${item.menuItemId}:${item.guestNickname}:${item.notes ?? ''}:${item.isExpress}`,
                item
            ]));
        const toMerge = [];
        const toCreate = [];
        for (const line of dto.items){
            const hit = pendingMap.get(`${line.menuItemId}:${line.guestNickname}:${line.notes ?? ''}:${line.isExpress ?? false}`);
            if (hit) toMerge.push({
                line,
                existing: hit
            });
            else toCreate.push(line);
        }
        const results = [];
        const mergedRows = await Promise.all(toMerge.map(({ line, existing })=>this.ordersRepo.mergeOrderItem(existing.id, line.quantity)));
        for (const row of mergedRows){
            results.push({
                orderItemId: row.id,
                menuItemId: row.menuItemId,
                status: row.status,
                guestNickname: row.guestNickname,
                quantity: row.quantity,
                merged: true,
                assignedChefId: row.assignedChefId,
                isExpress: row.isExpress
            });
        }
        if (toCreate.length > 0) {
            const pendingQueueTimes = new Map();
            const routingResults = [];
            for (const line of toCreate){
                const meta = prepMap.get(line.menuItemId);
                if (!meta) {
                    routingResults.push(null);
                    continue;
                }
                const prepTime = meta.estimatedPrepTime * line.quantity;
                let result = null;
                if (!line.isExpress) {
                    result = await this.chefRouting.findBatchableChef(line.menuItemId, prepTime, pendingQueueTimes);
                }
                if (!result) {
                    result = await this.chefRouting.routeItem(line.menuItemId, prepTime, pendingQueueTimes);
                }
                if (result) pendingQueueTimes.set(result.chefId, (pendingQueueTimes.get(result.chefId) ?? 0) + prepTime);
                routingResults.push(result);
            }
            const created = await this.ordersRepo.createOrderItems(dto.orderId, toCreate.map((line, idx)=>{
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
                    eta: routing ? this.etaCalculator.calculateEtaDate(routing.queueTime - prepMin, prepMin) : null
                };
            }));
            const affectedChefIds = [
                ...new Set(routingResults.filter(Boolean).map((r)=>r.chefId))
            ];
            await Promise.all(affectedChefIds.map((id)=>this.etaCalculator.syncChefQueueTime(id)));
            for (const row of created){
                results.push({
                    orderItemId: row.id,
                    menuItemId: row.menuItemId,
                    status: row.status,
                    guestNickname: row.guestNickname,
                    quantity: row.quantity,
                    merged: false,
                    assignedChefId: null,
                    isExpress: row.isExpress
                });
            }
        }
        void this.waiterAssignment.upgradeIfNeeded(parentOrder.sessionId).catch((err)=>this.logger.warn(`waiterAssignment.upgradeIfNeeded (addItems) failed: ${err instanceof Error ? err.message : String(err)}`));
        this.logger.log(`Order #${dto.orderId}: ${toMerge.length} merged, ${toCreate.length} created`);
        return results;
    }
    async transitionItemStatus(itemId, toStatus) {
        const item = await this.ordersRepo.findOrderItemForTransition(itemId);
        (0, _itemstatemachine.assertTransition)(item.status, toStatus);
        if (!item.assignedChefId) {
            throw new _common.NotFoundException(`OrderItem #${itemId} has no assigned chef`);
        }
        const timestampField = (0, _itemstatemachine.getTimestampField)(toStatus);
        const now = new Date();
        await this.ordersRepo.transitionItem(itemId, toStatus, timestampField, now, toStatus === _client.ItemStatus.READY);
        const newQueueTime = await this.etaCalculator.syncChefQueueTime(item.assignedChefId);
        this.waiterGateway.notifyAll();
        if (toStatus === _client.ItemStatus.READY) {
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
            eta: item.eta
        };
    }
    constructor(ordersRepo, chefRouting, etaCalculator, waiterAssignment, waiterGateway){
        this.ordersRepo = ordersRepo;
        this.chefRouting = chefRouting;
        this.etaCalculator = etaCalculator;
        this.waiterAssignment = waiterAssignment;
        this.waiterGateway = waiterGateway;
        this.logger = new _common.Logger(OrdersService.name);
    }
};
OrdersService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _ordersrepository.OrdersRepository === "undefined" ? Object : _ordersrepository.OrdersRepository,
        typeof _chefroutingservice.ChefRoutingService === "undefined" ? Object : _chefroutingservice.ChefRoutingService,
        typeof _etacalculatorservice.EtaCalculatorService === "undefined" ? Object : _etacalculatorservice.EtaCalculatorService,
        typeof _waiterassignmentservice.WaiterAssignmentService === "undefined" ? Object : _waiterassignmentservice.WaiterAssignmentService,
        typeof _waitergateway.WaiterGateway === "undefined" ? Object : _waitergateway.WaiterGateway
    ])
], OrdersService);

//# sourceMappingURL=orders.service.js.map