import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { MenuModule } from './menu/menu.module';
import { TablesModule } from './tables/tables.module';
import { MailModule } from './mail/mail.module';
import { AuditLogModule } from './audit-log/audit-log.module';
import { StaffModule } from './staff/staff.module';
import { StatusModule } from './status/status.module';
import { ProfileModule } from './profile/profile.module';
import { OrdersModule } from './orders/orders.module';
import { GroupOrderModule } from './group-order/group-order.module';
import { WaiterModule } from './waiter/waiter.module';
import { StoreSettingsModule } from './store-settings/store-settings.module';
import { PaymentsModule } from './payments/payments.module';
import { FeedbackModule } from './feedback/feedback.module';
import { ForecastModule } from './forecast/forecast.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    MailModule,
    AuditLogModule,
    MenuModule,
    TablesModule,
    StaffModule,
    StatusModule,
    ProfileModule,
    OrdersModule,
    GroupOrderModule,
    WaiterModule,
    StoreSettingsModule,
    PaymentsModule,
    FeedbackModule,
    ForecastModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
