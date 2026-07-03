"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "PaymentsRepository", {
    enumerable: true,
    get: function() {
        return PaymentsRepository;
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
let PaymentsRepository = class PaymentsRepository {
    async findOrderWithSession(orderId) {
        return this.prisma.db.order.findUniqueOrThrow({
            where: {
                id: orderId
            },
            select: {
                id: true,
                sessionId: true,
                TableSession: {
                    select: {
                        tableNumber: true
                    }
                }
            }
        });
    }
    async createPayment(data) {
        return this.prisma.db.payment.create({
            data: {
                orderId: data.orderId,
                guestToken: data.guestToken,
                guestNickname: data.guestNickname,
                amount: data.amount,
                splitType: data.splitType,
                paymentMethod: data.paymentMethod,
                status: data.status
            }
        });
    }
    async findPaymentById(paymentId) {
        return this.prisma.db.payment.findUniqueOrThrow({
            where: {
                id: paymentId
            },
            select: {
                orderId: true,
                splitType: true,
                guestToken: true,
                guestNickname: true
            }
        });
    }
    async findPaymentWithStatus(paymentId) {
        return this.prisma.db.payment.findUniqueOrThrow({
            where: {
                id: paymentId
            },
            select: {
                orderId: true,
                splitType: true,
                guestToken: true,
                guestNickname: true,
                status: true
            }
        });
    }
    async countUnpaidItems(orderId) {
        return this.prisma.db.orderItem.count({
            where: {
                orderId,
                isPaid: false
            }
        });
    }
    async updatePaymentStatus(paymentId, status, payhereRef) {
        return this.prisma.db.payment.update({
            where: {
                id: paymentId
            },
            data: {
                status: status,
                ...payhereRef ? {
                    payhereRef
                } : {}
            }
        });
    }
    async updatePaymentFailed(paymentId) {
        return this.prisma.db.payment.update({
            where: {
                id: paymentId
            },
            data: {
                status: 'FAILED'
            },
            select: {
                orderId: true
            }
        });
    }
    async settlePartialPayments(orderId, excludeId) {
        return this.prisma.db.payment.updateMany({
            where: {
                orderId,
                status: 'PARTIAL',
                id: {
                    not: excludeId
                }
            },
            data: {
                status: 'COMPLETED'
            }
        });
    }
    async markAllItemsPaid(orderId) {
        return this.prisma.db.orderItem.updateMany({
            where: {
                orderId
            },
            data: {
                isPaid: true
            }
        });
    }
    async markItemsPaidByNickname(orderId, guestNickname) {
        return this.prisma.db.orderItem.updateMany({
            where: {
                orderId,
                guestNickname
            },
            data: {
                isPaid: true
            }
        });
    }
    async markItemsPaidByToken(orderId, guestToken) {
        return this.prisma.db.orderItem.updateMany({
            where: {
                orderId,
                guestToken
            },
            data: {
                isPaid: true
            }
        });
    }
    async completeSession(orderId) {
        const order = await this.prisma.db.order.findUnique({
            where: {
                id: orderId
            },
            select: {
                sessionId: true
            }
        });
        if (!order) return null;
        return this.prisma.db.tableSession.update({
            where: {
                id: order.sessionId
            },
            data: {
                status: 'COMPLETED',
                endedAt: new Date(),
                groupCart: [],
                confirmedCart: []
            }
        });
    }
    async getPaymentsByOrder(orderId) {
        return this.prisma.db.payment.findMany({
            where: {
                orderId
            },
            select: {
                id: true,
                status: true,
                paymentMethod: true,
                amount: true,
                createdAt: true
            }
        });
    }
    async findPaymentsByDate(date) {
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);
        const end = new Date(date);
        end.setHours(23, 59, 59, 999);
        return this.prisma.db.payment.findMany({
            where: {
                status: 'COMPLETED',
                createdAt: {
                    gte: start,
                    lte: end
                }
            },
            select: {
                id: true,
                amount: true,
                paymentMethod: true,
                splitType: true,
                guestNickname: true,
                createdAt: true,
                Order: {
                    select: {
                        id: true,
                        TableSession: {
                            select: {
                                tableNumber: true
                            }
                        },
                        OrderItem: {
                            where: {
                                status: {
                                    not: 'CANCELLED'
                                }
                            },
                            select: {
                                quantity: true,
                                isPaid: true,
                                MenuItem: {
                                    select: {
                                        name: true,
                                        price: true
                                    }
                                }
                            }
                        }
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
    }
    async findWeeklyRevenue() {
        const results = [];
        for(let i = 6; i >= 0; i--){
            const d = new Date();
            d.setDate(d.getDate() - i);
            const start = new Date(d);
            start.setHours(0, 0, 0, 0);
            const end = new Date(d);
            end.setHours(23, 59, 59, 999);
            const payments = await this.prisma.db.payment.findMany({
                where: {
                    status: 'COMPLETED',
                    createdAt: {
                        gte: start,
                        lte: end
                    }
                },
                select: {
                    amount: true
                }
            });
            const revenue = payments.reduce((sum, p)=>sum + Number(p.amount), 0);
            results.push({
                date: d.toISOString().slice(0, 10),
                revenue: Math.round(revenue * 100) / 100
            });
        }
        return results;
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
PaymentsRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], PaymentsRepository);

//# sourceMappingURL=payments.repository.js.map