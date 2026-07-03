"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "OrdersRepository", {
    enumerable: true,
    get: function() {
        return OrdersRepository;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../prisma/prisma.service");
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
let OrdersRepository = class OrdersRepository {
    // ── Session management ──────────────────────────────────────────────────────
    async findActiveSession(tableNumber) {
        return this.prisma.db.tableSession.findFirst({
            where: {
                tableNumber,
                status: 'ACTIVE'
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
    }
    async createSession(tableNumber, guestNickname) {
        return this.prisma.db.tableSession.create({
            data: {
                tableNumber,
                members: [
                    guestNickname
                ],
                status: 'ACTIVE'
            }
        });
    }
    async addSessionMember(sessionId, guestNickname) {
        return this.prisma.db.tableSession.update({
            where: {
                id: sessionId
            },
            data: {
                members: {
                    push: guestNickname
                }
            }
        });
    }
    // ── Menu items ──────────────────────────────────────────────────────────────
    async findMenuItemsByIds(ids) {
        return this.prisma.db.menuItem.findMany({
            where: {
                id: {
                    in: ids
                }
            },
            select: {
                id: true,
                estimatedPrepTime: true,
                category: true
            }
        });
    }
    // ── Orders ──────────────────────────────────────────────────────────────────
    async findOrderIdsBySession(sessionId) {
        return this.prisma.db.order.findMany({
            where: {
                sessionId,
                status: {
                    not: 'CANCELLED'
                }
            },
            select: {
                id: true
            }
        });
    }
    async createOrder(sessionId, total, items) {
        return this.prisma.db.order.create({
            data: {
                sessionId,
                status: 'CONFIRMED',
                orderType: 'DINE_IN',
                totalAmount: total,
                OrderItem: {
                    create: items.map((line)=>({
                            menuItemId: line.menuItemId,
                            quantity: line.quantity,
                            unitPrice: line.unitPrice,
                            notes: line.notes ?? undefined,
                            isExpress: line.isExpress,
                            guestToken: line.guestToken,
                            guestNickname: line.guestNickname,
                            status: _client.ItemStatus.PENDING,
                            assignedChefId: line.assignedChefId,
                            eta: line.eta
                        }))
                }
            },
            select: {
                id: true,
                OrderItem: {
                    select: {
                        id: true,
                        menuItemId: true,
                        status: true,
                        guestNickname: true,
                        quantity: true,
                        isExpress: true
                    }
                }
            }
        });
    }
    async findOrderById(orderId) {
        return this.prisma.db.order.findUniqueOrThrow({
            where: {
                id: orderId
            },
            select: {
                sessionId: true
            }
        });
    }
    async cancelOrder(orderId) {
        return this.prisma.db.order.update({
            where: {
                id: orderId
            },
            data: {
                status: 'CANCELLED'
            }
        });
    }
    async findOrderForReadyNotify(orderId) {
        return this.prisma.db.order.findUnique({
            where: {
                id: orderId
            },
            select: {
                TableSession: {
                    select: {
                        tableNumber: true
                    }
                }
            }
        });
    }
    // ── Order items ─────────────────────────────────────────────────────────────
    async findPendingItemsForMerge(orderIds, menuItemIds, guestNickname) {
        return this.prisma.db.orderItem.findMany({
            where: {
                orderId: {
                    in: orderIds
                },
                menuItemId: {
                    in: menuItemIds
                },
                guestNickname,
                status: _client.ItemStatus.PENDING
            },
            select: {
                id: true,
                menuItemId: true,
                quantity: true,
                isExpress: true,
                assignedChefId: true,
                orderId: true
            }
        });
    }
    async findPendingItemsOnOrder(orderId, menuItemIds) {
        return this.prisma.db.orderItem.findMany({
            where: {
                orderId,
                menuItemId: {
                    in: menuItemIds
                },
                status: 'PENDING'
            },
            select: {
                id: true,
                menuItemId: true,
                quantity: true,
                guestNickname: true,
                notes: true,
                isExpress: true
            }
        });
    }
    async mergeOrderItem(id, quantity) {
        return this.prisma.db.orderItem.update({
            where: {
                id
            },
            data: {
                quantity: {
                    increment: quantity
                }
            },
            select: {
                id: true,
                menuItemId: true,
                status: true,
                guestNickname: true,
                quantity: true,
                assignedChefId: true,
                isExpress: true,
                orderId: true
            }
        });
    }
    async createOrderItems(orderId, items) {
        return this.prisma.db.$transaction(items.map((line)=>this.prisma.db.orderItem.create({
                data: {
                    orderId,
                    menuItemId: line.menuItemId,
                    quantity: line.quantity,
                    unitPrice: line.unitPrice,
                    notes: line.notes ?? undefined,
                    isExpress: line.isExpress,
                    guestToken: line.guestToken,
                    guestNickname: line.guestNickname,
                    status: _client.ItemStatus.PENDING,
                    assignedChefId: line.assignedChefId,
                    eta: line.eta
                },
                select: {
                    id: true,
                    menuItemId: true,
                    status: true,
                    guestNickname: true,
                    quantity: true,
                    isExpress: true
                }
            })));
    }
    async findOrderItems(orderId) {
        return this.prisma.db.orderItem.findMany({
            where: {
                orderId
            },
            select: {
                status: true
            }
        });
    }
    async findOrderItemStatuses(orderId) {
        return this.prisma.db.orderItem.findMany({
            where: {
                orderId
            },
            select: {
                id: true,
                menuItemId: true,
                status: true,
                guestNickname: true,
                quantity: true,
                isExpress: true,
                isPaid: true
            }
        });
    }
    async findOrderItemById(itemId) {
        return this.prisma.db.orderItem.findUnique({
            where: {
                id: itemId
            },
            select: {
                id: true,
                orderId: true,
                guestNickname: true,
                assignedChefId: true,
                status: true,
                quantity: true
            }
        });
    }
    async findOrderItemForTransition(itemId) {
        return this.prisma.db.orderItem.findUniqueOrThrow({
            where: {
                id: itemId
            },
            select: {
                id: true,
                orderId: true,
                assignedChefId: true,
                status: true,
                eta: true
            }
        });
    }
    async deleteOrderItem(itemId) {
        return this.prisma.db.orderItem.delete({
            where: {
                id: itemId
            }
        });
    }
    async decrementOrderItemQty(itemId, quantity) {
        return this.prisma.db.orderItem.update({
            where: {
                id: itemId
            },
            data: {
                quantity: {
                    decrement: quantity
                }
            }
        });
    }
    async countOrderItems(orderId) {
        return this.prisma.db.orderItem.count({
            where: {
                orderId
            }
        });
    }
    async transitionItem(itemId, status, timestampField, now, isReady) {
        return this.prisma.db.orderItem.update({
            where: {
                id: itemId
            },
            data: {
                status,
                ...timestampField ? {
                    [timestampField]: now
                } : {},
                ...isReady ? {
                    readyAt: now
                } : {}
            }
        });
    }
    // ── Orphaned item rerouting ─────────────────────────────────────────────────
    async findUserKitchenSection(chefId) {
        return this.prisma.db.user.findUnique({
            where: {
                id: chefId
            },
            select: {
                kitchenSection: true
            }
        });
    }
    async findOrphanedItems(categories) {
        return this.prisma.db.orderItem.findMany({
            where: {
                assignedChefId: null,
                status: _client.ItemStatus.PENDING,
                MenuItem: {
                    category: {
                        in: categories
                    }
                }
            },
            select: {
                id: true,
                orderId: true
            }
        });
    }
    async assignChefToItems(itemIds, chefId) {
        return this.prisma.db.orderItem.updateMany({
            where: {
                id: {
                    in: itemIds
                }
            },
            data: {
                assignedChefId: chefId
            }
        });
    }
    // ── Session orders for upgrade check ───────────────────────────────────────
    async findSessionOrderItems(sessionId) {
        return this.prisma.db.order.findMany({
            where: {
                sessionId,
                status: 'CONFIRMED'
            },
            select: {
                OrderItem: {
                    select: {
                        quantity: true
                    }
                }
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
OrdersRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], OrdersRepository);

//# sourceMappingURL=orders.repository.js.map