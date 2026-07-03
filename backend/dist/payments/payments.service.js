"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "PaymentsService", {
    enumerable: true,
    get: function() {
        return PaymentsService;
    }
});
const _common = require("@nestjs/common");
const _crypto = /*#__PURE__*/ _interop_require_wildcard(require("crypto"));
const _config = require("@nestjs/config");
const _paymentsrepository = require("./payments.repository");
const _ordereventsservice = require("../orders/services/order-events.service");
const _waitergateway = require("../waiter/waiter.gateway");
const _forecastservice = require("../forecast/forecast.service");
function _getRequireWildcardCache(nodeInterop) {
    if (typeof WeakMap !== "function") return null;
    var cacheBabelInterop = new WeakMap();
    var cacheNodeInterop = new WeakMap();
    return (_getRequireWildcardCache = function(nodeInterop) {
        return nodeInterop ? cacheNodeInterop : cacheBabelInterop;
    })(nodeInterop);
}
function _interop_require_wildcard(obj, nodeInterop) {
    if (!nodeInterop && obj && obj.__esModule) {
        return obj;
    }
    if (obj === null || typeof obj !== "object" && typeof obj !== "function") {
        return {
            default: obj
        };
    }
    var cache = _getRequireWildcardCache(nodeInterop);
    if (cache && cache.has(obj)) {
        return cache.get(obj);
    }
    var newObj = {
        __proto__: null
    };
    var hasPropertyDescriptor = Object.defineProperty && Object.getOwnPropertyDescriptor;
    for(var key in obj){
        if (key !== "default" && Object.prototype.hasOwnProperty.call(obj, key)) {
            var desc = hasPropertyDescriptor ? Object.getOwnPropertyDescriptor(obj, key) : null;
            if (desc && (desc.get || desc.set)) {
                Object.defineProperty(newObj, key, desc);
            } else {
                newObj[key] = obj[key];
            }
        }
    }
    newObj.default = obj;
    if (cache) {
        cache.set(obj, newObj);
    }
    return newObj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let PaymentsService = class PaymentsService {
    async initiatePayment(dto) {
        const order = await this.paymentsRepo.findOrderWithSession(dto.orderId);
        const payment = await this.paymentsRepo.createPayment({
            orderId: dto.orderId,
            guestToken: dto.guestToken,
            guestNickname: dto.guestNickname ?? '',
            amount: dto.amount,
            splitType: dto.splitType,
            paymentMethod: dto.paymentMethod,
            status: 'PENDING'
        });
        const tableNumber = order.TableSession?.tableNumber ?? dto.tableNumber ?? 'Unknown';
        if (dto.paymentMethod === 'COUNTER') {
            await this.waiterGateway.broadcastBillRequest(tableNumber, dto.orderId, payment.id, dto.amount);
            return {
                paymentId: payment.id,
                method: 'COUNTER'
            };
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
            custom_2: String(payment.id)
        };
    }
    async handlePayhereNotify(body) {
        const expected = this.generateWebhookHash(body.merchant_id, body.order_id, body.payhere_amount, body.payhere_currency, body.status_code);
        if (expected !== body.md5sig) {
            this.logger.warn(`PayHere notify: invalid signature for order ${body.order_id}`);
            return;
        }
        const paymentId = parseInt(body.order_id.replace('DINEAI-', ''), 10);
        if (isNaN(paymentId)) {
            this.logger.warn(`PayHere notify: unrecognised order_id ${body.order_id}`);
            return;
        }
        const statusCode = parseInt(body.status_code, 10);
        if (statusCode === 2) {
            const payment = await this.paymentsRepo.findPaymentById(paymentId);
            await this.markOrderItemsPaid(payment.orderId, payment.splitType, payment.guestToken, String(payment.guestNickname));
            const unpaidCount = await this.paymentsRepo.countUnpaidItems(payment.orderId);
            const newStatus = unpaidCount === 0 ? 'COMPLETED' : 'PARTIAL';
            await this.paymentsRepo.updatePaymentStatus(paymentId, newStatus, body.payment_id);
            if (unpaidCount === 0) {
                await this.paymentsRepo.settlePartialPayments(payment.orderId, paymentId);
                await this.paymentsRepo.completeSession(payment.orderId);
                this.orderEvents.emitSessionEnded(payment.orderId);
                this.forecastService.triggerItemRetrainAsync();
            }
            this.orderEvents.emitPaymentConfirmed(payment.orderId, paymentId, String(payment.guestNickname), payment.splitType);
            this.waiterGateway.notifyAll();
            this.logger.log(`Payment #${paymentId} ${newStatus} for order #${payment.orderId}`);
        } else if (statusCode < 0) {
            const payment = await this.paymentsRepo.updatePaymentFailed(paymentId);
            this.orderEvents.emitPaymentFailed(payment.orderId, paymentId);
            this.logger.warn(`Payment #${paymentId} failed (status ${statusCode}) for order #${payment.orderId}`);
        }
    }
    async confirmCounterPayment(paymentId) {
        const payment = await this.paymentsRepo.findPaymentById(paymentId);
        await this.markOrderItemsPaid(payment.orderId, payment.splitType, payment.guestToken, String(payment.guestNickname));
        const unpaidCount = await this.paymentsRepo.countUnpaidItems(payment.orderId);
        const newStatus = unpaidCount === 0 ? 'COMPLETED' : 'PARTIAL';
        await this.paymentsRepo.updatePaymentStatus(paymentId, newStatus, 'COUNTER');
        if (unpaidCount === 0) {
            await this.paymentsRepo.settlePartialPayments(payment.orderId, paymentId);
            await this.paymentsRepo.completeSession(payment.orderId);
            this.orderEvents.emitSessionEnded(payment.orderId);
            this.forecastService.triggerItemRetrainAsync();
        }
        this.orderEvents.emitPaymentConfirmed(payment.orderId, paymentId, String(payment.guestNickname), payment.splitType);
        this.waiterGateway.notifyAll();
        this.logger.log(`Counter payment #${paymentId} ${newStatus} for order #${payment.orderId}`);
    }
    async clientConfirmPayment(paymentId) {
        const payment = await this.paymentsRepo.findPaymentWithStatus(paymentId);
        if (payment.status !== 'PENDING') return;
        await this.markOrderItemsPaid(payment.orderId, payment.splitType, payment.guestToken, String(payment.guestNickname));
        const unpaidCount = await this.paymentsRepo.countUnpaidItems(payment.orderId);
        const newStatus = unpaidCount === 0 ? 'COMPLETED' : 'PARTIAL';
        await this.paymentsRepo.updatePaymentStatus(paymentId, newStatus, 'CLIENT_SDK');
        if (unpaidCount === 0) {
            await this.paymentsRepo.settlePartialPayments(payment.orderId, paymentId);
            await this.paymentsRepo.completeSession(payment.orderId);
            this.orderEvents.emitSessionEnded(payment.orderId);
            this.forecastService.triggerItemRetrainAsync();
        }
        this.orderEvents.emitPaymentConfirmed(payment.orderId, paymentId, String(payment.guestNickname), payment.splitType);
        this.waiterGateway.notifyAll();
        this.logger.log(`Client-SDK payment #${paymentId} ${newStatus} for order #${payment.orderId}`);
    }
    async getPaymentStatus(orderId) {
        return this.paymentsRepo.getPaymentsByOrder(orderId);
    }
    async getRevenueByDate(dateStr) {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) throw new _common.BadRequestException('Invalid date');
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call
        return await this.paymentsRepo.findPaymentsByDate(date);
    }
    async getWeeklyRevenue() {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call
        return await this.paymentsRepo.findWeeklyRevenue();
    }
    // ── Private helpers ─────────────────────────────────────────────────────────
    async markOrderItemsPaid(orderId, splitType, guestToken, guestNickname) {
        if (splitType === 'FULL') {
            await this.paymentsRepo.markAllItemsPaid(orderId);
        } else if (splitType === 'ITEMIZED' && guestNickname) {
            await this.paymentsRepo.markItemsPaidByNickname(orderId, guestNickname);
        } else {
            await this.paymentsRepo.markItemsPaidByToken(orderId, guestToken);
        }
    }
    generateHash(orderId, amount, currency) {
        const secretMd5 = _crypto.createHash('md5').update(this.merchantSecret).digest('hex').toUpperCase();
        return _crypto.createHash('md5').update(`${this.merchantId}${orderId}${amount}${currency}${secretMd5}`).digest('hex').toUpperCase();
    }
    generateWebhookHash(merchantId, orderId, amount, currency, statusCode) {
        const secretMd5 = _crypto.createHash('md5').update(this.merchantSecret).digest('hex').toUpperCase();
        return _crypto.createHash('md5').update(`${merchantId}${orderId}${amount}${currency}${statusCode}${secretMd5}`).digest('hex').toUpperCase();
    }
    constructor(paymentsRepo, config, orderEvents, waiterGateway, forecastService){
        this.paymentsRepo = paymentsRepo;
        this.config = config;
        this.orderEvents = orderEvents;
        this.waiterGateway = waiterGateway;
        this.forecastService = forecastService;
        this.logger = new _common.Logger(PaymentsService.name);
        this.merchantId = this.config.getOrThrow('PAYHERE_MERCHANT_ID');
        this.merchantSecret = this.config.getOrThrow('PAYHERE_SECRET');
        this.isSandbox = this.config.get('PAYHERE_MODE') !== 'live';
        this.backendUrl = this.config.get('BACKEND_PUBLIC_URL') ?? 'http://localhost:3001';
    }
};
PaymentsService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _paymentsrepository.PaymentsRepository === "undefined" ? Object : _paymentsrepository.PaymentsRepository,
        typeof _config.ConfigService === "undefined" ? Object : _config.ConfigService,
        typeof _ordereventsservice.OrderEventsService === "undefined" ? Object : _ordereventsservice.OrderEventsService,
        typeof _waitergateway.WaiterGateway === "undefined" ? Object : _waitergateway.WaiterGateway,
        typeof _forecastservice.ForecastService === "undefined" ? Object : _forecastservice.ForecastService
    ])
], PaymentsService);

//# sourceMappingURL=payments.service.js.map