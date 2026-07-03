import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { WaiterAssignmentModule } from '../tables/waiter-assignment.module';
import { WaiterGateway } from './waiter.gateway';

@Module({
  imports: [PrismaModule, AuthModule, WaiterAssignmentModule],
  providers: [WaiterGateway],
  exports: [WaiterGateway],
})
export class WaiterModule {}
