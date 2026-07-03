import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateStoreSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class StoreSettingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings() {
    return this.prisma.db.storeSettings.upsert({
      where: { id: 1 },
      create: { id: 1 },
      update: {},
    });
  }

  async updateSettings(dto: UpdateStoreSettingsDto) {
    return this.prisma.db.storeSettings.upsert({
      where: { id: 1 },
      create: { id: 1, ...dto },
      update: { ...dto },
    });
  }
}
