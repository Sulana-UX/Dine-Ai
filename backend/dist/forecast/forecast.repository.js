"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ForecastRepository", {
    enumerable: true,
    get: function() {
        return ForecastRepository;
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
let ForecastRepository = class ForecastRepository {
    async findCachedForecast(today, staleAfter) {
        return this.prisma.db.salesForecast.findMany({
            where: {
                date: {
                    gte: today
                },
                generatedAt: {
                    gte: staleAfter
                }
            },
            orderBy: {
                date: 'asc'
            }
        });
    }
    async upsertForecastDay(data) {
        return this.prisma.db.salesForecast.upsert({
            where: {
                date: data.date
            },
            create: {
                date: data.date,
                predictedRevenue: data.predictedRevenue,
                lowerBound: data.lowerBound,
                upperBound: data.upperBound,
                isHoliday: data.isHoliday,
                holidayName: data.holidayName,
                generatedAt: new Date()
            },
            update: {
                predictedRevenue: data.predictedRevenue,
                lowerBound: data.lowerBound,
                upperBound: data.upperBound,
                isHoliday: data.isHoliday,
                holidayName: data.holidayName,
                generatedAt: new Date()
            }
        });
    }
    async findExistingSnapshot(date) {
        return this.prisma.db.dailySalesSnapshot.findUnique({
            where: {
                date
            }
        });
    }
    async findPaymentsForDate(dateOnly, nextDay) {
        return this.prisma.db.payment.findMany({
            where: {
                status: 'COMPLETED',
                createdAt: {
                    gte: dateOnly,
                    lt: nextDay
                }
            },
            select: {
                amount: true,
                orderId: true
            }
        });
    }
    async upsertDailySnapshot(data) {
        return this.prisma.db.dailySalesSnapshot.upsert({
            where: {
                date: data.date
            },
            create: {
                date: data.date,
                totalRevenue: data.totalRevenue,
                orderCount: data.orderCount,
                weatherCondition: data.weatherCondition,
                tempCelsius: data.tempCelsius,
                isHoliday: data.isHoliday,
                holidayName: data.holidayName,
                isSynthetic: false
            },
            update: {
                totalRevenue: data.totalRevenue,
                orderCount: data.orderCount,
                weatherCondition: data.weatherCondition,
                tempCelsius: data.tempCelsius,
                isHoliday: data.isHoliday,
                holidayName: data.holidayName,
                isSynthetic: false
            }
        });
    }
    async findAllNonSyntheticSnapshotDates() {
        return this.prisma.db.dailySalesSnapshot.findMany({
            where: {
                isSynthetic: false
            },
            select: {
                date: true
            }
        });
    }
    async findCompletedPaymentsSince(cutoff) {
        return this.prisma.db.payment.findMany({
            where: {
                status: 'COMPLETED',
                createdAt: {
                    gte: cutoff
                }
            },
            select: {
                createdAt: true
            }
        });
    }
    async findAllSnapshots() {
        return this.prisma.db.dailySalesSnapshot.findMany({
            orderBy: {
                date: 'asc'
            }
        });
    }
    async findCachedItemForecast(tomorrow, staleAfter) {
        return this.prisma.db.itemSalesForecast.findMany({
            where: {
                date: tomorrow,
                generatedAt: {
                    gte: staleAfter
                }
            },
            orderBy: {
                predictedQty: 'desc'
            }
        });
    }
    async findPaidOrderItemsSince(cutoff) {
        return this.prisma.db.orderItem.findMany({
            where: {
                isPaid: true,
                status: {
                    not: 'CANCELLED'
                },
                placedAt: {
                    gte: cutoff
                }
            },
            select: {
                menuItemId: true,
                quantity: true,
                placedAt: true,
                MenuItem: {
                    select: {
                        name: true,
                        category: true
                    }
                }
            }
        });
    }
    async findAvailableMenuItems() {
        return this.prisma.db.menuItem.findMany({
            where: {
                isDeleted: false
            },
            select: {
                id: true,
                name: true,
                category: true,
                isAvailable: true
            }
        });
    }
    async deleteItemForecastsForDate(date) {
        return this.prisma.db.itemSalesForecast.deleteMany({
            where: {
                date
            }
        });
    }
    async createItemForecast(data) {
        return this.prisma.db.itemSalesForecast.create({
            data: {
                date: data.date,
                menuItemId: data.menuItemId,
                menuItemName: data.menuItemName,
                category: data.category,
                predictedQty: data.predictedQty,
                confidence: data.confidence,
                generatedAt: new Date()
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
ForecastRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], ForecastRepository);

//# sourceMappingURL=forecast.repository.js.map