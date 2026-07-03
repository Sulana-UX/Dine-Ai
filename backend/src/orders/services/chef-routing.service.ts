import { Injectable, Logger } from '@nestjs/common';
import { ChefRoutingRepository } from './chef-routing.repository';
import { KitchenSection } from '@prisma/client';

const CATEGORY_SECTION: Record<string, KitchenSection> = {
  MAIN_COURSE: KitchenSection.HOT,
  FAST_FOOD: KitchenSection.HOT,
  APPETIZERS: KitchenSection.PASTRY,
  DESSERTS: KitchenSection.COLD,
  DRINKS: KitchenSection.COLD,
};

export interface RoutingDecision {
  chefId: number;
  eta: Date;
  queueTime: number;
}

@Injectable()
export class ChefRoutingService {
  private readonly logger = new Logger(ChefRoutingService.name);

  constructor(private readonly routingRepo: ChefRoutingRepository) {}

  sectionForCategory(category: string): KitchenSection {
    return CATEGORY_SECTION[category] ?? KitchenSection.HOT;
  }

  categoriesForSection(section: string): string[] {
    return Object.entries(CATEGORY_SECTION)
      .filter(([, s]) => s === section)
      .map(([cat]) => cat);
  }

  async routeItem(
    menuItemId: number,
    newItemPrepTime: number,
    pendingQueueTimes: Map<number, number> = new Map(),
  ): Promise<RoutingDecision | null> {
    const menuItem = await this.routingRepo.findMenuItemCategory(menuItemId);
    if (!menuItem) return null;

    const section = this.sectionForCategory(menuItem.category);
    const chefs = await this.routingRepo.findOnlineChefsBySection(section);

    if (chefs.length === 0) {
      this.logger.warn(`No online ${section} chef for menuItem #${menuItemId}`);
      return null;
    }

    const activeItems = await this.routingRepo.findActiveItemsForChefs(
      chefs.map((c) => c.id),
    );

    const liveQueueTimes = new Map<number, number>();
    for (const item of activeItems) {
      if (item.assignedChefId === null) continue;
      const prev = liveQueueTimes.get(item.assignedChefId) ?? 0;
      liveQueueTimes.set(
        item.assignedChefId,
        prev + item.quantity * (item.MenuItem?.estimatedPrepTime ?? 10),
      );
    }

    const winner = chefs
      .map((c) => ({
        ...c,
        effectiveQueueTime:
          (liveQueueTimes.get(c.id) ?? 0) + (pendingQueueTimes.get(c.id) ?? 0),
      }))
      .sort((a, b) => a.effectiveQueueTime - b.effectiveQueueTime)[0];

    const queueTime = winner.effectiveQueueTime + newItemPrepTime;
    const eta = new Date(Date.now() + queueTime * 60_000);

    this.logger.log(
      `menuItem #${menuItemId} → Chef ${winner.name} (#${winner.id}) ` +
        `section=${section} live=${liveQueueTimes.get(winner.id) ?? 0}min ` +
        `pending=${pendingQueueTimes.get(winner.id) ?? 0}min ` +
        `total=${queueTime}min`,
    );

    return { chefId: winner.id, eta, queueTime };
  }

  async findBatchableChef(
    menuItemId: number,
    newItemPrepTime: number,
    pendingQueueTimes: Map<number, number> = new Map(),
  ): Promise<RoutingDecision | null> {
    const pendingRows =
      await this.routingRepo.findPendingItemsForBatch(menuItemId);
    if (pendingRows.length === 0) return null;

    const candidateIds = pendingRows.map((r) => r.assignedChefId as number);
    const eligibleChefs =
      await this.routingRepo.findOnlineChefsByIds(candidateIds);

    if (eligibleChefs.length === 0) return null;

    const activeItems = await this.routingRepo.findActiveItemsForChefs(
      eligibleChefs.map((c) => c.id),
    );

    const liveQueueTimes = new Map<number, number>();
    for (const item of activeItems) {
      if (item.assignedChefId === null) continue;
      const prev = liveQueueTimes.get(item.assignedChefId) ?? 0;
      liveQueueTimes.set(
        item.assignedChefId,
        prev + item.quantity * (item.MenuItem?.estimatedPrepTime ?? 10),
      );
    }

    const winner = eligibleChefs
      .map((c) => ({
        ...c,
        effectiveQueueTime:
          (liveQueueTimes.get(c.id) ?? 0) + (pendingQueueTimes.get(c.id) ?? 0),
      }))
      .sort((a, b) => a.effectiveQueueTime - b.effectiveQueueTime)[0];

    const queueTime = winner.effectiveQueueTime + newItemPrepTime;
    const eta = new Date(Date.now() + queueTime * 60_000);

    this.logger.log(
      `menuItem #${menuItemId} BATCHED → Chef ${winner.name} (#${winner.id}) ` +
        `live=${liveQueueTimes.get(winner.id) ?? 0}min ` +
        `pending=${pendingQueueTimes.get(winner.id) ?? 0}min total=${queueTime}min`,
    );

    return { chefId: winner.id, eta, queueTime };
  }

  async getKitchenLoadSnapshot(): Promise<
    { chefId: number; name: string; section: string; queueTime: number }[]
  > {
    const chefs = await this.routingRepo.findOnlineChefLoadSnapshot();
    return chefs.map((c) => ({
      chefId: c.id,
      name: c.name,
      section: c.kitchenSection ?? 'UNKNOWN',
      queueTime: c.currentQueueTime,
    }));
  }
}
