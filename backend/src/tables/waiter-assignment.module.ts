import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { StatusModule } from '../status/status.module';
import { WaiterAssignmentService } from './waiter-assignment.service';
import { WaiterAssignmentRepository } from './waiter-assignment.repository';

// Split out from TablesModule so WaiterModule can depend on this without a
// TablesModule <-> WaiterModule import cycle (TablesModule needs
// WaiterGateway; WaiterGateway needs WaiterAssignmentService).
@Module({
  imports: [PrismaModule, StatusModule],
  providers: [WaiterAssignmentService, WaiterAssignmentRepository],
  exports: [WaiterAssignmentService],
})
export class WaiterAssignmentModule {}
