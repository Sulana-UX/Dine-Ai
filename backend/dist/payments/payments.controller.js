"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "PaymentsController", {
    enumerable: true,
    get: function() {
        return PaymentsController;
    }
});
const _common = require("@nestjs/common");
const _jwtguard = require("../auth/guards/jwt.guard");
const _initiatepaymentdto = require("./dto/initiate-payment.dto");
const _paymentsservice = require("./payments.service");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
function _ts_param(paramIndex, decorator) {
    return function(target, key) {
        decorator(target, key, paramIndex);
    };
}
let PaymentsController = class PaymentsController {
    /** Customer initiates a payment (anonymous — no auth required). */ initiate(dto) {
        return this.payments.initiatePayment(dto);
    }
    /**
   * PayHere server-to-server webhook — must be public (no auth).
   * Always returns 200 so PayHere stops retrying; validity is checked inside the service.
   */ async notify(body) {
        await this.payments.handlePayhereNotify(body);
        return 'OK';
    }
    /** Waiter confirms a counter payment (staff-only). */ async confirmCounter(paymentId) {
        await this.payments.confirmCounterPayment(paymentId);
        return {
            ok: true
        };
    }
    /**
   * Called by the PayHere JS SDK's onCompleted callback — public, no auth.
   * Updates the DB when the server-side webhook can't reach localhost (dev/sandbox).
   * Idempotent: safe to call even if the webhook already processed the payment.
   */ clientConfirm(paymentId) {
        return this.payments.clientConfirmPayment(paymentId);
    }
    /** Poll-based status check — fallback for when the socket notification is missed. */ getStatus(orderId) {
        return this.payments.getPaymentStatus(orderId);
    }
    /** Manager: all completed payments for a given date (YYYY-MM-DD). */ getRevenue(date) {
        return this.payments.getRevenueByDate(date);
    }
    /** Manager: daily revenue totals for the last 7 days. */ getWeeklyRevenue() {
        return this.payments.getWeeklyRevenue();
    }
    constructor(payments){
        this.payments = payments;
    }
};
_ts_decorate([
    (0, _common.Post)('initiate'),
    (0, _common.UsePipes)(new _common.ValidationPipe({
        whitelist: true,
        transform: true
    })),
    _ts_param(0, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _initiatepaymentdto.InitiatePaymentDto === "undefined" ? Object : _initiatepaymentdto.InitiatePaymentDto
    ]),
    _ts_metadata("design:returntype", void 0)
], PaymentsController.prototype, "initiate", null);
_ts_decorate([
    (0, _common.Post)('notify'),
    _ts_param(0, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof Record === "undefined" ? Object : Record
    ]),
    _ts_metadata("design:returntype", Promise)
], PaymentsController.prototype, "notify", null);
_ts_decorate([
    (0, _common.Post)(':paymentId/confirm-counter'),
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    _ts_param(0, (0, _common.Param)('paymentId', _common.ParseIntPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number
    ]),
    _ts_metadata("design:returntype", Promise)
], PaymentsController.prototype, "confirmCounter", null);
_ts_decorate([
    (0, _common.Post)(':paymentId/client-confirm'),
    _ts_param(0, (0, _common.Param)('paymentId', _common.ParseIntPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number
    ]),
    _ts_metadata("design:returntype", void 0)
], PaymentsController.prototype, "clientConfirm", null);
_ts_decorate([
    (0, _common.Get)('status/:orderId'),
    _ts_param(0, (0, _common.Param)('orderId', _common.ParseIntPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number
    ]),
    _ts_metadata("design:returntype", void 0)
], PaymentsController.prototype, "getStatus", null);
_ts_decorate([
    (0, _common.Get)('revenue'),
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    _ts_param(0, (0, _common.Query)('date')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], PaymentsController.prototype, "getRevenue", null);
_ts_decorate([
    (0, _common.Get)('weekly-revenue'),
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], PaymentsController.prototype, "getWeeklyRevenue", null);
PaymentsController = _ts_decorate([
    (0, _common.Controller)('payments'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _paymentsservice.PaymentsService === "undefined" ? Object : _paymentsservice.PaymentsService
    ])
], PaymentsController);

//# sourceMappingURL=payments.controller.js.map