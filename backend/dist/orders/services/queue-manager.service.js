"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "QueueManagerService", {
    enumerable: true,
    get: function() {
        return QueueManagerService;
    }
});
const _common = require("@nestjs/common");
const _queuemanagerrepository = require("./queue-manager.repository");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
function sortByPriority(items) {
    return [
        ...items
    ].sort((a, b)=>{
        if (a.isExpress !== b.isExpress) return a.isExpress ? -1 : 1;
        const at = a.acceptedAt?.getTime() ?? Infinity;
        const bt = b.acceptedAt?.getTime() ?? Infinity;
        return at - bt;
    });
}
let QueueManagerService = class QueueManagerService {
    async getChefQueue(chefId) {
        const chef = await this.queueRepo.findChefSection(chefId);
        const items = await this.queueRepo.findActiveQueueForChef(chefId);
        const rich = items.map((i)=>({
                id: i.id,
                orderId: i.orderId,
                isExpress: i.isExpress,
                acceptedAt: i.acceptedAt,
                status: i.status,
                quantity: i.quantity,
                notes: i.notes,
                eta: i.eta,
                menuItemName: i.MenuItem?.name ?? 'Unknown',
                tableNumber: i.Order?.TableSession?.tableNumber ?? null,
                guestNickname: i.guestNickname,
                kitchenSection: chef?.kitchenSection ?? null,
                orderPlacedAt: i.Order?.createdAt ?? new Date()
            }));
        return sortByPriority(rich);
    }
    async setExpressFlag(itemId, isExpress) {
        const item = await this.queueRepo.updateExpressFlag(itemId, isExpress);
        if (!item.assignedChefId) {
            throw new Error(`OrderItem #${itemId} has no assigned chef`);
        }
        const queue = await this.getChefQueue(item.assignedChefId);
        this.logger.log(`Express ${isExpress ? 'SET' : 'CLEARED'} on item #${itemId} → chef #${item.assignedChefId} reordered`);
        return {
            chefId: item.assignedChefId,
            queue
        };
    }
    constructor(queueRepo){
        this.queueRepo = queueRepo;
        this.logger = new _common.Logger(QueueManagerService.name);
    }
};
QueueManagerService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _queuemanagerrepository.QueueManagerRepository === "undefined" ? Object : _queuemanagerrepository.QueueManagerRepository
    ])
], QueueManagerService);

//# sourceMappingURL=queue-manager.service.js.map