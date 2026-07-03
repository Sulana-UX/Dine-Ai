"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TablesService", {
    enumerable: true,
    get: function() {
        return TablesService;
    }
});
const _common = require("@nestjs/common");
const _tablesrepository = require("./tables.repository");
const _waitergateway = require("../waiter/waiter.gateway");
const _ordereventsservice = require("../orders/services/order-events.service");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let TablesService = class TablesService {
    async findWaiterStatus() {
        try {
            const tables = await this.tablesRepo.findActiveTables();
            const [waiterMap, assignmentMap] = await Promise.all([
                this.buildWaiterNameMap(),
                this.tablesRepo.findAssignedWaiterIds(tables.map((t)=>t.tableNumber))
            ]);
            const rows = await Promise.all(tables.map((t)=>this.buildTableRow(t, waiterMap, assignmentMap)));
            return rows;
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            console.error('[TablesService.findWaiterStatus]', msg);
            throw new _common.InternalServerErrorException(`Failed to fetch waiter status: ${msg}`);
        }
    }
    async findMyTables(waiterId) {
        try {
            const tables = await this.tablesRepo.findActiveTables();
            const [waiterMap, assignmentMap] = await Promise.all([
                this.buildWaiterNameMap(),
                this.tablesRepo.findAssignedWaiterIds(tables.map((t)=>t.tableNumber))
            ]);
            const rows = await Promise.all(tables.map((t)=>this.buildTableRow(t, waiterMap, assignmentMap)));
            return rows.filter((r)=>r.assignedWaiterIds.includes(waiterId));
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            console.error('[TablesService.findMyTables]', msg);
            throw new _common.InternalServerErrorException(`Failed to fetch my tables: ${msg}`);
        }
    }
    // Historical view for the Completed tab's date picker — unlike findMyTables
    // (live TableSession state), this reads completed sessions from any past
    // day, scoped to tables this waiter was assigned to.
    async findCompletedForWaiter(waiterId, dateStr) {
        const date = dateStr ? new Date(dateStr) : new Date();
        if (isNaN(date.getTime())) {
            throw new _common.BadRequestException('Invalid date');
        }
        const dayStart = new Date(date);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(date);
        dayEnd.setHours(23, 59, 59, 999);
        try {
            const sessions = await this.tablesRepo.findCompletedSessionsForWaiter(waiterId, dayStart, dayEnd);
            return sessions.map((session)=>{
                const orders = session.Order;
                const items = orders.flatMap((o)=>o.OrderItem).map((i)=>({
                        id: i.id,
                        name: i.MenuItem.name,
                        quantity: i.quantity,
                        isExpress: i.isExpress,
                        ...i.notes ? {
                            notes: i.notes
                        } : {}
                    }));
                const total = orders.reduce((sum, o)=>sum + o.Payment.reduce((s, p)=>s + Number(p.amount), 0), 0);
                const latestOrder = orders.at(-1);
                return {
                    id: session.id,
                    tableNumber: session.tableNumber ?? '—',
                    completedAt: session.endedAt.toISOString(),
                    items,
                    total: Math.round(total * 100) / 100,
                    ...latestOrder ? {
                        orderId: `ORD-${latestOrder.id}`
                    } : {}
                };
            });
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            console.error('[TablesService.findCompletedForWaiter]', msg);
            throw new _common.InternalServerErrorException(`Failed to fetch completed orders: ${msg}`);
        }
    }
    async buildTableRow(table, waiterMap, assignmentMap) {
        const session = await this.tablesRepo.findActiveSession(table.tableNumber, true);
        const allItems = session?.Order?.flatMap((o)=>o.OrderItem) ?? [];
        const active = allItems.filter((i)=>i.status !== 'SERVED' && i.status !== 'CANCELLED');
        let status = 'AVAILABLE';
        let statusSince = new Date();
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
            const servedTimes = allItems.filter((i)=>i.servedAt).map((i)=>i.servedAt.getTime());
            statusSince = servedTimes.length > 0 ? new Date(Math.max(...servedTimes)) : session.createdAt;
        } else if (active.some((i)=>i.status === 'READY')) {
            // At least one item is ready to be served — surface this immediately
            // even if other items on the table are still pending/cooking, so the
            // waiter sees it in "Ready to Serve" as soon as the chef finishes it.
            status = 'READY';
            const times = active.filter((i)=>i.completedAt).map((i)=>i.completedAt.getTime());
            statusSince = times.length > 0 ? new Date(Math.max(...times)) : session.createdAt;
        } else if (active.some((i)=>i.status === 'PENDING' || i.status === 'QUEUED')) {
            status = 'ORDERED';
            statusSince = session.Order[0]?.createdAt ?? session.createdAt;
        } else if (active.some((i)=>i.status === 'COOKING')) {
            status = 'PREPARING';
            const times = active.filter((i)=>i.cookingAt).map((i)=>i.cookingAt.getTime());
            statusSince = times.length > 0 ? new Date(Math.min(...times)) : session.createdAt;
        }
        const displayItems = status === 'PAID' ? allItems : active;
        const orderItems = displayItems.map((i)=>({
                id: i.id,
                name: i.MenuItem.name,
                quantity: i.quantity,
                status: i.status,
                isExpress: i.isExpress,
                ...i.notes ? {
                    notes: i.notes
                } : {}
            }));
        const assignedWaiterIds = assignmentMap.get(table.tableNumber) ?? session?.assignedWaiterIds ?? [];
        const assignedWaiterNames = assignedWaiterIds.map((id)=>waiterMap.get(id) ?? `Waiter #${id}`).filter(Boolean);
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
            ...latestOrder ? {
                orderId: `ORD-${latestOrder.id}`
            } : {}
        };
    }
    async findLiveOpsStatus() {
        try {
            const tables = await this.tablesRepo.findAllActiveTables();
            const [waiterMap, assignmentMap] = await Promise.all([
                this.buildWaiterNameMap(),
                this.tablesRepo.findAssignedWaiterIds(tables.map((t)=>t.tableNumber))
            ]);
            return Promise.all(tables.map((t)=>this.buildLiveOpsRow(t, waiterMap, assignmentMap)));
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            console.error('[TablesService.findLiveOpsStatus]', msg);
            throw new _common.InternalServerErrorException(`Failed to fetch live ops status: ${msg}`);
        }
    }
    async buildLiveOpsRow(table, waiterMap, assignmentMap) {
        const session = await this.tablesRepo.findActiveSessionForLiveOps(table.tableNumber);
        const allItems = session?.Order?.flatMap((o)=>o.OrderItem) ?? [];
        const active = allItems.filter((i)=>i.status !== 'SERVED');
        const hasPaid = (session?.Order ?? []).some((o)=>o.Payment.length > 0);
        let status = 'AVAILABLE';
        let statusSince = new Date();
        if (!session) {
            status = 'AVAILABLE';
            statusSince = table.createdAt;
        } else if (allItems.length === 0) {
            status = 'SEATED';
            statusSince = session.createdAt;
        } else if (active.length === 0) {
            status = 'PAID';
            statusSince = session.endedAt ?? new Date();
        } else if (active.some((i)=>i.status === 'PENDING' || i.status === 'QUEUED')) {
            status = 'ORDERED';
            statusSince = session.Order[0]?.createdAt ?? session.createdAt;
        } else if (active.some((i)=>i.status === 'COOKING')) {
            status = 'PREPARING';
            const times = active.filter((i)=>i.cookingAt).map((i)=>i.cookingAt.getTime());
            statusSince = times.length > 0 ? new Date(Math.min(...times)) : session.createdAt;
        } else if (active.every((i)=>i.status === 'READY')) {
            status = 'READY';
            const times = active.filter((i)=>i.completedAt).map((i)=>i.completedAt.getTime());
            statusSince = times.length > 0 ? new Date(Math.max(...times)) : session.createdAt;
        }
        const orderItems = allItems.map((i)=>({
                id: i.id,
                name: i.MenuItem.name,
                quantity: i.quantity,
                status: i.status,
                ...i.notes ? {
                    notes: i.notes
                } : {}
            }));
        const assignedWaiterIds = assignmentMap.get(table.tableNumber) ?? [];
        const assignedWaiterNames = assignedWaiterIds.map((id)=>waiterMap.get(id) ?? `Waiter #${id}`).filter(Boolean);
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
            ...latestOrder ? {
                orderId: `ORD-${latestOrder.id}`
            } : {}
        };
    }
    async buildWaiterNameMap() {
        const waiters = await this.tablesRepo.findWaiters();
        return new Map(waiters.map((w)=>[
                w.id,
                w.name
            ]));
    }
    async findAll() {
        try {
            return await this.tablesRepo.findAllActiveTables();
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            console.error('[TablesService.findAll]', msg);
            throw new _common.InternalServerErrorException(`Failed to fetch tables: ${msg}`);
        }
    }
    async create(dto) {
        const existing = await this.tablesRepo.findTableByNumber(dto.tableNumber);
        if (existing) {
            if (!existing.isActive) {
                return this.tablesRepo.reactivateTable(existing.id);
            }
            throw new _common.ConflictException(`Table "${dto.tableNumber}" already exists.`);
        }
        return this.tablesRepo.createTable(dto.tableNumber);
    }
    async updateQr(id, dto) {
        await this.assertExists(id);
        return this.tablesRepo.updateQr(id, dto.qrCodeUrl ?? null);
    }
    async deactivate(id) {
        await this.assertExists(id);
        return this.tablesRepo.deactivateTable(id);
    }
    async markItemServed(itemId) {
        try {
            const updated = await this.tablesRepo.markItemServed(itemId);
            this.waiterGateway.notifyAll();
            this.orderEventsService.emitItemUpdate(updated.orderId, itemId, 'SERVED');
            return {
                updated: 1
            };
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            throw new _common.InternalServerErrorException(`Failed to mark item served: ${msg}`);
        }
    }
    async markTableServed(tableNumber) {
        try {
            const rawSession = await this.tablesRepo.findActiveSessionWithConfirmedOrders(tableNumber);
            const session = rawSession;
            if (!session) return {
                updated: 0
            };
            const orderIds = session.Order.map((o)=>o.id);
            const readyItems = await this.tablesRepo.findReadyItemsOnTable(orderIds);
            if (readyItems.length === 0) return {
                updated: 0
            };
            const now = new Date();
            await this.tablesRepo.markItemsServed(readyItems.map((i)=>i.id), now);
            for (const item of readyItems){
                this.orderEventsService.emitItemUpdate(item.orderId, item.id, 'SERVED');
            }
            this.waiterGateway.notifyAll();
            return {
                updated: readyItems.length
            };
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            throw new _common.InternalServerErrorException(`Failed to mark served: ${msg}`);
        }
    }
    async clearSeatedTable(tableNumber) {
        const session = await this.tablesRepo.findActiveSessionForClear(tableNumber);
        if (!session) {
            throw new _common.NotFoundException(`No active session found for table ${tableNumber}.`);
        }
        // Block only if there are active (non-cancelled) orders with live items
        if (session.Order.length > 0) {
            throw new _common.BadRequestException(`Table ${tableNumber} has active orders and cannot be cleared.`);
        }
        // Cascade-delete any cancelled orders/items then remove the session
        await this.tablesRepo.deleteSessionCascade(session.id);
        this.waiterGateway.notifyAll();
        return {
            cleared: true
        };
    }
    async assertExists(id) {
        const table = await this.tablesRepo.findTableById(id);
        if (!table || !table.isActive) {
            throw new _common.NotFoundException(`Table #${id} not found.`);
        }
    }
    constructor(tablesRepo, waiterGateway, orderEventsService){
        this.tablesRepo = tablesRepo;
        this.waiterGateway = waiterGateway;
        this.orderEventsService = orderEventsService;
    }
};
TablesService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _tablesrepository.TablesRepository === "undefined" ? Object : _tablesrepository.TablesRepository,
        typeof _waitergateway.WaiterGateway === "undefined" ? Object : _waitergateway.WaiterGateway,
        typeof _ordereventsservice.OrderEventsService === "undefined" ? Object : _ordereventsservice.OrderEventsService
    ])
], TablesService);

//# sourceMappingURL=tables.service.js.map