"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "EtaCalculatorRepository", {
    enumerable: true,
    get: function() {
        return EtaCalculatorRepository;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../prisma/prisma.service");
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
const ACTIVE_STATUSES = [
    _client.ItemStatus.PENDING,
    _client.ItemStatus.QUEUED,
    _client.ItemStatus.COOKING
];
let EtaCalculatorRepository = class EtaCalculatorRepository {
    async findActiveItemsForChef(chefId) {
        return this.prisma.db.orderItem.findMany({
            where: {
                assignedChefId: chefId,
                status: {
                    in: ACTIVE_STATUSES
                }
            },
            select: {
                quantity: true,
                MenuItem: {
                    select: {
                        estimatedPrepTime: true
                    }
                }
            }
        });
    }
    async updateChefQueueTime(chefId, queueTime) {
        return this.prisma.db.user.update({
            where: {
                id: chefId
            },
            data: {
                currentQueueTime: queueTime
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
EtaCalculatorRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], EtaCalculatorRepository);

//# sourceMappingURL=eta-calculator.repository.js.map