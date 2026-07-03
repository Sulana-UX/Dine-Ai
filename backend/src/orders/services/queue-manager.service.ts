import { Injectable, Logger } from '@nestjs/common';
import { QueueManagerRepository } from './queue-manager.repository';
import { ItemStatus } from '@prisma/client';

interface SortableItem {
  id: number;
  isExpress: boolean;
  acceptedAt: Date | null;
}

export interface KDSQueueItem {
  id: number;
  orderId: number;
  isExpress: boolean;
  acceptedAt: Date | null;
  status: ItemStatus;
  quantity: number;
  notes: string | null;
  eta: Date | null;
  menuItemName: string;
  tableNumber: string | null;
  guestNickname: string;
  kitchenSection: string | null;
  orderPlacedAt: Date;
}

function sortByPriority<T extends SortableItem>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.isExpress !== b.isExpress) return a.isExpress ? -1 : 1;
    const at = a.acceptedAt?.getTime() ?? Infinity;
    const bt = b.acceptedAt?.getTime() ?? Infinity;
    return at - bt;
  });
}

@Injectable()
export class QueueManagerService {
  private readonly logger = new Logger(QueueManagerService.name);

  constructor(private readonly queueRepo: QueueManagerRepository) {}

  async getChefQueue(chefId: number): Promise<KDSQueueItem[]> {
    const chef = await this.queueRepo.findChefSection(chefId);
    const items = await this.queueRepo.findActiveQueueForChef(chefId);

    const rich: KDSQueueItem[] = items.map((i) => ({
      id: i.id,
      orderId: i.orderId,
      isExpress: i.isExpress,
      acceptedAt: i.acceptedAt,
      status: i.status as ItemStatus,
      quantity: i.quantity,
      notes: i.notes,
      eta: i.eta,
      menuItemName: i.MenuItem?.name ?? 'Unknown',
      tableNumber: i.Order?.TableSession?.tableNumber ?? null,
      guestNickname: i.guestNickname,
      kitchenSection: chef?.kitchenSection ?? null,
      orderPlacedAt: i.Order?.createdAt ?? new Date(),
    }));

    return sortByPriority(rich);
  }

  async setExpressFlag(
    itemId: number,
    isExpress: boolean,
  ): Promise<{ chefId: number; queue: KDSQueueItem[] }> {
    const item = await this.queueRepo.updateExpressFlag(itemId, isExpress);

    if (!item.assignedChefId) {
      throw new Error(`OrderItem #${itemId} has no assigned chef`);
    }

    const queue = await this.getChefQueue(item.assignedChefId);
    this.logger.log(
      `Express ${isExpress ? 'SET' : 'CLEARED'} on item #${itemId} → chef #${item.assignedChefId} reordered`,
    );
    return { chefId: item.assignedChefId, queue };
  }
}
