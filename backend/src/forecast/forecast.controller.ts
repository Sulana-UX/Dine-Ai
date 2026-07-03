import {
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Logger,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtGuard } from '../auth/guards/jwt.guard';
import {
  DayPrediction,
  ForecastService,
  ItemForecastResult,
} from './forecast.service';

@UseGuards(JwtGuard)
@Controller('forecast')
export class ForecastController {
  private readonly logger = new Logger(ForecastController.name);

  constructor(private readonly forecastService: ForecastService) {}

  @Get()
  async getCachedForecast(): Promise<DayPrediction[]> {
    try {
      return await this.forecastService.getCachedForecast();
    } catch (err) {
      this.logger.error('Forecast GET failed', err);
      throw new HttpException(
        {
          message: 'Forecast unavailable — ensure the AI service is running',
          detail: String(err),
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  @Post('refresh')
  async refresh(): Promise<DayPrediction[]> {
    try {
      return await this.forecastService.refreshForecast();
    } catch (err) {
      this.logger.error('Forecast refresh failed', err);
      throw new HttpException(
        {
          message: 'Forecast refresh failed',
          detail: String(err),
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  @Get('items')
  async getItemForecast(): Promise<ItemForecastResult> {
    try {
      return await this.forecastService.getCachedItemForecast();
    } catch (err) {
      this.logger.error('Item forecast GET failed', err);
      throw new HttpException(
        {
          message:
            'Item forecast unavailable — ensure the AI service is running',
          detail: String(err),
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  @Post('items/refresh')
  async refreshItemForecast(): Promise<ItemForecastResult> {
    try {
      return await this.forecastService.refreshItemForecast();
    } catch (err) {
      this.logger.error('Item forecast refresh failed', err);
      throw new HttpException(
        {
          message: 'Item forecast refresh failed',
          detail: String(err),
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }
}
