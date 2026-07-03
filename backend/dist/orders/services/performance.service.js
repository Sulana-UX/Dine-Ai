"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "PerformanceService", {
    enumerable: true,
    get: function() {
        return PerformanceService;
    }
});
const _common = require("@nestjs/common");
const _performancerepository = require("./performance.repository");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let PerformanceService = class PerformanceService {
    async getChefPerformance(chefId) {
        const chef = await this.perfRepo.findChef(chefId);
        const completed = await this.perfRepo.findCompletedItemsWithTimes(chefId);
        const durations = completed.map((i)=>(i.completedAt.getTime() - i.acceptedAt.getTime()) / 60_000).filter((d)=>d > 0);
        const avgCompletionMin = durations.length ? Math.round(durations.reduce((s, d)=>s + d, 0) / durations.length * 10) / 10 : null;
        const fastestBumpMin = durations.length ? Math.round(Math.min(...durations) * 10) / 10 : null;
        const overdueCount = await this.perfRepo.countOverdueItems(chefId);
        return {
            chefId: chef.id,
            name: chef.name,
            avgCompletionMin,
            itemsCompleted: completed.length,
            fastestBumpMin,
            overdueCount
        };
    }
    async getDailyStats(chefId) {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const items = await this.perfRepo.findDailyItems(chefId, startOfDay);
        const orderCompletion = new Map();
        for (const item of items){
            const prev = orderCompletion.get(item.orderId);
            if (!prev || item.completedAt > prev.completedAt) {
                orderCompletion.set(item.orderId, {
                    completedAt: item.completedAt,
                    placedAt: item.placedAt
                });
            }
        }
        const prepTimes = [
            ...orderCompletion.values()
        ].map(({ completedAt, placedAt })=>completedAt.getTime() - placedAt.getTime()).filter((ms)=>ms > 0);
        return {
            bumpedToday: orderCompletion.size,
            avgPrepMs: prepTimes.length ? Math.round(prepTimes.reduce((s, t)=>s + t, 0) / prepTimes.length) : null,
            fastestPrepMs: prepTimes.length ? Math.min(...prepTimes) : null
        };
    }
    async getHourlyThroughput(chefId) {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const items = await this.perfRepo.findHourlyItems(chefId, startOfDay);
        const orderLastCompletion = new Map();
        for (const item of items){
            const prev = orderLastCompletion.get(item.orderId);
            if (!prev || item.completedAt > prev) {
                orderLastCompletion.set(item.orderId, item.completedAt);
            }
        }
        const buckets = new Map();
        for (const completedAt of orderLastCompletion.values()){
            const h = completedAt.getHours();
            buckets.set(h, (buckets.get(h) ?? 0) + 1);
        }
        return [
            ...buckets.entries()
        ].map(([hour, count])=>({
                hour,
                count
            }));
    }
    async getDashboardSummary() {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const overdueThreshold = new Date(Date.now() - 18 * 60_000);
        const [pendingCount, revenueAgg, activeSessions, totalTables, recentRaw, overdueRaw, readyRaw] = await this.perfRepo.getDashboardCounts(startOfDay, overdueThreshold);
        const alertOrderIds = [
            ...new Set([
                ...overdueRaw.map((i)=>i.orderId),
                ...readyRaw.map((i)=>i.orderId)
            ])
        ];
        const alertOrderMap = new Map();
        if (alertOrderIds.length > 0) {
            const rows = await this.perfRepo.findOrdersWithTableNumbers(alertOrderIds);
            for (const r of rows)alertOrderMap.set(r.id, r.TableSession?.tableNumber ?? '?');
        }
        const recentOrders = recentRaw.map((order)=>{
            const items = order.OrderItem.filter((i)=>i.status !== 'CANCELLED');
            const statuses = items.map((i)=>i.status);
            let status = 'ORDERED';
            if (statuses.some((s)=>s === 'COOKING' || s === 'QUEUED')) {
                status = 'PREPARING';
            } else if (statuses.length > 0 && statuses.some((s)=>s === 'READY')) {
                status = 'READY';
            } else if (statuses.length > 0 && statuses.every((s)=>s === 'SERVED')) {
                status = 'PAID';
            }
            const names = items.slice(0, 2).map((i)=>i.MenuItem.name);
            const extra = items.length > 2 ? ` + ${items.length - 2} more` : '';
            return {
                orderId: order.id,
                tableNumber: order.TableSession?.tableNumber ?? '?',
                itemSummary: names.join(', ') + extra || '(no items)',
                status,
                createdAt: order.createdAt.toISOString()
            };
        });
        const alerts = [
            ...overdueRaw.map((item)=>({
                    type: 'OVERDUE',
                    tableNumber: alertOrderMap.get(item.orderId) ?? '?',
                    message: `Table ${alertOrderMap.get(item.orderId) ?? '?'} order cooking for 18+ minutes`,
                    createdAt: item.acceptedAt.toISOString()
                })),
            ...readyRaw.map((item)=>({
                    type: 'READY_TO_SERVE',
                    tableNumber: alertOrderMap.get(item.orderId) ?? '?',
                    message: `Table ${alertOrderMap.get(item.orderId) ?? '?'} order is ready to serve`,
                    createdAt: item.completedAt?.toISOString() ?? new Date().toISOString()
                }))
        ].slice(0, 4);
        return {
            pendingOrders: pendingCount,
            todayRevenue: Number(revenueAgg._sum.amount ?? 0),
            activeTables: activeSessions,
            totalTables,
            recentOrders,
            alerts
        };
    }
    async getKitchenLeaderboard() {
        const chefs = await this.perfRepo.findAllChefIds();
        const results = await Promise.all(chefs.map((c)=>this.getChefPerformance(c.id)));
        return results.sort((a, b)=>{
            if (a.avgCompletionMin === null) return 1;
            if (b.avgCompletionMin === null) return -1;
            return a.avgCompletionMin - b.avgCompletionMin;
        });
    }
    constructor(perfRepo){
        this.perfRepo = perfRepo;
    }
};
PerformanceService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _performancerepository.PerformanceRepository === "undefined" ? Object : _performancerepository.PerformanceRepository
    ])
], PerformanceService);

//# sourceMappingURL=performance.service.js.map