import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { JwtGuard } from '../auth/guards/jwt.guard';
import { FeedbackService } from './feedback.service';

class SubmitFeedbackDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @IsString()
  @IsOptional()
  comment?: string;

  @IsInt()
  @IsOptional()
  orderId?: number;

  @IsString()
  @IsOptional()
  tableNumber?: string;

  @IsString()
  @IsOptional()
  nickname?: string;
}

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async submit(@Body() dto: SubmitFeedbackDto) {
    return this.feedbackService.submit(dto);
  }

  /** Manager dashboard: all customer feedback, with chef/order/customer attribution. */
  @Get()
  @UseGuards(JwtGuard)
  findAll() {
    return this.feedbackService.findAll();
  }
}
