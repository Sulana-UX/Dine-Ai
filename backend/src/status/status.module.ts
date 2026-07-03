import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { StatusGateway } from './status.gateway';

@Module({
  imports: [PrismaModule, AuthModule],
  providers: [StatusGateway],
  exports: [StatusGateway],
})
export class StatusModule {}
