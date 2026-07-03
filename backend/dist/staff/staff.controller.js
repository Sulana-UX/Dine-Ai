"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "StaffController", {
    enumerable: true,
    get: function() {
        return StaffController;
    }
});
const _common = require("@nestjs/common");
const _express = require("express");
const _jwtguard = require("../auth/guards/jwt.guard");
const _staffservice = require("./staff.service");
const _createstaffdto = require("./dto/create-staff.dto");
const _updatestaffdto = require("./dto/update-staff.dto");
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
let StaffController = class StaffController {
    findAll() {
        return this.staffService.findAll();
    }
    // NOTE: 'performance' route must be declared before ':id' to avoid param collision
    getAllPerformance() {
        return this.staffService.getAllPerformance();
    }
    getPerformance(id) {
        return this.staffService.getPerformance(id);
    }
    create(dto, req) {
        return this.staffService.create(dto, req.user.sub);
    }
    update(id, dto, req) {
        return this.staffService.update(id, dto, req.user.sub);
    }
    suspend(id, req) {
        return this.staffService.suspend(id, req.user.sub);
    }
    restore(id, req) {
        return this.staffService.restore(id, req.user.sub);
    }
    remove(id, req) {
        return this.staffService.remove(id, req.user.sub);
    }
    constructor(staffService){
        this.staffService = staffService;
    }
};
_ts_decorate([
    (0, _common.Get)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], StaffController.prototype, "findAll", null);
_ts_decorate([
    (0, _common.Get)('performance'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], StaffController.prototype, "getAllPerformance", null);
_ts_decorate([
    (0, _common.Get)(':id/performance'),
    _ts_param(0, (0, _common.Param)('id', _common.ParseIntPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number
    ]),
    _ts_metadata("design:returntype", void 0)
], StaffController.prototype, "getPerformance", null);
_ts_decorate([
    (0, _common.Post)(),
    _ts_param(0, (0, _common.Body)()),
    _ts_param(1, (0, _common.Req)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _createstaffdto.CreateStaffDto === "undefined" ? Object : _createstaffdto.CreateStaffDto,
        typeof _express.Request === "undefined" ? Object : _express.Request
    ]),
    _ts_metadata("design:returntype", void 0)
], StaffController.prototype, "create", null);
_ts_decorate([
    (0, _common.Patch)(':id'),
    _ts_param(0, (0, _common.Param)('id', _common.ParseIntPipe)),
    _ts_param(1, (0, _common.Body)()),
    _ts_param(2, (0, _common.Req)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number,
        typeof _updatestaffdto.UpdateStaffDto === "undefined" ? Object : _updatestaffdto.UpdateStaffDto,
        typeof _express.Request === "undefined" ? Object : _express.Request
    ]),
    _ts_metadata("design:returntype", void 0)
], StaffController.prototype, "update", null);
_ts_decorate([
    (0, _common.Patch)(':id/suspend'),
    _ts_param(0, (0, _common.Param)('id', _common.ParseIntPipe)),
    _ts_param(1, (0, _common.Req)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number,
        typeof _express.Request === "undefined" ? Object : _express.Request
    ]),
    _ts_metadata("design:returntype", void 0)
], StaffController.prototype, "suspend", null);
_ts_decorate([
    (0, _common.Patch)(':id/restore'),
    _ts_param(0, (0, _common.Param)('id', _common.ParseIntPipe)),
    _ts_param(1, (0, _common.Req)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number,
        typeof _express.Request === "undefined" ? Object : _express.Request
    ]),
    _ts_metadata("design:returntype", void 0)
], StaffController.prototype, "restore", null);
_ts_decorate([
    (0, _common.Delete)(':id'),
    _ts_param(0, (0, _common.Param)('id', _common.ParseIntPipe)),
    _ts_param(1, (0, _common.Req)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number,
        typeof _express.Request === "undefined" ? Object : _express.Request
    ]),
    _ts_metadata("design:returntype", void 0)
], StaffController.prototype, "remove", null);
StaffController = _ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Controller)('staff'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _staffservice.StaffService === "undefined" ? Object : _staffservice.StaffService
    ])
], StaffController);

//# sourceMappingURL=staff.controller.js.map