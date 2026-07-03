import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ItemStatus } from '@prisma/client';

const ACTIVE_STATUSES: ItemStatus[] = [
  ItemStatus.PENDING,
  ItemStatus.QUEUED,
  ItemStatus.COOKING,
];

@Injectable()
export class EtaCalculatorRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findActiveItemsForChef(chefId: number) {
    return this.prisma.db.orderItem.findMany({
      where: {
        assignedChefId: chefId,
        status: { in: ACTIVE_STATUSES },
      },
      select: {
        quantity: true,
        MenuItem: { select: { estimatedPrepTime: true } },
      },
    });
  }

  async updateChefQueueTime(chefId: number, queueTime: number) {
    return this.prisma.db.user.update({
      where: { id: chefId },
      data: { currentQueueTime: queueTime },
    });
  }
}
