import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MenuModule } from '../menu/menu.module';
import { StoreSettingsController } from './store-settings.controller';
import { StoreSettingsService } from './store-settings.service';
import { StoreSettingsRepository } from './store-settings.repository';

@Module({
  imports: [AuthModule, MenuModule],
  controllers: [StoreSettingsController],
  providers: [StoreSettingsService, StoreSettingsRepository],
  exports: [StoreSettingsService],
})
export class StoreSettingsModule {}
