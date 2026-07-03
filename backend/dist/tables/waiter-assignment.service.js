"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "WaiterAssignmentService", {
    enumerable: true,
    get: function() {
        return WaiterAssignmentService;
    }
});
const _common = require("@nestjs/common");
const _waiterassignmentrepository = require("./waiter-assignment.repository");
const _statusgateway = require("../status/status.gateway");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let WaiterAssignmentService = class WaiterAssignmentService {
    async assignWaiter(sessionId) {
        const rows = await this.waiterRepo.getSessionWaiterIds(sessionId);
        if (!rows.length || rows[0].assignedWaiterIds.length > 0) return;
        const waiters = await this.waiterRepo.findOnlineWaiters();
        if (waiters.length === 0) {
            this.logger.warn('All waiters offline — alerting manager');
            this.statusGateway.broadcastToStaff('manager:all_waiters_offline', {
                message: 'All waiters are offline. No waiter could be assigned to a new table.',
                timestamp: new Date().toISOString()
            });
            return;
        }
        // Round-robin: pick next waiter in the stable (id-sorted) list
        const idx = this.rrCounter % waiters.length;
        this.rrCounter = idx + 1;
        const primary = waiters[idx];
        await this.waiterRepo.assignWaiterToSession(sessionId, primary.id);
        this.logger.log(`Session ${sessionId} → Waiter #${primary.id} (round-robin slot ${idx}/${waiters.length})`);
    }
    /**
   * Called when a waiter comes online. Any table seated while every waiter
   * was offline is left with an empty assignedWaiterIds — nothing ever
   * retried that assignment, so it silently stayed unowned. Catch those up
   * by handing them straight to the first waiter who shows up.
   */ async backfillUnassignedSessions(waiterId) {
        const sessionIds = await this.waiterRepo.getUnassignedActiveSessionIds();
        if (sessionIds.length === 0) return 0;
        await Promise.all(sessionIds.map((id)=>this.waiterRepo.assignWaiterToSession(id, waiterId)));
        this.logger.log(`Waiter #${waiterId} came online — backfilled ${sessionIds.length} unassigned table(s): [${sessionIds.join(', ')}]`);
        return sessionIds.length;
    }
    async upgradeIfNeeded(sessionId) {
        const rows = await this.waiterRepo.getSessionWaiterIds(sessionId);
        if (!rows.length || rows[0].assignedWaiterIds.length !== 1) return;
        const session = await this.waiterRepo.findSessionOrderItems(sessionId);
        const totalItems = session.flatMap((o)=>o.OrderItem).reduce((sum, i)=>sum + i.quantity, 0);
        if (totalItems <= 10) return;
        // Only upgrade using online, non-suspended waiters
        const waiters = await this.waiterRepo.findOnlineWaiters();
        if (waiters.length < 2) return;
        const primaryId = rows[0].assignedWaiterIds[0];
        const secondary = waiters.find((w)=>w.id !== primaryId);
        if (!secondary) return;
        await this.waiterRepo.upgradeSessionWaiters(sessionId, [
            primaryId,
            secondary.id
        ]);
        this.logger.log(`Session ${sessionId} upgraded to 2 waiters (>10 items): [${primaryId}, ${secondary.id}]`);
    }
    constructor(waiterRepo, statusGateway){
        this.waiterRepo = waiterRepo;
        this.statusGateway = statusGateway;
        this.logger = new _common.Logger(WaiterAssignmentService.name);
        // Shared round-robin counter across all assignment calls
        this.rrCounter = 0;
    }
};
WaiterAssignmentService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _waiterassignmentrepository.WaiterAssignmentRepository === "undefined" ? Object : _waiterassignmentrepository.WaiterAssignmentRepository,
        typeof _statusgateway.StatusGateway === "undefined" ? Object : _statusgateway.StatusGateway
    ])
], WaiterAssignmentService);

//# sourceMappingURL=waiter-assignment.service.js.map