import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ItemStatus } from '@prisma/client';

const OVERDUE_THRESHOLD_MIN = 20;

@Injectable()
export class PerformanceRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findChef(chefId: number) {
    return this.prisma.db.user.findUniqueOrThrow({
      where: { id: chefId },
      select: { id: true, name: true },
    });
  }

  async findAllChefIds() {
    return this.prisma.db.user.findMany({
      where: { role: 'CHEF', isDeleted: false },
      select: { id: true },
    });
  }

  async findCompletedItemsWithTimes(chefId: number) {
    return this.prisma.db.orderItem.findMany({
      where: {
        assignedChefId: chefId,
        status: ItemStatus.READY,
        acceptedAt: { not: null },
        completedAt: { not: null },
      },
      select: { acceptedAt: true, completedAt: true },
    });
  }

  async countOverdueItems(chefId: number) {
    const overdueThreshold = new Date(
      Date.now() - OVERDUE_THRESHOLD_MIN * 60_000,
    );
    return this.prisma.db.orderItem.count({
      where: {
        assignedChefId: chefId,
        status: { in: [ItemStatus.QUEUED, ItemStatus.COOKING] },
        acceptedAt: { lt: overdueThreshold },
      },
    });
  }

  async findDailyItems(chefId: number, startOfDay: Date) {
    return this.prisma.db.orderItem.findMany({
      where: {
        assignedChefId: chefId,
        status: { in: [ItemStatus.READY, ItemStatus.SERVED] },
        completedAt: { not: null, gte: startOfDay },
      },
      select: { orderId: true, completedAt: true, placedAt: true },
    });
  }

  async findHourlyItems(chefId: number, startOfDay: Date) {
    return this.prisma.db.orderItem.findMany({
      where: {
        assignedChefId: chefId,
        status: { in: [ItemStatus.READY, ItemStatus.SERVED] },
        completedAt: { not: null, gte: startOfDay },
      },
      select: { orderId: true, completedAt: true },
    });
  }

  async getDashboardCounts(startOfDay: Date, overdueThreshold: Date) {
    return Promise.all([
      this.prisma.db.orderItem.count({
        where: {
          status: {
            in: [ItemStatus.PENDING, ItemStatus.QUEUED, ItemStatus.COOKING],
          },
        },
      }),
      this.prisma.db.payment.aggregate({
        _sum: { amount: true },
        where: { status: 'COMPLETED', createdAt: { gte: startOfDay } },
      }),
      this.prisma.db.tableSession.count({ where: { status: 'ACTIVE' } }),
      this.prisma.db.restaurantTable.count({ where: { isActive: true } }),
      this.prisma.db.order.findMany({
        where: { status: 'CONFIRMED' },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          TableSession: { select: { tableNumber: true } },
          OrderItem: {
            include: { MenuItem: { select: { name: true } } },
            orderBy: { id: 'asc' },
          },
        },
      }),
      this.prisma.db.orderItem.findMany({
        where: {
          status: { in: [ItemStatus.COOKING, ItemStatus.QUEUED] },
          acceptedAt: { lt: overdueThreshold, not: null },
        },
        select: { orderId: true, acceptedAt: true },
        distinct: ['orderId'],
        take: 4,
      }),
      this.prisma.db.orderItem.findMany({
        where: { status: ItemStatus.READY },
        select: { orderId: true, completedAt: true },
        distinct: ['orderId'],
        take: 4,
      }),
    ]);
  }

  async findOrdersWithTableNumbers(orderIds: number[]) {
    return this.prisma.db.order.findMany({
      where: { id: { in: orderIds } },
      select: { id: true, TableSession: { select: { tableNumber: true } } },
    });
  }
}
