import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PaymentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findOrderWithSession(orderId: number) {
    return this.prisma.db.order.findUniqueOrThrow({
      where: { id: orderId },
      select: {
        id: true,
        sessionId: true,
        TableSession: { select: { tableNumber: true } },
      },
    });
  }

  async createPayment(data: {
    orderId: number;
    guestToken: string;
    guestNickname: string;
    amount: number;
    splitType: string;
    paymentMethod: string;
    status: string;
  }) {
    return this.prisma.db.payment.create({
      data: {
        orderId: data.orderId,
        guestToken: data.guestToken,
        guestNickname: data.guestNickname,
        amount: data.amount,
        splitType: data.splitType as never,
        paymentMethod: data.paymentMethod as never,
        status: data.status as never,
      },
    });
  }

  async findPaymentById(paymentId: number) {
    return this.prisma.db.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: {
        orderId: true,
        splitType: true,
        guestToken: true,
        guestNickname: true,
        amount: true,
      },
    });
  }

  async recordCounterAmounts(
    paymentId: number,
    amountTendered: number,
    changeGiven: number,
  ) {
    return this.prisma.db.payment.update({
      where: { id: paymentId },
      data: { amountTendered, changeGiven },
    });
  }

  async findPaymentWithStatus(paymentId: number) {
    return this.prisma.db.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: {
        orderId: true,
        splitType: true,
        guestToken: true,
        guestNickname: true,
        status: true,
      },
    });
  }

  async countUnpaidItems(orderId: number) {
    return this.prisma.db.orderItem.count({
      where: { orderId, isPaid: false },
    });
  }

  async updatePaymentStatus(
    paymentId: number,
    status: string,
    payhereRef?: string,
  ) {
    return this.prisma.db.payment.update({
      where: { id: paymentId },
      data: { status: status as never, ...(payhereRef ? { payhereRef } : {}) },
    });
  }

  async updatePaymentFailed(paymentId: number) {
    return this.prisma.db.payment.update({
      where: { id: paymentId },
      data: { status: 'FAILED' as never },
      select: { orderId: true },
    });
  }

  async settlePartialPayments(orderId: number, excludeId: number) {
    return this.prisma.db.payment.updateMany({
      where: { orderId, status: 'PARTIAL', id: { not: excludeId } },
      data: { status: 'COMPLETED' as never },
    });
  }

  async markAllItemsPaid(orderId: number) {
    return this.prisma.db.orderItem.updateMany({
      where: { orderId },
      data: { isPaid: true },
    });
  }

  async markItemsPaidByNickname(orderId: number, guestNickname: string) {
    return this.prisma.db.orderItem.updateMany({
      where: { orderId, guestNickname },
      data: { isPaid: true },
    });
  }

  async markItemsPaidByToken(orderId: number, guestToken: string) {
    return this.prisma.db.orderItem.updateMany({
      where: { orderId, guestToken },
      data: { isPaid: true },
    });
  }

  async completeSession(orderId: number) {
    const order = await this.prisma.db.order.findUnique({
      where: { id: orderId },
      select: { sessionId: true },
    });
    if (!order) return null;

    await this.prisma.db.order.update({
      where: { id: orderId },
      data: { status: 'COMPLETED' as never },
    });

    return this.prisma.db.tableSession.update({
      where: { id: order.sessionId },
      data: {
        status: 'COMPLETED',
        endedAt: new Date(),
        groupCart: [],
        confirmedCart: [],
      },
    });
  }

  async getPaymentsByOrder(orderId: number) {
    return this.prisma.db.payment.findMany({
      where: { orderId },
      select: {
        id: true,
        status: true,
        paymentMethod: true,
        amount: true,
        createdAt: true,
      },
    });
  }

  async findPaymentsByDate(date: Date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return this.prisma.db.payment.findMany({
      where: {
        status: 'COMPLETED',
        createdAt: { gte: start, lte: end },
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
              select: { tableNumber: true },
            },
            OrderItem: {
              where: { status: { not: 'CANCELLED' } },
              select: {
                quantity: true,
                isPaid: true,
                MenuItem: { select: { name: true, price: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findWeeklyRevenue(): Promise<{ date: string; revenue: number }[]> {
    const results: { date: string; revenue: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const start = new Date(d);
      start.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setHours(23, 59, 59, 999);

      const payments = await this.prisma.db.payment.findMany({
        where: { status: 'COMPLETED', createdAt: { gte: start, lte: end } },
        select: { amount: true },
      });
      const revenue = payments.reduce((sum, p) => sum + Number(p.amount), 0);
      results.push({
        date: d.toISOString().slice(0, 10),
        revenue: Math.round(revenue * 100) / 100,
      });
    }
    return results;
  }
}
