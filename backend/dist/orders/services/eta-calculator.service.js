"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "EtaCalculatorService", {
    enumerable: true,
    get: function() {
        return EtaCalculatorService;
    }
});
const _common = require("@nestjs/common");
const _etacalculatorrepository = require("./eta-calculator.repository");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let EtaCalculatorService = class EtaCalculatorService {
    async getChefQueueTime(chefId) {
        const items = await this.etaRepo.findActiveItemsForChef(chefId);
        return items.reduce((sum, item)=>sum + item.quantity * (item.MenuItem?.estimatedPrepTime ?? 10), 0);
    }
    calculateEtaDate(currentQueueMin, newItemPrepMin) {
        return new Date(Date.now() + (currentQueueMin + newItemPrepMin) * 60_000);
    }
    async syncChefQueueTime(chefId) {
        const total = await this.getChefQueueTime(chefId);
        await this.etaRepo.updateChefQueueTime(chefId, total);
        return total;
    }
    constructor(etaRepo){
        this.etaRepo = etaRepo;
    }
};
EtaCalculatorService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _etacalculatorrepository.EtaCalculatorRepository === "undefined" ? Object : _etacalculatorrepository.EtaCalculatorRepository
    ])
], EtaCalculatorService);

//# sourceMappingURL=eta-calculator.service.js.map