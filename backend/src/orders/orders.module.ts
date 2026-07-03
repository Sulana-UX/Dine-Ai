import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { StatusModule } from '../status/status.module';
import { TablesModule } from '../tables/tables.module';
import { WaiterModule } from '../waiter/waiter.module';
import { OrdersController } from './orders.controller';
import { OrdersGateway } from './orders.gateway';
import { OrdersService } from './orders.service';
import { OrdersRepository } from './orders.repository';
import { KdsGateway } from './kds.gateway';
import { OrderEventsModule } from './services/order-events.module';
import { EtaCalculatorService } from './services/eta-calculator.service';
import { EtaCalculatorRepository } from './services/eta-calculator.repository';
import { ChefRoutingService } from './services/chef-routing.service';
import { ChefRoutingRepository } from './services/chef-routing.repository';
import { QueueManagerService } from './services/queue-manager.service';
import { QueueManagerRepository } from './services/queue-manager.repository';
import { PerformanceService } from './services/performance.service';
import { PerformanceRepository } from './services/performance.repository';

@Module({
  imports: [
    AuthModule,
    StatusModule,
    TablesModule,
    WaiterModule,
    OrderEventsModule,
  ],
  controllers: [OrdersController],
  providers: [
    OrdersService,
    OrdersRepository,
    OrdersGateway,
    KdsGateway,
    EtaCalculatorService,
    EtaCalculatorRepository,
    ChefRoutingService,
    ChefRoutingRepository,
    QueueManagerService,
    QueueManagerRepository,
    PerformanceService,
    PerformanceRepository,
  ],
  exports: [OrdersService, OrderEventsModule],
})
export class OrdersModule {}
