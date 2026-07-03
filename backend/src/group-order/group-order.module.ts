import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { TablesModule } from '../tables/tables.module';
import { WaiterModule } from '../waiter/waiter.module';
import { StatusModule } from '../status/status.module';
import { GroupOrderGateway } from './group-order.gateway';

@Module({
  imports: [PrismaModule, TablesModule, WaiterModule, StatusModule],
  providers: [GroupOrderGateway],
})
export class GroupOrderModule {}
