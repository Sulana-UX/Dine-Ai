import { Injectable } from '@nestjs/common';
import { EtaCalculatorRepository } from './eta-calculator.repository';

@Injectable()
export class EtaCalculatorService {
  constructor(private readonly etaRepo: EtaCalculatorRepository) {}

  async getChefQueueTime(chefId: number): Promise<number> {
    const items = await this.etaRepo.findActiveItemsForChef(chefId);
    return items.reduce(
      (sum, item) =>
        sum + item.quantity * (item.MenuItem?.estimatedPrepTime ?? 10),
      0,
    );
  }

  calculateEtaDate(currentQueueMin: number, newItemPrepMin: number): Date {
    return new Date(Date.now() + (currentQueueMin + newItemPrepMin) * 60_000);
  }

  async syncChefQueueTime(chefId: number): Promise<number> {
    const total = await this.getChefQueueTime(chefId);
    await this.etaRepo.updateChefQueueTime(chefId, total);
    return total;
  }
}
