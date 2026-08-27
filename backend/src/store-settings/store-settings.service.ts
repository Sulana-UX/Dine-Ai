import { Injectable } from '@nestjs/common';
import { StoreSettingsRepository } from './store-settings.repository';
import { UpdateStoreSettingsDto } from './dto/update-settings.dto';
import { MenuGateway } from '../menu/menu.gateway';

@Injectable()
export class StoreSettingsService {
  constructor(
    private readonly settingsRepo: StoreSettingsRepository,
    private readonly menuGateway: MenuGateway,
  ) {}

  async getSettings() {
    return this.settingsRepo.getSettings();
  }

  async updateSettings(dto: UpdateStoreSettingsDto) {
    const updated = await this.settingsRepo.updateSettings(dto);
    if (dto.themeColor && updated.themeColor) {
      this.menuGateway.emitTheme(updated.themeColor);
    }
    return updated;
  }
}
