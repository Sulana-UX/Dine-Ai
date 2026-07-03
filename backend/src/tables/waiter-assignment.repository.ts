import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WaiterAssignmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getSessionWaiterIds(sessionId: string) {
    const rows = await this.prisma.db.$queryRaw<
      { assignedWaiterIds: number[] }[]
    >`
      SELECT "assignedWaiterIds" FROM "TableSession" WHERE id = ${sessionId}
    `;
    return rows;
  }

  async getActiveSessionWaiterIds() {
    return this.prisma.db.$queryRaw<{ assignedWaiterIds: number[] }[]>`
      SELECT "assignedWaiterIds" FROM "TableSession"
      WHERE status = 'ACTIVE' AND array_length("assignedWaiterIds", 1) > 0
    `;
  }

  async assignWaiterToSession(sessionId: string, waiterId: number) {
    return this.prisma.db.$executeRaw`
      UPDATE "TableSession"
      SET "assignedWaiterIds" = ${[waiterId]}::integer[]
      WHERE id = ${sessionId}
    `;
  }

  async upgradeSessionWaiters(sessionId: string, waiterIds: number[]) {
    return this.prisma.db.$executeRaw`
      UPDATE "TableSession"
      SET "assignedWaiterIds" = ${waiterIds}::integer[]
      WHERE id = ${sessionId}
    `;
  }

  async getUnassignedActiveSessionIds() {
    const rows = await this.prisma.db.$queryRaw<{ id: string }[]>`
      SELECT id FROM "TableSession"
      WHERE status = 'ACTIVE' AND array_length("assignedWaiterIds", 1) IS NULL
    `;
    return rows.map((r) => r.id);
  }

  async findOnlineWaiters() {
    return this.prisma.db.user.findMany({
      where: {
        role: 'WAITER',
        isOnline: true,
        isSuspended: false,
        isDeleted: false,
      },
      select: { id: true },
      orderBy: { id: 'asc' },
    });
  }

  async findAllWaiters() {
    return this.prisma.db.user.findMany({
      where: { role: 'WAITER', isSuspended: false, isDeleted: false },
      select: { id: true },
      orderBy: { id: 'asc' },
    });
  }

  async findSessionOrderItems(sessionId: string) {
    return this.prisma.db.order.findMany({
      where: { sessionId, status: 'CONFIRMED' },
      select: { OrderItem: { select: { quantity: true } } },
    });
  }
}
