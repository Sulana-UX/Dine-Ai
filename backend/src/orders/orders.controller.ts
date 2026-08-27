import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ItemStatus } from '@prisma/client';
import { JwtGuard } from '../auth/guards/jwt.guard';
import { PerformanceService } from './services/performance.service';
import { OrdersService } from './orders.service';
import { TransitionItemDto } from './dto/kds-transition.dto';

@Controller('orders')
export class OrdersController {
  constructor(
    private readonly performance: PerformanceService,
    private readonly ordersService: OrdersService,
  ) {}

  /** GET /api/v1/orders/kds/throughput?chefId=N */
  @UseGuards(JwtGuard)
  @Get('kds/throughput')
  getHourlyThroughput(@Query('chefId', ParseIntPipe) chefId: number) {
    return this.performance.getHourlyThroughput(chefId);
  }

  /** GET /api/v1/orders/kds/stats?chefId=N */
  @UseGuards(JwtGuard)
  @Get('kds/stats')
  getDailyStats(@Query('chefId', ParseIntPipe) chefId: number) {
    return this.performance.getDailyStats(chefId);
  }

  /** GET /api/v1/orders/dashboard/summary */
  @UseGuards(JwtGuard)
  @Get('dashboard/summary')
  getDashboardSummary() {
    return this.performance.getDashboardSummary();
  }

  /** PATCH /api/v1/orders/items/:id/transition */
  @UseGuards(JwtGuard)
  @Patch('items/:id/transition')
  transitionItem(
    @Param('id', ParseIntPipe) itemId: number,
    @Body() dto: { toStatus: ItemStatus },
  ) {
    return this.ordersService.transitionItemStatus(itemId, dto.toStatus);
  }
}
