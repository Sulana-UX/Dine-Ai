import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TablesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findActiveTables() {
    return this.prisma.db.restaurantTable.findMany({
      where: { isActive: true, qrCodeUrl: { not: null } },
      orderBy: { tableNumber: 'asc' },
    });
  }

  async findAllActiveTables() {
    return this.prisma.db.restaurantTable.findMany({
      where: { isActive: true },
      orderBy: { tableNumber: 'asc' },
    });
  }

  async findTableById(id: number) {
    return this.prisma.db.restaurantTable.findUnique({
      where: { id },
      select: { id: true, isActive: true },
    });
  }

  async findTableByNumber(tableNumber: string) {
    return this.prisma.db.restaurantTable.findUnique({
      where: { tableNumber },
    });
  }

  async createTable(tableNumber: string) {
    return this.prisma.db.restaurantTable.create({
      data: { tableNumber },
    });
  }

  async reactivateTable(id: number) {
    return this.prisma.db.restaurantTable.update({
      where: { id },
      data: { isActive: true },
    });
  }

  async updateQr(id: number, qrCodeUrl: string | null) {
    return this.prisma.db.restaurantTable.update({
      where: { id },
      data: { qrCodeUrl },
    });
  }

  async deactivateTable(id: number) {
    return this.prisma.db.restaurantTable.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async findActiveSession(tableNumber: string, includeOrders: boolean) {
    const orderInclude = {
      Order: {
        where: { status: 'CONFIRMED' as const },
        include: {
          OrderItem: {
            where: { status: { not: 'CANCELLED' as const } },
            include: { MenuItem: { select: { name: true } } },
            orderBy: { id: 'asc' as const },
          },
        },
        orderBy: { createdAt: 'asc' as const },
      },
    } as const;

    return this.prisma.db.tableSession.findFirst({
      where: { tableNumber, status: 'ACTIVE' },
      include: includeOrders ? orderInclude : undefined,
    });
  }

  async findActiveSessionForLiveOps(tableNumber: string) {
    return this.prisma.db.tableSession.findFirst({
      where: { tableNumber, status: 'ACTIVE' },
      include: {
        Order: {
          where: { status: { not: 'CANCELLED' } },
          include: {
            OrderItem: {
              where: { status: { not: 'CANCELLED' } },
              include: { MenuItem: { select: { name: true } } },
              orderBy: { id: 'asc' },
            },
            Payment: { select: { id: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  async findActiveSessionWithConfirmedOrders(tableNumber: string) {
    return this.prisma.db.tableSession.findFirst({
      where: { tableNumber, status: 'ACTIVE' },
      include: {
        Order: { where: { status: 'CONFIRMED' }, select: { id: true } },
      },
    });
  }

  async findCompletedSessionsForWaiter(
    waiterId: number,
    dayStart: Date,
    dayEnd: Date,
  ) {
    return this.prisma.db.tableSession.findMany({
      where: {
        status: 'COMPLETED',
        endedAt: { gte: dayStart, lte: dayEnd },
        assignedWaiterIds: { has: waiterId },
      },
      select: {
        id: true,
        tableNumber: true,
        endedAt: true,
        members: true,
        Order: {
          where: { status: { not: 'CANCELLED' } },
          select: {
            id: true,
            OrderItem: {
              where: { status: { not: 'CANCELLED' } },
              select: {
                id: true,
                quantity: true,
                notes: true,
                isExpress: true,
                guestNickname: true,
                MenuItem: { select: { name: true } },
              },
              orderBy: { id: 'asc' },
            },
            Payment: {
              where: { status: 'COMPLETED' },
              select: {
                amount: true,
                guestNickname: true,
                paymentMethod: true,
                splitType: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { endedAt: 'desc' },
    });
  }

  async findWaiters() {
    return this.prisma.db.user.findMany({
      where: { role: 'WAITER', isDeleted: false },
      select: { id: true, name: true },
    });
  }

  async findAssignedWaiterIds(tableNumbers: string[]) {
    if (tableNumbers.length === 0) return new Map<string, number[]>();
    const rows = await this.prisma.db.$queryRaw<
      { tableNumber: string; assignedWaiterIds: number[] }[]
    >`
      SELECT "tableNumber", "assignedWaiterIds"
      FROM "TableSession"
      WHERE "tableNumber" = ANY(${tableNumbers}::text[]) AND status = 'ACTIVE'
    `;
    return new Map(rows.map((r) => [r.tableNumber, r.assignedWaiterIds]));
  }

  async findReadyItemsOnTable(orderIds: number[]) {
    return this.prisma.db.orderItem.findMany({
      where: { orderId: { in: orderIds }, status: 'READY' },
      select: { id: true, orderId: true },
    });
  }

  async markItemServed(itemId: number) {
    return this.prisma.db.orderItem.update({
      where: { id: itemId, status: 'READY' },
      data: { status: 'SERVED', servedAt: new Date() },
      select: { orderId: true },
    });
  }

  async markItemsServed(itemIds: number[], now: Date) {
    return this.prisma.db.orderItem.updateMany({
      where: { id: { in: itemIds } },
      data: { status: 'SERVED', servedAt: now },
    });
  }

  async findActiveSessionForClear(tableNumber: string) {
    return this.prisma.db.tableSession.findFirst({
      where: { tableNumber, status: 'ACTIVE' },
      select: {
        id: true,
        // Fetch ALL non-cancelled, non-served orders — if any exist the table cannot be cleared
        Order: {
          where: {
            status: { not: 'CANCELLED' as const },
          },
          select: {
            id: true,
            OrderItem: {
              where: { status: { notIn: ['CANCELLED', 'SERVED'] as const } },
              select: { id: true },
              take: 1,
            },
          },
          take: 1,
        },
      },
    });
  }

  async deleteSessionCascade(sessionId: string) {
    return this.prisma.db.$transaction(async (tx) => {
      const orders = await tx.order.findMany({
        where: { sessionId },
        select: { id: true },
      });
      const orderIds = orders.map((o) => o.id);

      if (orderIds.length > 0) {
        await tx.orderItem.deleteMany({ where: { orderId: { in: orderIds } } });
        await tx.payment.deleteMany({ where: { orderId: { in: orderIds } } });
        await tx.order.deleteMany({ where: { id: { in: orderIds } } });
      }

      await tx.tableSession.delete({ where: { id: sessionId } });
    });
  }
}
