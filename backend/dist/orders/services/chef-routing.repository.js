"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ChefRoutingRepository", {
    enumerable: true,
    get: function() {
        return ChefRoutingRepository;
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
let ChefRoutingRepository = class ChefRoutingRepository {
    async findMenuItemCategory(menuItemId) {
        return this.prisma.db.menuItem.findUnique({
            where: {
                id: menuItemId
            },
            select: {
                category: true
            }
        });
    }
    async findOnlineChefsBySection(section) {
        return this.prisma.db.user.findMany({
            where: {
                role: 'CHEF',
                kitchenSection: section,
                isOnline: true,
                isSuspended: false,
                isDeleted: false
            },
            select: {
                id: true,
                name: true
            }
        });
    }
    async findOnlineChefsByIds(ids) {
        return this.prisma.db.user.findMany({
            where: {
                id: {
                    in: ids
                },
                isOnline: true,
                isSuspended: false,
                isDeleted: false
            },
            select: {
                id: true,
                name: true
            }
        });
    }
    async findActiveItemsForChefs(chefIds) {
        return this.prisma.db.orderItem.findMany({
            where: {
                assignedChefId: {
                    in: chefIds
                },
                status: {
                    in: ACTIVE_STATUSES
                }
            },
            select: {
                assignedChefId: true,
                quantity: true,
                MenuItem: {
                    select: {
                        estimatedPrepTime: true
                    }
                }
            }
        });
    }
    async findPendingItemsForBatch(menuItemId) {
        return this.prisma.db.orderItem.findMany({
            where: {
                menuItemId,
                status: _client.ItemStatus.PENDING,
                isExpress: false,
                assignedChefId: {
                    not: null
                }
            },
            select: {
                assignedChefId: true
            },
            distinct: [
                'assignedChefId'
            ]
        });
    }
    async findOnlineChefLoadSnapshot() {
        return this.prisma.db.user.findMany({
            where: {
                role: 'CHEF',
                isOnline: true,
                isSuspended: false,
                isDeleted: false
            },
            select: {
                id: true,
                name: true,
                kitchenSection: true,
                currentQueueTime: true
            },
            orderBy: {
                currentQueueTime: 'asc'
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
ChefRoutingRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], ChefRoutingRepository);

//# sourceMappingURL=chef-routing.repository.js.map