"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "QueueManagerRepository", {
    enumerable: true,
    get: function() {
        return QueueManagerRepository;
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
let QueueManagerRepository = class QueueManagerRepository {
    async findChefSection(chefId) {
        return this.prisma.db.user.findUnique({
            where: {
                id: chefId
            },
            select: {
                kitchenSection: true
            }
        });
    }
    async findActiveQueueForChef(chefId) {
        return this.prisma.db.orderItem.findMany({
            where: {
                assignedChefId: chefId,
                status: {
                    in: ACTIVE_STATUSES
                }
            },
            select: {
                id: true,
                orderId: true,
                quantity: true,
                notes: true,
                isExpress: true,
                acceptedAt: true,
                status: true,
                eta: true,
                guestNickname: true,
                MenuItem: {
                    select: {
                        name: true
                    }
                },
                Order: {
                    select: {
                        createdAt: true,
                        TableSession: {
                            select: {
                                tableNumber: true
                            }
                        }
                    }
                }
            }
        });
    }
    async updateExpressFlag(itemId, isExpress) {
        return this.prisma.db.orderItem.update({
            where: {
                id: itemId
            },
            data: {
                isExpress
            },
            select: {
                assignedChefId: true
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
QueueManagerRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], QueueManagerRepository);

//# sourceMappingURL=queue-manager.repository.js.map