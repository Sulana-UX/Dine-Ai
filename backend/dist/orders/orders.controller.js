"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "OrdersController", {
    enumerable: true,
    get: function() {
        return OrdersController;
    }
});
const _common = require("@nestjs/common");
const _jwtguard = require("../auth/guards/jwt.guard");
const _performanceservice = require("./services/performance.service");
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
let OrdersController = class OrdersController {
    /** GET /api/v1/orders/kds/throughput?chefId=N */ getHourlyThroughput(chefId) {
        return this.performance.getHourlyThroughput(chefId);
    }
    /** GET /api/v1/orders/kds/stats?chefId=N */ getDailyStats(chefId) {
        return this.performance.getDailyStats(chefId);
    }
    /** GET /api/v1/orders/dashboard/summary */ getDashboardSummary() {
        return this.performance.getDashboardSummary();
    }
    constructor(performance){
        this.performance = performance;
    }
};
_ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Get)('kds/throughput'),
    _ts_param(0, (0, _common.Query)('chefId', _common.ParseIntPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number
    ]),
    _ts_metadata("design:returntype", void 0)
], OrdersController.prototype, "getHourlyThroughput", null);
_ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Get)('kds/stats'),
    _ts_param(0, (0, _common.Query)('chefId', _common.ParseIntPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number
    ]),
    _ts_metadata("design:returntype", void 0)
], OrdersController.prototype, "getDailyStats", null);
_ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Get)('dashboard/summary'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], OrdersController.prototype, "getDashboardSummary", null);
OrdersController = _ts_decorate([
    (0, _common.Controller)('orders'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _performanceservice.PerformanceService === "undefined" ? Object : _performanceservice.PerformanceService
    ])
], OrdersController);

//# sourceMappingURL=orders.controller.js.map