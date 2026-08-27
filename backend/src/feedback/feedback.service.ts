import { Injectable } from '@nestjs/common';
import { FeedbackRepository, type ItemRating } from './feedback.repository';

export interface SubmitFeedbackDto {
  rating?: number;
  comment?: string;
  orderId?: number;
  tableNumber?: string;
  nickname?: string;
  itemRatings?: ItemRating[];
}

interface ParsedFeedbackDetails {
  rating?: number;
  comment?: string;
  orderId?: number;
  tableNumber?: string;
  nickname?: string;
  itemRatings?: ItemRating[];
}

export interface FeedbackEntry {
  id: number;
  rating: number;
  comment: string;
  orderId: number | null;
  tableNumber: string | null;
  customerName: string;
  chefNames: string[];
  itemRatings: ItemRating[];
  createdAt: Date;
}

export interface DishRatingSummary {
  [menuItemId: number]: {
    average: number;
    count: number;
  };
}

@Injectable()
export class FeedbackService {
  constructor(private readonly feedbackRepo: FeedbackRepository) {}

  async submit(dto: SubmitFeedbackDto) {
    await this.feedbackRepo.createFeedbackLog(dto);
    return { ok: true };
  }

  async getItemRatingsSummary(): Promise<DishRatingSummary> {
    const logs = await this.feedbackRepo.findAllFeedback();
    const stats: Record<number, { total: number; count: number }> = {};

    for (const log of logs) {
      try {
        const details = JSON.parse(log.details ?? '{}') as ParsedFeedbackDetails;
        if (Array.isArray(details.itemRatings)) {
          for (const item of details.itemRatings) {
            if (item.menuItemId && item.rating > 0) {
              if (!stats[item.menuItemId]) {
                stats[item.menuItemId] = { total: 0, count: 0 };
              }
              stats[item.menuItemId].total += item.rating;
              stats[item.menuItemId].count += 1;
            }
          }
        }
      } catch {}
    }

    const summary: DishRatingSummary = {};
    for (const [idStr, data] of Object.entries(stats)) {
      const id = Number(idStr);
      summary[id] = {
        average: Number((data.total / data.count).toFixed(1)),
        count: data.count,
      };
    }
    return summary;
  }

  async findAll(): Promise<FeedbackEntry[]> {
    const logs = await this.feedbackRepo.findAllFeedback();

    const parsed = logs.map((log) => {
      let details: ParsedFeedbackDetails = {};
      try {
        details = JSON.parse(log.details ?? '{}') as ParsedFeedbackDetails;
      } catch {
        // malformed/legacy log entry
      }
      return { id: log.id, createdAt: log.createdAt, ...details };
    });

    const orderIds = [
      ...new Set(
        parsed
          .map((p) => p.orderId)
          .filter((id): id is number => typeof id === 'number'),
      ),
    ];

    const chefRows = await this.feedbackRepo.findChefsByOrderIds(orderIds);
    const chefsByOrder = new Map<number, Set<string>>();
    for (const row of chefRows) {
      if (!row.User) continue;
      const set = chefsByOrder.get(row.orderId) ?? new Set<string>();
      set.add(row.User.name);
      chefsByOrder.set(row.orderId, set);
    }

    return parsed.map((p) => ({
      id: p.id,
      rating: p.rating ?? 0,
      comment: p.comment ?? '',
      orderId: p.orderId ?? null,
      tableNumber: p.tableNumber ?? null,
      customerName: p.nickname ?? 'Guest',
      chefNames:
        p.orderId != null ? Array.from(chefsByOrder.get(p.orderId) ?? []) : [],
      itemRatings: p.itemRatings ?? [],
      createdAt: p.createdAt,
    }));
  }
}
