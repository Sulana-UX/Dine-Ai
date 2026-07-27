import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { JwtGuard } from '../auth/guards/jwt.guard';
import { InitiatePaymentDto } from './dto/initiate-payment.dto';
import { ConfirmCounterPaymentDto } from './dto/confirm-counter-payment.dto';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  /** Customer initiates a payment (anonymous — no auth required). */
  @Post('initiate')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  initiate(@Body() dto: InitiatePaymentDto) {
    return this.payments.initiatePayment(dto);
  }

  /**
   * PayHere server-to-server webhook — must be public (no auth).
   * Always returns 200 so PayHere stops retrying; validity is checked inside the service.
   */
  @Post('notify')
  async notify(@Body() body: Record<string, string>) {
    await this.payments.handlePayhereNotify(
      body as unknown as Parameters<PaymentsService['handlePayhereNotify']>[0],
    );
    return 'OK';
  }

  /** Waiter confirms a counter payment with the cash amount tendered (staff-only). */
  @Post(':paymentId/confirm-counter')
  @UseGuards(JwtGuard)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async confirmCounter(
    @Param('paymentId', ParseIntPipe) paymentId: number,
    @Body() dto: ConfirmCounterPaymentDto,
  ) {
    const { changeGiven } = await this.payments.confirmCounterPayment(
      paymentId,
      dto.amountTendered,
    );
    return { ok: true, changeGiven };
  }

  /**
   * Called by the PayHere JS SDK's onCompleted callback — public, no auth.
   * Updates the DB when the server-side webhook can't reach localhost (dev/sandbox).
   * Idempotent: safe to call even if the webhook already processed the payment.
   */
  @Post(':paymentId/client-confirm')
  clientConfirm(@Param('paymentId', ParseIntPipe) paymentId: number) {
    return this.payments.clientConfirmPayment(paymentId);
  }

  /** Poll-based status check — fallback for when the socket notification is missed. */
  @Get('status/:orderId')
  getStatus(@Param('orderId', ParseIntPipe) orderId: number) {
    return this.payments.getPaymentStatus(orderId);
  }

  /** Manager: all completed payments for a given date (YYYY-MM-DD). */
  @Get('revenue')
  @UseGuards(JwtGuard)
  getRevenue(@Query('date') date: string) {
    return this.payments.getRevenueByDate(date);
  }

  /** Manager: daily revenue totals for the last 7 days. */
  @Get('weekly-revenue')
  @UseGuards(JwtGuard)
  getWeeklyRevenue() {
    return this.payments.getWeeklyRevenue();
  }
}
