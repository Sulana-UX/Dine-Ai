import { Injectable } from '@nestjs/common';
import { StoreSettingsRepository } from './store-settings.repository';
import { UpdateStoreSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class StoreSettingsService {
  constructor(private readonly settingsRepo: StoreSettingsRepository) {}

  async getSettings() {
    return this.settingsRepo.getSettings();
  }

  async updateSettings(dto: UpdateStoreSettingsDto) {
    return this.settingsRepo.updateSettings(dto);
  }
}
