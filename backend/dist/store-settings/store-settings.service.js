"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "StoreSettingsService", {
    enumerable: true,
    get: function() {
        return StoreSettingsService;
    }
});
const _common = require("@nestjs/common");
const _storesettingsrepository = require("./store-settings.repository");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let StoreSettingsService = class StoreSettingsService {
    async getSettings() {
        return this.settingsRepo.getSettings();
    }
    async updateSettings(dto) {
        return this.settingsRepo.updateSettings(dto);
    }
    constructor(settingsRepo){
        this.settingsRepo = settingsRepo;
    }
};
StoreSettingsService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _storesettingsrepository.StoreSettingsRepository === "undefined" ? Object : _storesettingsrepository.StoreSettingsRepository
    ])
], StoreSettingsService);

//# sourceMappingURL=store-settings.service.js.map