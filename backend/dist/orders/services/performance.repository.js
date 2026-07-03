"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "PerformanceRepository", {
    enumerable: true,
    get: function() {
        return PerformanceRepository;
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
const OVERDUE_THRESHOLD_MIN = 20;
let PerformanceRepository = class PerformanceRepository {
    async findChef(chefId) {
        return this.prisma.db.user.findUniqueOrThrow({
            where: {
                id: chefId
            },
            select: {
                id: true,
                name: true
            }
        });
    }
    async findAllChefIds() {
        return this.prisma.db.user.findMany({
            where: {
                role: 'CHEF',
                isDeleted: false
            },
            select: {
                id: true
            }
        });
    }
    async findCompletedItemsWithTimes(chefId) {
        return this.prisma.db.orderItem.findMany({
            where: {
                assignedChefId: chefId,
                status: _client.ItemStatus.READY,
                acceptedAt: {
                    not: null
                },
                completedAt: {
                    not: null
                }
            },
            select: {
                acceptedAt: true,
                completedAt: true
            }
        });
    }
    async countOverdueItems(chefId) {
        const overdueThreshold = new Date(Date.now() - OVERDUE_THRESHOLD_MIN * 60_000);
        return this.prisma.db.orderItem.count({
            where: {
                assignedChefId: chefId,
                status: {
                    in: [
                        _client.ItemStatus.QUEUED,
                        _client.ItemStatus.COOKING
                    ]
                },
                acceptedAt: {
                    lt: overdueThreshold
                }
            }
        });
    }
    async findDailyItems(chefId, startOfDay) {
        return this.prisma.db.orderItem.findMany({
            where: {
                assignedChefId: chefId,
                status: {
                    in: [
                        _client.ItemStatus.READY,
                        _client.ItemStatus.SERVED
                    ]
                },
                completedAt: {
                    not: null,
                    gte: startOfDay
                }
            },
            select: {
                orderId: true,
                completedAt: true,
                placedAt: true
            }
        });
    }
    async findHourlyItems(chefId, startOfDay) {
        return this.prisma.db.orderItem.findMany({
            where: {
                assignedChefId: chefId,
                status: {
                    in: [
                        _client.ItemStatus.READY,
                        _client.ItemStatus.SERVED
                    ]
                },
                completedAt: {
                    not: null,
                    gte: startOfDay
                }
            },
            select: {
                orderId: true,
                completedAt: true
            }
        });
    }
    async getDashboardCounts(startOfDay, overdueThreshold) {
        return Promise.all([
            this.prisma.db.orderItem.count({
                where: {
                    status: {
                        in: [
                            _client.ItemStatus.PENDING,
                            _client.ItemStatus.QUEUED,
                            _client.ItemStatus.COOKING
                        ]
                    }
                }
            }),
            this.prisma.db.payment.aggregate({
                _sum: {
                    amount: true
                },
                where: {
                    status: 'COMPLETED',
                    createdAt: {
                        gte: startOfDay
                    }
                }
            }),
            this.prisma.db.tableSession.count({
                where: {
                    status: 'ACTIVE'
                }
            }),
            this.prisma.db.restaurantTable.count({
                where: {
                    isActive: true
                }
            }),
            this.prisma.db.order.findMany({
                where: {
                    status: 'CONFIRMED'
                },
                orderBy: {
                    createdAt: 'desc'
                },
                take: 5,
                include: {
                    TableSession: {
                        select: {
                            tableNumber: true
                        }
                    },
                    OrderItem: {
                        include: {
                            MenuItem: {
                                select: {
                                    name: true
                                }
                            }
                        },
                        orderBy: {
                            id: 'asc'
                        }
                    }
                }
            }),
            this.prisma.db.orderItem.findMany({
                where: {
                    status: {
                        in: [
                            _client.ItemStatus.COOKING,
                            _client.ItemStatus.QUEUED
                        ]
                    },
                    acceptedAt: {
                        lt: overdueThreshold,
                        not: null
                    }
                },
                select: {
                    orderId: true,
                    acceptedAt: true
                },
                distinct: [
                    'orderId'
                ],
                take: 4
            }),
            this.prisma.db.orderItem.findMany({
                where: {
                    status: _client.ItemStatus.READY
                },
                select: {
                    orderId: true,
                    completedAt: true
                },
                distinct: [
                    'orderId'
                ],
                take: 4
            })
        ]);
    }
    async findOrdersWithTableNumbers(orderIds) {
        return this.prisma.db.order.findMany({
            where: {
                id: {
                    in: orderIds
                }
            },
            select: {
                id: true,
                TableSession: {
                    select: {
                        tableNumber: true
                    }
                }
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
PerformanceRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], PerformanceRepository);

//# sourceMappingURL=performance.repository.js.map