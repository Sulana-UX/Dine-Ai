import { Injectable } from '@nestjs/common';
import { FeedbackRepository } from './feedback.repository';

interface SubmitFeedbackDto {
  rating: number;
  comment?: string;
  orderId?: number;
  tableNumber?: string;
  nickname?: string;
}

@Injectable()
export class FeedbackService {
  constructor(private readonly feedbackRepo: FeedbackRepository) {}

  async submit(dto: SubmitFeedbackDto) {
    await this.feedbackRepo.createFeedbackLog(dto);
    return { ok: true };
  }
}
