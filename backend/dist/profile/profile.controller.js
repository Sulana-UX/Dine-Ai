"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ProfileController", {
    enumerable: true,
    get: function() {
        return ProfileController;
    }
});
const _common = require("@nestjs/common");
const _express = require("express");
const _jwtguard = require("../auth/guards/jwt.guard");
const _profileservice = require("./profile.service");
const _updateprofiledto = require("./dto/update-profile.dto");
const _changepassworddto = require("./dto/change-password.dto");
const _updateprofilepicturedto = require("./dto/update-profile-picture.dto");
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
let ProfileController = class ProfileController {
    getProfile(req) {
        return this.profileService.getProfile(req.user.sub);
    }
    // Must be declared before any :id routes (none here, but good practice)
    getActivityLogs(req, limit) {
        const parsedLimit = limit ? parseInt(limit, 10) : undefined;
        return this.profileService.getActivityLogs(req.user.sub, parsedLimit);
    }
    updateProfile(req, dto) {
        return this.profileService.updateProfile(req.user.sub, dto);
    }
    changePassword(req, dto) {
        return this.profileService.changePassword(req.user.sub, dto);
    }
    updateProfilePicture(req, dto) {
        return this.profileService.updateProfilePicture(req.user.sub, dto.url);
    }
    constructor(profileService){
        this.profileService = profileService;
    }
};
_ts_decorate([
    (0, _common.Get)(),
    _ts_param(0, (0, _common.Req)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _express.Request === "undefined" ? Object : _express.Request
    ]),
    _ts_metadata("design:returntype", void 0)
], ProfileController.prototype, "getProfile", null);
_ts_decorate([
    (0, _common.Get)('activity'),
    _ts_param(0, (0, _common.Req)()),
    _ts_param(1, (0, _common.Query)('limit')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _express.Request === "undefined" ? Object : _express.Request,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], ProfileController.prototype, "getActivityLogs", null);
_ts_decorate([
    (0, _common.Patch)(),
    _ts_param(0, (0, _common.Req)()),
    _ts_param(1, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _express.Request === "undefined" ? Object : _express.Request,
        typeof _updateprofiledto.UpdateProfileDto === "undefined" ? Object : _updateprofiledto.UpdateProfileDto
    ]),
    _ts_metadata("design:returntype", void 0)
], ProfileController.prototype, "updateProfile", null);
_ts_decorate([
    (0, _common.Patch)('password'),
    _ts_param(0, (0, _common.Req)()),
    _ts_param(1, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _express.Request === "undefined" ? Object : _express.Request,
        typeof _changepassworddto.ChangePasswordDto === "undefined" ? Object : _changepassworddto.ChangePasswordDto
    ]),
    _ts_metadata("design:returntype", void 0)
], ProfileController.prototype, "changePassword", null);
_ts_decorate([
    (0, _common.Patch)('picture'),
    _ts_param(0, (0, _common.Req)()),
    _ts_param(1, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _express.Request === "undefined" ? Object : _express.Request,
        typeof _updateprofilepicturedto.UpdateProfilePictureDto === "undefined" ? Object : _updateprofilepicturedto.UpdateProfilePictureDto
    ]),
    _ts_metadata("design:returntype", void 0)
], ProfileController.prototype, "updateProfilePicture", null);
ProfileController = _ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Controller)('profile'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _profileservice.ProfileService === "undefined" ? Object : _profileservice.ProfileService
    ])
], ProfileController);

//# sourceMappingURL=profile.controller.js.map