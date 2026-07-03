import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { StoreSettingsService } from './store-settings.service';
import { UpdateStoreSettingsDto } from './dto/update-settings.dto';
import { JwtGuard } from '../auth/guards/jwt.guard';

@Controller('store-settings')
export class StoreSettingsController {
  constructor(private readonly service: StoreSettingsService) {}

  /** GET /api/v1/store-settings — public so the customer cart can read fees */
  @Get()
  getSettings() {
    return this.service.getSettings();
  }

  /** PUT /api/v1/store-settings — manager only */
  @UseGuards(JwtGuard)
  @Put()
  updateSettings(@Body() dto: UpdateStoreSettingsDto) {
    return this.service.updateSettings(dto);
  }
}
