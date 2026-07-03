import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ItemStatus } from '@prisma/client';

const ACTIVE_STATUSES: ItemStatus[] = [
  ItemStatus.PENDING,
  ItemStatus.QUEUED,
  ItemStatus.COOKING,
];

@Injectable()
export class QueueManagerRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findChefSection(chefId: number) {
    return this.prisma.db.user.findUnique({
      where: { id: chefId },
      select: { kitchenSection: true },
    });
  }

  async findActiveQueueForChef(chefId: number) {
    return this.prisma.db.orderItem.findMany({
      where: { assignedChefId: chefId, status: { in: ACTIVE_STATUSES } },
      select: {
        id: true,
        orderId: true,
        quantity: true,
        notes: true,
        isExpress: true,
        acceptedAt: true,
        status: true,
        eta: true,
        guestNickname: true,
        MenuItem: { select: { name: true } },
        Order: {
          select: {
            createdAt: true,
            TableSession: { select: { tableNumber: true } },
          },
        },
      },
    });
  }

  async updateExpressFlag(itemId: number, isExpress: boolean) {
    return this.prisma.db.orderItem.update({
      where: { id: itemId },
      data: { isExpress },
      select: { assignedChefId: true },
    });
  }
}
