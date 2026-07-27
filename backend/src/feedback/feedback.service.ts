import { Injectable } from '@nestjs/common';
import { FeedbackRepository } from './feedback.repository';

interface SubmitFeedbackDto {
  rating: number;
  comment?: string;
  orderId?: number;
  tableNumber?: string;
  nickname?: string;
}

interface ParsedFeedbackDetails {
  rating?: number;
  comment?: string;
  orderId?: number;
  tableNumber?: string;
  nickname?: string;
}

export interface FeedbackEntry {
  id: number;
  rating: number;
  comment: string;
  orderId: number | null;
  tableNumber: string | null;
  customerName: string;
  chefNames: string[];
  createdAt: Date;
}

@Injectable()
export class FeedbackService {
  constructor(private readonly feedbackRepo: FeedbackRepository) {}

  async submit(dto: SubmitFeedbackDto) {
    await this.feedbackRepo.createFeedbackLog(dto);
    return { ok: true };
  }

  async findAll(): Promise<FeedbackEntry[]> {
    const logs = await this.feedbackRepo.findAllFeedback();

    const parsed = logs.map((log) => {
      let details: ParsedFeedbackDetails = {};
      try {
        details = JSON.parse(log.details ?? '{}') as ParsedFeedbackDetails;
      } catch {
        // malformed/legacy log entry — fall back to an empty payload rather than dropping the row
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
      createdAt: p.createdAt,
    }));
  }
}
