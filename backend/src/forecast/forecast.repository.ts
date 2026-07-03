import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ForecastRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findCachedForecast(today: Date, staleAfter: Date) {
    return this.prisma.db.salesForecast.findMany({
      where: { date: { gte: today }, generatedAt: { gte: staleAfter } },
      orderBy: { date: 'asc' },
    });
  }

  async upsertForecastDay(data: {
    date: Date;
    predictedRevenue: number;
    lowerBound: number;
    upperBound: number;
    isHoliday: boolean;
    holidayName: string | null;
  }) {
    return this.prisma.db.salesForecast.upsert({
      where: { date: data.date },
      create: {
        date: data.date,
        predictedRevenue: data.predictedRevenue,
        lowerBound: data.lowerBound,
        upperBound: data.upperBound,
        isHoliday: data.isHoliday,
        holidayName: data.holidayName,
        generatedAt: new Date(),
      },
      update: {
        predictedRevenue: data.predictedRevenue,
        lowerBound: data.lowerBound,
        upperBound: data.upperBound,
        isHoliday: data.isHoliday,
        holidayName: data.holidayName,
        generatedAt: new Date(),
      },
    });
  }

  async findExistingSnapshot(date: Date) {
    return this.prisma.db.dailySalesSnapshot.findUnique({ where: { date } });
  }

  async findPaymentsForDate(dateOnly: Date, nextDay: Date) {
    return this.prisma.db.payment.findMany({
      where: {
        status: 'COMPLETED',
        createdAt: { gte: dateOnly, lt: nextDay },
      },
      select: { amount: true, orderId: true },
    });
  }

  async upsertDailySnapshot(data: {
    date: Date;
    totalRevenue: number;
    orderCount: number;
    weatherCondition: string | null;
    tempCelsius: number | null;
    isHoliday: boolean;
    holidayName: string | null;
  }) {
    return this.prisma.db.dailySalesSnapshot.upsert({
      where: { date: data.date },
      create: {
        date: data.date,
        totalRevenue: data.totalRevenue,
        orderCount: data.orderCount,
        weatherCondition: data.weatherCondition,
        tempCelsius: data.tempCelsius,
        isHoliday: data.isHoliday,
        holidayName: data.holidayName,
        isSynthetic: false,
      },
      update: {
        totalRevenue: data.totalRevenue,
        orderCount: data.orderCount,
        weatherCondition: data.weatherCondition,
        tempCelsius: data.tempCelsius,
        isHoliday: data.isHoliday,
        holidayName: data.holidayName,
        isSynthetic: false,
      },
    });
  }

  async findAllNonSyntheticSnapshotDates() {
    return this.prisma.db.dailySalesSnapshot.findMany({
      where: { isSynthetic: false },
      select: { date: true },
    });
  }

  async findCompletedPaymentsSince(cutoff: Date) {
    return this.prisma.db.payment.findMany({
      where: { status: 'COMPLETED', createdAt: { gte: cutoff } },
      select: { createdAt: true },
    });
  }

  async findAllSnapshots() {
    return this.prisma.db.dailySalesSnapshot.findMany({
      orderBy: { date: 'asc' },
    });
  }

  async findCachedItemForecast(tomorrow: Date, staleAfter: Date) {
    return this.prisma.db.itemSalesForecast.findMany({
      where: { date: tomorrow, generatedAt: { gte: staleAfter } },
      orderBy: { predictedQty: 'desc' },
    });
  }

  async findPaidOrderItemsSince(cutoff: Date) {
    return this.prisma.db.orderItem.findMany({
      where: {
        isPaid: true,
        status: { not: 'CANCELLED' },
        placedAt: { gte: cutoff },
      },
      select: {
        menuItemId: true,
        quantity: true,
        placedAt: true,
        MenuItem: { select: { name: true, category: true } },
      },
    });
  }

  async findAvailableMenuItems() {
    return this.prisma.db.menuItem.findMany({
      where: { isDeleted: false },
      select: { id: true, name: true, category: true, isAvailable: true },
    });
  }

  async deleteItemForecastsForDate(date: Date) {
    return this.prisma.db.itemSalesForecast.deleteMany({ where: { date } });
  }

  async createItemForecast(data: {
    date: Date;
    menuItemId: number;
    menuItemName: string;
    category: string;
    predictedQty: number;
    confidence: string;
  }) {
    return this.prisma.db.itemSalesForecast.create({
      data: {
        date: data.date,
        menuItemId: data.menuItemId,
        menuItemName: data.menuItemName,
        category: data.category,
        predictedQty: data.predictedQty,
        confidence: data.confidence,
        generatedAt: new Date(),
      },
    });
  }
}
