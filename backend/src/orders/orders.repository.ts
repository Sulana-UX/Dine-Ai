import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ItemStatus } from '@prisma/client';

@Injectable()
export class OrdersRepository {
  constructor(private readonly prisma: PrismaService) {}

  // ── Session management ──────────────────────────────────────────────────────

  async findActiveSession(tableNumber: string) {
    return this.prisma.db.tableSession.findFirst({
      where: { tableNumber, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createSession(tableNumber: string, guestNickname: string) {
    return this.prisma.db.tableSession.create({
      data: { tableNumber, members: [guestNickname], status: 'ACTIVE' },
    });
  }

  async addSessionMember(sessionId: string, guestNickname: string) {
    return this.prisma.db.tableSession.update({
      where: { id: sessionId },
      data: { members: { push: guestNickname } },
    });
  }

  // ── Menu items ──────────────────────────────────────────────────────────────

  async findMenuItemsByIds(ids: number[]) {
    return this.prisma.db.menuItem.findMany({
      where: { id: { in: ids } },
      select: { id: true, estimatedPrepTime: true, category: true },
    });
  }

  // ── Orders ──────────────────────────────────────────────────────────────────

  async findOrderIdsBySession(sessionId: string) {
    return this.prisma.db.order.findMany({
      where: { sessionId, status: { not: 'CANCELLED' } },
      select: { id: true },
    });
  }

  async createOrder(
    sessionId: string,
    total: number,
    items: {
      menuItemId: number;
      quantity: number;
      unitPrice: number;
      notes?: string;
      isExpress: boolean;
      guestToken: string;
      guestNickname: string;
      assignedChefId: number | null;
      eta: Date | null;
    }[],
  ) {
    return this.prisma.db.order.create({
      data: {
        sessionId,
        status: 'CONFIRMED',
        orderType: 'DINE_IN',
        totalAmount: total,
        OrderItem: {
          create: items.map((line) => ({
            menuItemId: line.menuItemId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            notes: line.notes ?? undefined,
            isExpress: line.isExpress,
            guestToken: line.guestToken,
            guestNickname: line.guestNickname,
            status: ItemStatus.PENDING,
            assignedChefId: line.assignedChefId,
            eta: line.eta,
          })),
        },
      },
      select: {
        id: true,
        OrderItem: {
          select: {
            id: true,
            menuItemId: true,
            status: true,
            guestNickname: true,
            quantity: true,
            isExpress: true,
          },
        },
      },
    });
  }

  async findOrderById(orderId: number) {
    return this.prisma.db.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { sessionId: true },
    });
  }

  async cancelOrder(orderId: number) {
    return this.prisma.db.order.update({
      where: { id: orderId },
      data: { status: 'CANCELLED' },
    });
  }

  async findOrderForReadyNotify(orderId: number) {
    return this.prisma.db.order.findUnique({
      where: { id: orderId },
      select: { TableSession: { select: { tableNumber: true } } },
    });
  }

  // ── Order items ─────────────────────────────────────────────────────────────

  async findPendingItemsForMerge(
    orderIds: number[],
    menuItemIds: number[],
    guestNickname: string,
  ) {
    return this.prisma.db.orderItem.findMany({
      where: {
        orderId: { in: orderIds },
        menuItemId: { in: menuItemIds },
        guestNickname,
        status: ItemStatus.PENDING,
      },
      select: {
        id: true,
        menuItemId: true,
        quantity: true,
        isExpress: true,
        assignedChefId: true,
        orderId: true,
      },
    });
  }

  async findPendingItemsOnOrder(orderId: number, menuItemIds: number[]) {
    return this.prisma.db.orderItem.findMany({
      where: {
        orderId,
        menuItemId: { in: menuItemIds },
        status: 'PENDING',
      },
      select: {
        id: true,
        menuItemId: true,
        quantity: true,
        guestNickname: true,
        notes: true,
        isExpress: true,
      },
    });
  }

  async mergeOrderItem(id: number, quantity: number) {
    return this.prisma.db.orderItem.update({
      where: { id },
      data: { quantity: { increment: quantity } },
      select: {
        id: true,
        menuItemId: true,
        status: true,
        guestNickname: true,
        quantity: true,
        assignedChefId: true,
        isExpress: true,
        orderId: true,
      },
    });
  }

  async createOrderItems(
    orderId: number,
    items: {
      menuItemId: number;
      quantity: number;
      unitPrice: number;
      notes?: string;
      isExpress: boolean;
      guestToken: string;
      guestNickname: string;
      assignedChefId: number | null;
      eta: Date | null;
    }[],
  ) {
    return this.prisma.db.$transaction(
      items.map((line) =>
        this.prisma.db.orderItem.create({
          data: {
            orderId,
            menuItemId: line.menuItemId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            notes: line.notes ?? undefined,
            isExpress: line.isExpress,
            guestToken: line.guestToken,
            guestNickname: line.guestNickname,
            status: ItemStatus.PENDING,
            assignedChefId: line.assignedChefId,
            eta: line.eta,
          },
          select: {
            id: true,
            menuItemId: true,
            status: true,
            guestNickname: true,
            quantity: true,
            isExpress: true,
          },
        }),
      ),
    );
  }

  async findOrderItems(orderId: number) {
    return this.prisma.db.orderItem.findMany({
      where: { orderId },
      select: { status: true },
    });
  }

  async findOrderItemStatuses(orderId: number) {
    return this.prisma.db.orderItem.findMany({
      where: { orderId },
      select: {
        id: true,
        menuItemId: true,
        status: true,
        guestNickname: true,
        quantity: true,
        isExpress: true,
        isPaid: true,
      },
    });
  }

  async findOrderItemById(itemId: number) {
    return this.prisma.db.orderItem.findUnique({
      where: { id: itemId },
      select: {
        id: true,
        orderId: true,
        guestNickname: true,
        assignedChefId: true,
        status: true,
        quantity: true,
      },
    });
  }

  async findOrderItemForTransition(itemId: number) {
    return this.prisma.db.orderItem.findUniqueOrThrow({
      where: { id: itemId },
      select: {
        id: true,
        orderId: true,
        assignedChefId: true,
        status: true,
        eta: true,
      },
    });
  }

  async deleteOrderItem(itemId: number) {
    return this.prisma.db.orderItem.delete({ where: { id: itemId } });
  }

  async decrementOrderItemQty(itemId: number, quantity: number) {
    return this.prisma.db.orderItem.update({
      where: { id: itemId },
      data: { quantity: { decrement: quantity } },
    });
  }

  async countOrderItems(orderId: number) {
    return this.prisma.db.orderItem.count({ where: { orderId } });
  }

  async transitionItem(
    itemId: number,
    status: ItemStatus,
    timestampField: string | null,
    now: Date,
    isReady: boolean,
  ) {
    return this.prisma.db.orderItem.update({
      where: { id: itemId },
      data: {
        status,
        ...(timestampField ? { [timestampField]: now } : {}),
        ...(status === ItemStatus.COOKING ? { acceptedAt: now, cookingAt: now } : {}),
        ...(isReady ? { readyAt: now, completedAt: now } : {}),
      },
    });
  }

  // ── Orphaned item rerouting ─────────────────────────────────────────────────

  async findUserKitchenSection(chefId: number) {
    return this.prisma.db.user.findUnique({
      where: { id: chefId },
      select: { kitchenSection: true },
    });
  }

  async findOrphanedItems(categories: string[]) {
    return this.prisma.db.orderItem.findMany({
      where: {
        assignedChefId: null,
        status: ItemStatus.PENDING,
        MenuItem: { category: { in: categories } },
      },
      select: { id: true, orderId: true },
    });
  }

  async assignChefToItems(itemIds: number[], chefId: number) {
    return this.prisma.db.orderItem.updateMany({
      where: { id: { in: itemIds } },
      data: { assignedChefId: chefId },
    });
  }

  // ── Session orders for upgrade check ───────────────────────────────────────

  async findSessionOrderItems(sessionId: string) {
    return this.prisma.db.order.findMany({
      where: { sessionId, status: 'CONFIRMED' },
      select: { OrderItem: { select: { quantity: true } } },
    });
  }
}
