import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface ItemRating {
  menuItemId: number;
  name?: string;
  rating: number;
}

export interface FeedbackData {
  rating?: number;
  comment?: string;
  orderId?: number;
  tableNumber?: string;
  nickname?: string;
  itemRatings?: ItemRating[];
}

@Injectable()
export class FeedbackRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createFeedbackLog(data: FeedbackData) {
    return this.prisma.db.activityLog.create({
      data: {
        userId: null,
        action: 'CUSTOMER_FEEDBACK',
        details: JSON.stringify({
          rating: data.rating ?? 0,
          comment: data.comment ?? '',
          orderId: data.orderId,
          tableNumber: data.tableNumber,
          nickname: data.nickname,
          itemRatings: data.itemRatings ?? [],
        }),
      },
    });
  }

  async findAllFeedback() {
    return this.prisma.db.activityLog.findMany({
      where: { action: 'CUSTOMER_FEEDBACK' },
      orderBy: { createdAt: 'desc' },
      select: { id: true, details: true, createdAt: true },
    });
  }

  /** Every OrderItem→chef pairing for the given orders, for attributing feedback to whoever cooked it. */
  async findChefsByOrderIds(orderIds: number[]) {
    if (orderIds.length === 0) return [];
    return this.prisma.db.orderItem.findMany({
      where: { orderId: { in: orderIds }, assignedChefId: { not: null } },
      select: {
        orderId: true,
        User: { select: { name: true } },
      },
    });
  }
}
