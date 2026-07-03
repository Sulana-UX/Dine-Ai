import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { WaiterModule } from '../waiter/waiter.module';
import { OrderEventsModule } from '../orders/services/order-events.module';
import { StatusModule } from '../status/status.module';
import { WaiterAssignmentModule } from './waiter-assignment.module';
import { TablesController } from './tables.controller';
import { TablesService } from './tables.service';
import { TablesRepository } from './tables.repository';

@Module({
  imports: [
    AuthModule,
    WaiterModule,
    OrderEventsModule,
    StatusModule,
    WaiterAssignmentModule,
  ],
  controllers: [TablesController],
  providers: [TablesService, TablesRepository],
  exports: [WaiterAssignmentModule],
})
export class TablesModule {}
