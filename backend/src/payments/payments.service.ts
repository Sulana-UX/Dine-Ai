import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { ConfigService } from '@nestjs/config';
import { PaymentsRepository } from './payments.repository';
import { InitiatePaymentDto } from './dto/initiate-payment.dto';
import { OrderEventsService } from '../orders/services/order-events.service';
import { WaiterGateway } from '../waiter/waiter.gateway';
import { ForecastService } from '../forecast/forecast.service';

interface PayhereNotifyBody {
  merchant_id: string;
  order_id: string;
  payment_id: string;
  payhere_amount: string;
  payhere_currency: string;
  status_code: string;
  md5sig: string;
  custom_1?: string;
  custom_2?: string;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly merchantId: string;
  private readonly merchantSecret: string;
  private readonly isSandbox: boolean;
  private readonly backendUrl: string;

  constructor(
    private readonly paymentsRepo: PaymentsRepository,
    private readonly config: ConfigService,
    private readonly orderEvents: OrderEventsService,
    private readonly waiterGateway: WaiterGateway,
    private readonly forecastService: ForecastService,
  ) {
    this.merchantId = this.config.getOrThrow('PAYHERE_MERCHANT_ID');
    this.merchantSecret = this.config.getOrThrow('PAYHERE_SECRET');
    this.isSandbox = this.config.get('PAYHERE_MODE') !== 'live';
    this.backendUrl =
      this.config.get('BACKEND_PUBLIC_URL') ||
      'https://dine-ai-backend-fhagaeh8fehkaxgt.austriaeast-01.azurewebsites.net';
  }

  async initiatePayment(dto: InitiatePaymentDto) {
    const order = await this.paymentsRepo.findOrderWithSession(dto.orderId);

    const payment = await this.paymentsRepo.createPayment({
      orderId: dto.orderId,
      guestToken: dto.guestToken,
      guestNickname: dto.guestNickname ?? '',
      amount: dto.amount,
      splitType: dto.splitType,
      paymentMethod: dto.paymentMethod,
      status: 'PENDING',
    });

    const tableNumber =
      order.TableSession?.tableNumber ?? dto.tableNumber ?? 'Unknown';

    if (dto.paymentMethod === 'COUNTER') {
      await this.waiterGateway.broadcastBillRequest(
        tableNumber,
        dto.orderId,
        payment.id,
        dto.amount,
      );
      return { paymentId: payment.id, method: 'COUNTER' };
    }

    const payhereOrderId = `DINEAI-${payment.id}`;
    const amountStr = Number(dto.amount).toFixed(2);
    const currency = dto.currency || 'LKR';
    const hash = this.generateHash(payhereOrderId, amountStr, currency);

    return {
      paymentId: payment.id,
      method: dto.paymentMethod,
      sandbox: this.isSandbox,
      merchant_id: this.merchantId,
      order_id: payhereOrderId,
      amount: amountStr,
      currency,
      hash,
      notify_url: `${this.backendUrl}/api/v1/payments/notify`,
      items: `Table ${tableNumber} · Order #${dto.orderId}`,
      custom_1: dto.guestToken,
      custom_2: String(payment.id),
    };
  }

  async handlePayhereNotify(body: PayhereNotifyBody): Promise<void> {
    const expected = this.generateWebhookHash(
      body.merchant_id,
      body.order_id,
      body.payhere_amount,
      body.payhere_currency,
      body.status_code,
    );

    if (expected !== body.md5sig) {
      this.logger.warn(
        `PayHere notify: invalid signature for order ${body.order_id}`,
      );
      return;
    }

    const paymentId = parseInt(body.order_id.replace('DINEAI-', ''), 10);
    if (isNaN(paymentId)) {
      this.logger.warn(
        `PayHere notify: unrecognised order_id ${body.order_id}`,
      );
      return;
    }

    const statusCode = parseInt(body.status_code, 10);

    if (statusCode === 2) {
      const payment = await this.paymentsRepo.findPaymentById(paymentId);

      await this.markOrderItemsPaid(
        payment.orderId,
        payment.splitType,
        payment.guestToken,
        String(payment.guestNickname),
      );

      const unpaidCount = await this.paymentsRepo.countUnpaidItems(
        payment.orderId,
      );

      const newStatus = unpaidCount === 0 ? 'COMPLETED' : 'PARTIAL';
      await this.paymentsRepo.updatePaymentStatus(
        paymentId,
        newStatus,
        body.payment_id,
      );

      // Emitted before session:ended below — clients key off payment:confirmed
      // to show the receipt/download screen, and must see orderStatus flip to
      // "paid" before session:ended arrives, or they get bounced straight to
      // the plain "session ended" screen with no way to download their bill.
      this.orderEvents.emitPaymentConfirmed(
        payment.orderId,
        paymentId,
        String(payment.guestNickname),
        payment.splitType,
      );

      if (unpaidCount === 0) {
        await this.paymentsRepo.settlePartialPayments(
          payment.orderId,
          paymentId,
        );
        await this.paymentsRepo.completeSession(payment.orderId);
        this.orderEvents.emitSessionEnded(payment.orderId);
        this.forecastService.triggerItemRetrainAsync();
      }

      this.waiterGateway.notifyAll();
      this.logger.log(
        `Payment #${paymentId} ${newStatus} for order #${payment.orderId}`,
      );
    } else if (statusCode < 0) {
      const payment = await this.paymentsRepo.updatePaymentFailed(paymentId);
      this.orderEvents.emitPaymentFailed(payment.orderId, paymentId);
      this.logger.warn(
        `Payment #${paymentId} failed (status ${statusCode}) for order #${payment.orderId}`,
      );
    }
  }

  async confirmCounterPayment(
    paymentId: number,
    amountTendered: number,
  ): Promise<{ changeGiven: number }> {
    const payment = await this.paymentsRepo.findPaymentById(paymentId);

    const amountDue = Number(payment.amount);
    if (amountTendered < amountDue) {
      throw new BadRequestException(
        `Amount tendered (${amountTendered}) is less than the amount due (${amountDue}).`,
      );
    }
    const changeGiven = Math.round((amountTendered - amountDue) * 100) / 100;
    await this.paymentsRepo.recordCounterAmounts(
      paymentId,
      amountTendered,
      changeGiven,
    );

    await this.markOrderItemsPaid(
      payment.orderId,
      payment.splitType,
      payment.guestToken,
      String(payment.guestNickname),
    );

    const unpaidCount = await this.paymentsRepo.countUnpaidItems(
      payment.orderId,
    );
    const newStatus = unpaidCount === 0 ? 'COMPLETED' : 'PARTIAL';
    await this.paymentsRepo.updatePaymentStatus(
      paymentId,
      newStatus,
      'COUNTER',
    );

    // Emitted before session:ended below — see the comment in handlePayhereNotify.
    this.orderEvents.emitPaymentConfirmed(
      payment.orderId,
      paymentId,
      String(payment.guestNickname),
      payment.splitType,
    );

    if (unpaidCount === 0) {
      await this.paymentsRepo.settlePartialPayments(payment.orderId, paymentId);
      await this.paymentsRepo.completeSession(payment.orderId);
      this.orderEvents.emitSessionEnded(payment.orderId);
      this.forecastService.triggerItemRetrainAsync();
    }

    this.waiterGateway.notifyAll();
    this.logger.log(
      `Counter payment #${paymentId} ${newStatus} for order #${payment.orderId}`,
    );

    return { changeGiven };
  }

  async clientConfirmPayment(paymentId: number): Promise<void> {
    const payment = await this.paymentsRepo.findPaymentWithStatus(paymentId);

    if (payment.status !== 'PENDING') return;

    await this.markOrderItemsPaid(
      payment.orderId,
      payment.splitType,
      payment.guestToken,
      String(payment.guestNickname),
    );

    const unpaidCount = await this.paymentsRepo.countUnpaidItems(
      payment.orderId,
    );
    const newStatus = unpaidCount === 0 ? 'COMPLETED' : 'PARTIAL';
    await this.paymentsRepo.updatePaymentStatus(
      paymentId,
      newStatus,
      'CLIENT_SDK',
    );

    // Emitted before session:ended below — see the comment in handlePayhereNotify.
    this.orderEvents.emitPaymentConfirmed(
      payment.orderId,
      paymentId,
      String(payment.guestNickname),
      payment.splitType,
    );

    if (unpaidCount === 0) {
      await this.paymentsRepo.settlePartialPayments(payment.orderId, paymentId);
      await this.paymentsRepo.completeSession(payment.orderId);
      this.orderEvents.emitSessionEnded(payment.orderId);
      this.forecastService.triggerItemRetrainAsync();
    }

    this.waiterGateway.notifyAll();
    this.logger.log(
      `Client-SDK payment #${paymentId} ${newStatus} for order #${payment.orderId}`,
    );
  }

  async getPaymentStatus(orderId: number) {
    return this.paymentsRepo.getPaymentsByOrder(orderId);
  }

  async getRevenueByDate(dateStr: string) {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) throw new BadRequestException('Invalid date');
    return await this.paymentsRepo.findPaymentsByDate(date);
  }

  async getWeeklyRevenue() {
    return await this.paymentsRepo.findWeeklyRevenue();
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  private async markOrderItemsPaid(
    orderId: number,
    splitType: string,
    guestToken: string,
    guestNickname: string,
  ): Promise<void> {
    if (splitType === 'FULL') {
      await this.paymentsRepo.markAllItemsPaid(orderId);
    } else if (splitType === 'ITEMIZED' && guestNickname) {
      await this.paymentsRepo.markItemsPaidByNickname(orderId, guestNickname);
    } else {
      await this.paymentsRepo.markItemsPaidByToken(orderId, guestToken);
    }
  }

  private generateHash(
    orderId: string,
    amount: string,
    currency: string,
  ): string {
    const secretMd5 = crypto
      .createHash('md5')
      .update(this.merchantSecret)
      .digest('hex')
      .toUpperCase();
    return crypto
      .createHash('md5')
      .update(`${this.merchantId}${orderId}${amount}${currency}${secretMd5}`)
      .digest('hex')
      .toUpperCase();
  }

  private generateWebhookHash(
    merchantId: string,
    orderId: string,
    amount: string,
    currency: string,
    statusCode: string,
  ): string {
    const secretMd5 = crypto
      .createHash('md5')
      .update(this.merchantSecret)
      .digest('hex')
      .toUpperCase();
    return crypto
      .createHash('md5')
      .update(
        `${merchantId}${orderId}${amount}${currency}${statusCode}${secretMd5}`,
      )
      .digest('hex')
      .toUpperCase();
  }
}
