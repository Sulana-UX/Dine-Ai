import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MenuController } from './menu.controller';
import { MenuGateway } from './menu.gateway';
import { MenuService } from './menu.service';
import { MenuRepository } from './menu.repository';

@Module({
  imports: [AuthModule],
  controllers: [MenuController],
  providers: [MenuService, MenuRepository, MenuGateway],
  exports: [MenuService, MenuGateway],
})
export class MenuModule {}
