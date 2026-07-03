import {
  Controller,
  Get,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtGuard } from '../auth/guards/jwt.guard';
import { PerformanceService } from './services/performance.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly performance: PerformanceService) {}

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
}
