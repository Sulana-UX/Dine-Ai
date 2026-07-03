"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TablesRepository", {
    enumerable: true,
    get: function() {
        return TablesRepository;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../prisma/prisma.service");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let TablesRepository = class TablesRepository {
    async findActiveTables() {
        return this.prisma.db.restaurantTable.findMany({
            where: {
                isActive: true,
                qrCodeUrl: {
                    not: null
                }
            },
            orderBy: {
                tableNumber: 'asc'
            }
        });
    }
    async findAllActiveTables() {
        return this.prisma.db.restaurantTable.findMany({
            where: {
                isActive: true
            },
            orderBy: {
                tableNumber: 'asc'
            }
        });
    }
    async findTableById(id) {
        return this.prisma.db.restaurantTable.findUnique({
            where: {
                id
            },
            select: {
                id: true,
                isActive: true
            }
        });
    }
    async findTableByNumber(tableNumber) {
        return this.prisma.db.restaurantTable.findUnique({
            where: {
                tableNumber
            }
        });
    }
    async createTable(tableNumber) {
        return this.prisma.db.restaurantTable.create({
            data: {
                tableNumber
            }
        });
    }
    async reactivateTable(id) {
        return this.prisma.db.restaurantTable.update({
            where: {
                id
            },
            data: {
                isActive: true
            }
        });
    }
    async updateQr(id, qrCodeUrl) {
        return this.prisma.db.restaurantTable.update({
            where: {
                id
            },
            data: {
                qrCodeUrl
            }
        });
    }
    async deactivateTable(id) {
        return this.prisma.db.restaurantTable.update({
            where: {
                id
            },
            data: {
                isActive: false
            }
        });
    }
    async findActiveSession(tableNumber, includeOrders) {
        const orderInclude = {
            Order: {
                where: {
                    status: 'CONFIRMED'
                },
                include: {
                    OrderItem: {
                        where: {
                            status: {
                                not: 'CANCELLED'
                            }
                        },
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
                },
                orderBy: {
                    createdAt: 'asc'
                }
            }
        };
        return this.prisma.db.tableSession.findFirst({
            where: {
                tableNumber,
                status: 'ACTIVE'
            },
            include: includeOrders ? orderInclude : undefined
        });
    }
    async findActiveSessionForLiveOps(tableNumber) {
        return this.prisma.db.tableSession.findFirst({
            where: {
                tableNumber,
                status: 'ACTIVE'
            },
            include: {
                Order: {
                    where: {
                        status: {
                            not: 'CANCELLED'
                        }
                    },
                    include: {
                        OrderItem: {
                            where: {
                                status: {
                                    not: 'CANCELLED'
                                }
                            },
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
                        },
                        Payment: {
                            select: {
                                id: true
                            }
                        }
                    },
                    orderBy: {
                        createdAt: 'asc'
                    }
                }
            }
        });
    }
    async findActiveSessionWithConfirmedOrders(tableNumber) {
        return this.prisma.db.tableSession.findFirst({
            where: {
                tableNumber,
                status: 'ACTIVE'
            },
            include: {
                Order: {
                    where: {
                        status: 'CONFIRMED'
                    },
                    select: {
                        id: true
                    }
                }
            }
        });
    }
    async findCompletedSessionsForWaiter(waiterId, dayStart, dayEnd) {
        return this.prisma.db.tableSession.findMany({
            where: {
                status: 'COMPLETED',
                endedAt: {
                    gte: dayStart,
                    lte: dayEnd
                },
                assignedWaiterIds: {
                    has: waiterId
                }
            },
            select: {
                id: true,
                tableNumber: true,
                endedAt: true,
                Order: {
                    where: {
                        status: {
                            not: 'CANCELLED'
                        }
                    },
                    select: {
                        id: true,
                        OrderItem: {
                            where: {
                                status: {
                                    not: 'CANCELLED'
                                }
                            },
                            select: {
                                id: true,
                                quantity: true,
                                notes: true,
                                isExpress: true,
                                MenuItem: {
                                    select: {
                                        name: true
                                    }
                                }
                            },
                            orderBy: {
                                id: 'asc'
                            }
                        },
                        Payment: {
                            where: {
                                status: 'COMPLETED'
                            },
                            select: {
                                amount: true
                            }
                        }
                    },
                    orderBy: {
                        createdAt: 'asc'
                    }
                }
            },
            orderBy: {
                endedAt: 'desc'
            }
        });
    }
    async findWaiters() {
        return this.prisma.db.user.findMany({
            where: {
                role: 'WAITER',
                isDeleted: false
            },
            select: {
                id: true,
                name: true
            }
        });
    }
    async findAssignedWaiterIds(tableNumbers) {
        if (tableNumbers.length === 0) return new Map();
        const rows = await this.prisma.db.$queryRaw`
      SELECT "tableNumber", "assignedWaiterIds"
      FROM "TableSession"
      WHERE "tableNumber" = ANY(${tableNumbers}::text[]) AND status = 'ACTIVE'
    `;
        return new Map(rows.map((r)=>[
                r.tableNumber,
                r.assignedWaiterIds
            ]));
    }
    async findReadyItemsOnTable(orderIds) {
        return this.prisma.db.orderItem.findMany({
            where: {
                orderId: {
                    in: orderIds
                },
                status: 'READY'
            },
            select: {
                id: true,
                orderId: true
            }
        });
    }
    async markItemServed(itemId) {
        return this.prisma.db.orderItem.update({
            where: {
                id: itemId,
                status: 'READY'
            },
            data: {
                status: 'SERVED',
                servedAt: new Date()
            },
            select: {
                orderId: true
            }
        });
    }
    async markItemsServed(itemIds, now) {
        return this.prisma.db.orderItem.updateMany({
            where: {
                id: {
                    in: itemIds
                }
            },
            data: {
                status: 'SERVED',
                servedAt: now
            }
        });
    }
    async findActiveSessionForClear(tableNumber) {
        return this.prisma.db.tableSession.findFirst({
            where: {
                tableNumber,
                status: 'ACTIVE'
            },
            select: {
                id: true,
                // Fetch ALL non-cancelled, non-served orders — if any exist the table cannot be cleared
                Order: {
                    where: {
                        status: {
                            not: 'CANCELLED'
                        }
                    },
                    select: {
                        id: true,
                        OrderItem: {
                            where: {
                                status: {
                                    notIn: [
                                        'CANCELLED',
                                        'SERVED'
                                    ]
                                }
                            },
                            select: {
                                id: true
                            },
                            take: 1
                        }
                    },
                    take: 1
                }
            }
        });
    }
    async deleteSessionCascade(sessionId) {
        return this.prisma.db.$transaction(async (tx)=>{
            const orders = await tx.order.findMany({
                where: {
                    sessionId
                },
                select: {
                    id: true
                }
            });
            const orderIds = orders.map((o)=>o.id);
            if (orderIds.length > 0) {
                await tx.orderItem.deleteMany({
                    where: {
                        orderId: {
                            in: orderIds
                        }
                    }
                });
                await tx.payment.deleteMany({
                    where: {
                        orderId: {
                            in: orderIds
                        }
                    }
                });
                await tx.order.deleteMany({
                    where: {
                        id: {
                            in: orderIds
                        }
                    }
                });
            }
            await tx.tableSession.delete({
                where: {
                    id: sessionId
                }
            });
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
TablesRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], TablesRepository);

//# sourceMappingURL=tables.repository.js.map