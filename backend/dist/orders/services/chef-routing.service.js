"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ChefRoutingService", {
    enumerable: true,
    get: function() {
        return ChefRoutingService;
    }
});
const _common = require("@nestjs/common");
const _chefroutingrepository = require("./chef-routing.repository");
const _client = require("@prisma/client");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
const CATEGORY_SECTION = {
    MAIN_COURSE: _client.KitchenSection.HOT,
    FAST_FOOD: _client.KitchenSection.HOT,
    APPETIZERS: _client.KitchenSection.PASTRY,
    DESSERTS: _client.KitchenSection.COLD,
    DRINKS: _client.KitchenSection.COLD
};
let ChefRoutingService = class ChefRoutingService {
    sectionForCategory(category) {
        return CATEGORY_SECTION[category] ?? _client.KitchenSection.HOT;
    }
    categoriesForSection(section) {
        return Object.entries(CATEGORY_SECTION).filter(([, s])=>s === section).map(([cat])=>cat);
    }
    async routeItem(menuItemId, newItemPrepTime, pendingQueueTimes = new Map()) {
        const menuItem = await this.routingRepo.findMenuItemCategory(menuItemId);
        if (!menuItem) return null;
        const section = this.sectionForCategory(menuItem.category);
        const chefs = await this.routingRepo.findOnlineChefsBySection(section);
        if (chefs.length === 0) {
            this.logger.warn(`No online ${section} chef for menuItem #${menuItemId}`);
            return null;
        }
        const activeItems = await this.routingRepo.findActiveItemsForChefs(chefs.map((c)=>c.id));
        const liveQueueTimes = new Map();
        for (const item of activeItems){
            if (item.assignedChefId === null) continue;
            const prev = liveQueueTimes.get(item.assignedChefId) ?? 0;
            liveQueueTimes.set(item.assignedChefId, prev + item.quantity * (item.MenuItem?.estimatedPrepTime ?? 10));
        }
        const winner = chefs.map((c)=>({
                ...c,
                effectiveQueueTime: (liveQueueTimes.get(c.id) ?? 0) + (pendingQueueTimes.get(c.id) ?? 0)
            })).sort((a, b)=>a.effectiveQueueTime - b.effectiveQueueTime)[0];
        const queueTime = winner.effectiveQueueTime + newItemPrepTime;
        const eta = new Date(Date.now() + queueTime * 60_000);
        this.logger.log(`menuItem #${menuItemId} → Chef ${winner.name} (#${winner.id}) ` + `section=${section} live=${liveQueueTimes.get(winner.id) ?? 0}min ` + `pending=${pendingQueueTimes.get(winner.id) ?? 0}min ` + `total=${queueTime}min`);
        return {
            chefId: winner.id,
            eta,
            queueTime
        };
    }
    async findBatchableChef(menuItemId, newItemPrepTime, pendingQueueTimes = new Map()) {
        const pendingRows = await this.routingRepo.findPendingItemsForBatch(menuItemId);
        if (pendingRows.length === 0) return null;
        const candidateIds = pendingRows.map((r)=>r.assignedChefId);
        const eligibleChefs = await this.routingRepo.findOnlineChefsByIds(candidateIds);
        if (eligibleChefs.length === 0) return null;
        const activeItems = await this.routingRepo.findActiveItemsForChefs(eligibleChefs.map((c)=>c.id));
        const liveQueueTimes = new Map();
        for (const item of activeItems){
            if (item.assignedChefId === null) continue;
            const prev = liveQueueTimes.get(item.assignedChefId) ?? 0;
            liveQueueTimes.set(item.assignedChefId, prev + item.quantity * (item.MenuItem?.estimatedPrepTime ?? 10));
        }
        const winner = eligibleChefs.map((c)=>({
                ...c,
                effectiveQueueTime: (liveQueueTimes.get(c.id) ?? 0) + (pendingQueueTimes.get(c.id) ?? 0)
            })).sort((a, b)=>a.effectiveQueueTime - b.effectiveQueueTime)[0];
        const queueTime = winner.effectiveQueueTime + newItemPrepTime;
        const eta = new Date(Date.now() + queueTime * 60_000);
        this.logger.log(`menuItem #${menuItemId} BATCHED → Chef ${winner.name} (#${winner.id}) ` + `live=${liveQueueTimes.get(winner.id) ?? 0}min ` + `pending=${pendingQueueTimes.get(winner.id) ?? 0}min total=${queueTime}min`);
        return {
            chefId: winner.id,
            eta,
            queueTime
        };
    }
    async getKitchenLoadSnapshot() {
        const chefs = await this.routingRepo.findOnlineChefLoadSnapshot();
        return chefs.map((c)=>({
                chefId: c.id,
                name: c.name,
                section: c.kitchenSection ?? 'UNKNOWN',
                queueTime: c.currentQueueTime
            }));
    }
    constructor(routingRepo){
        this.routingRepo = routingRepo;
        this.logger = new _common.Logger(ChefRoutingService.name);
    }
};
ChefRoutingService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _chefroutingrepository.ChefRoutingRepository === "undefined" ? Object : _chefroutingrepository.ChefRoutingRepository
    ])
], ChefRoutingService);

//# sourceMappingURL=chef-routing.service.js.map