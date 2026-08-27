import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { JwtGuard } from '../auth/guards/jwt.guard';
import { FeedbackService } from './feedback.service';

export class ItemRatingDto {
  @IsInt()
  menuItemId: number;

  @IsString()
  @IsOptional()
  name?: string;

  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;
}

class SubmitFeedbackDto {
  @IsInt()
  @Min(1)
  @Max(5)
  @IsOptional()
  rating?: number;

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

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ItemRatingDto)
  itemRatings?: ItemRatingDto[];
}

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async submit(@Body() dto: SubmitFeedbackDto) {
    return this.feedbackService.submit(dto);
  }

  /** Public endpoint to fetch average dish ratings for customer menu */
  @Get('item-ratings')
  async getItemRatings() {
    return this.feedbackService.getItemRatingsSummary();
  }

  /** Manager dashboard: all customer feedback, with chef/order/customer attribution. */
  @Get()
  @UseGuards(JwtGuard)
  findAll() {
    return this.feedbackService.findAll();
  }
}
