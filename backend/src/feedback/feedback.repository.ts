import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

interface FeedbackData {
  rating: number;
  comment?: string;
  orderId?: number;
  tableNumber?: string;
  nickname?: string;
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
          rating: data.rating,
          comment: data.comment ?? '',
          orderId: data.orderId,
          tableNumber: data.tableNumber,
          nickname: data.nickname,
        }),
      },
    });
  }
}
