"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ForecastController", {
    enumerable: true,
    get: function() {
        return ForecastController;
    }
});
const _common = require("@nestjs/common");
const _jwtguard = require("../auth/guards/jwt.guard");
const _forecastservice = require("./forecast.service");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let ForecastController = class ForecastController {
    async getCachedForecast() {
        try {
            return await this.forecastService.getCachedForecast();
        } catch (err) {
            this.logger.error('Forecast GET failed', err);
            throw new _common.HttpException({
                message: 'Forecast unavailable — ensure the AI service is running',
                detail: String(err)
            }, _common.HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
    async refresh() {
        try {
            return await this.forecastService.refreshForecast();
        } catch (err) {
            this.logger.error('Forecast refresh failed', err);
            throw new _common.HttpException({
                message: 'Forecast refresh failed',
                detail: String(err)
            }, _common.HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
    async getItemForecast() {
        try {
            return await this.forecastService.getCachedItemForecast();
        } catch (err) {
            this.logger.error('Item forecast GET failed', err);
            throw new _common.HttpException({
                message: 'Item forecast unavailable — ensure the AI service is running',
                detail: String(err)
            }, _common.HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
    async refreshItemForecast() {
        try {
            return await this.forecastService.refreshItemForecast();
        } catch (err) {
            this.logger.error('Item forecast refresh failed', err);
            throw new _common.HttpException({
                message: 'Item forecast refresh failed',
                detail: String(err)
            }, _common.HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
    constructor(forecastService){
        this.forecastService = forecastService;
        this.logger = new _common.Logger(ForecastController.name);
    }
};
_ts_decorate([
    (0, _common.Get)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", Promise)
], ForecastController.prototype, "getCachedForecast", null);
_ts_decorate([
    (0, _common.Post)('refresh'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", Promise)
], ForecastController.prototype, "refresh", null);
_ts_decorate([
    (0, _common.Get)('items'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", Promise)
], ForecastController.prototype, "getItemForecast", null);
_ts_decorate([
    (0, _common.Post)('items/refresh'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", Promise)
], ForecastController.prototype, "refreshItemForecast", null);
ForecastController = _ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Controller)('forecast'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _forecastservice.ForecastService === "undefined" ? Object : _forecastservice.ForecastService
    ])
], ForecastController);

//# sourceMappingURL=forecast.controller.js.map