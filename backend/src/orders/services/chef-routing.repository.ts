import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { KitchenSection, ItemStatus } from '@prisma/client';

const ACTIVE_STATUSES = [
  ItemStatus.PENDING,
  ItemStatus.QUEUED,
  ItemStatus.COOKING,
];

@Injectable()
export class ChefRoutingRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMenuItemCategory(menuItemId: number) {
    return this.prisma.db.menuItem.findUnique({
      where: { id: menuItemId },
      select: { category: true },
    });
  }

  async findOnlineChefsBySection(section: KitchenSection) {
    return this.prisma.db.user.findMany({
      where: {
        role: 'CHEF',
        kitchenSection: section,
        isOnline: true,
        isSuspended: false,
        isDeleted: false,
      },
      select: { id: true, name: true },
    });
  }

  async findOnlineChefsByIds(ids: number[]) {
    return this.prisma.db.user.findMany({
      where: {
        id: { in: ids },
        isOnline: true,
        isSuspended: false,
        isDeleted: false,
      },
      select: { id: true, name: true },
    });
  }

  async findActiveItemsForChefs(chefIds: number[]) {
    return this.prisma.db.orderItem.findMany({
      where: {
        assignedChefId: { in: chefIds },
        status: { in: ACTIVE_STATUSES },
      },
      select: {
        assignedChefId: true,
        quantity: true,
        MenuItem: { select: { estimatedPrepTime: true } },
      },
    });
  }

  async findPendingItemsForBatch(menuItemId: number) {
    return this.prisma.db.orderItem.findMany({
      where: {
        menuItemId,
        status: ItemStatus.PENDING,
        isExpress: false,
        assignedChefId: { not: null },
      },
      select: { assignedChefId: true },
      distinct: ['assignedChefId'],
    });
  }

  async findOnlineChefLoadSnapshot() {
    return this.prisma.db.user.findMany({
      where: {
        role: 'CHEF',
        isOnline: true,
        isSuspended: false,
        isDeleted: false,
      },
      select: {
        id: true,
        name: true,
        kitchenSection: true,
        currentQueueTime: true,
      },
      orderBy: { currentQueueTime: 'asc' },
    });
  }
}
