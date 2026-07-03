"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "StoreSettingsController", {
    enumerable: true,
    get: function() {
        return StoreSettingsController;
    }
});
const _common = require("@nestjs/common");
const _storesettingsservice = require("./store-settings.service");
const _updatesettingsdto = require("./dto/update-settings.dto");
const _jwtguard = require("../auth/guards/jwt.guard");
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
let StoreSettingsController = class StoreSettingsController {
    /** GET /api/v1/store-settings — public so the customer cart can read fees */ getSettings() {
        return this.service.getSettings();
    }
    /** PUT /api/v1/store-settings — manager only */ updateSettings(dto) {
        return this.service.updateSettings(dto);
    }
    constructor(service){
        this.service = service;
    }
};
_ts_decorate([
    (0, _common.Get)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], StoreSettingsController.prototype, "getSettings", null);
_ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Put)(),
    _ts_param(0, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _updatesettingsdto.UpdateStoreSettingsDto === "undefined" ? Object : _updatesettingsdto.UpdateStoreSettingsDto
    ]),
    _ts_metadata("design:returntype", void 0)
], StoreSettingsController.prototype, "updateSettings", null);
StoreSettingsController = _ts_decorate([
    (0, _common.Controller)('store-settings'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _storesettingsservice.StoreSettingsService === "undefined" ? Object : _storesettingsservice.StoreSettingsService
    ])
], StoreSettingsController);

//# sourceMappingURL=store-settings.controller.js.map