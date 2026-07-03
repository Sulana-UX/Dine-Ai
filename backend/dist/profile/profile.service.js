"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ProfileService", {
    enumerable: true,
    get: function() {
        return ProfileService;
    }
});
const _common = require("@nestjs/common");
const _bcrypt = /*#__PURE__*/ _interop_require_wildcard(require("bcrypt"));
const _profilerepository = require("./profile.repository");
const _auditlogservice = require("../audit-log/audit-log.service");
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
let ProfileService = class ProfileService {
    async getProfile(userId) {
        const user = await this.profileRepo.findProfile(userId);
        if (!user) throw new _common.NotFoundException('User profile not found.');
        return user;
    }
    async updateProfile(userId, dto) {
        const updated = await this.profileRepo.updateProfile(userId, {
            ...dto.name !== undefined && {
                name: dto.name
            },
            ...dto.phone !== undefined && {
                phone: dto.phone
            },
            ...dto.profilePic !== undefined && {
                profilePic: dto.profilePic
            }
        });
        await this.audit.log(userId, 'PROFILE_UPDATED', `User #${userId} updated their profile`);
        return updated;
    }
    async changePassword(userId, dto) {
        if (dto.newPassword !== dto.confirmPassword) {
            throw new _common.BadRequestException('New passwords do not match.');
        }
        if (dto.newPassword === dto.oldPassword) {
            throw new _common.BadRequestException('New password must differ from the current password.');
        }
        if (!ProfileService.STRONG_PW_RE.test(dto.newPassword)) {
            throw new _common.BadRequestException('New password must be at least 8 characters and contain an uppercase letter, ' + 'a lowercase letter, a number, and a special character (!@#$%^&*).');
        }
        const user = await this.profileRepo.findPasswordHash(userId);
        if (!user) throw new _common.NotFoundException('User not found.');
        const valid = await _bcrypt.compare(dto.oldPassword, user.passwordHash);
        if (!valid) throw new _common.UnauthorizedException('Current password is incorrect.');
        const passwordHash = await _bcrypt.hash(dto.newPassword, 12);
        await this.profileRepo.updatePassword(userId, passwordHash);
        await this.audit.log(userId, 'PASSWORD_CHANGED', `User #${userId} changed their password`);
        return {
            success: true
        };
    }
    async updateProfilePicture(userId, url) {
        const updated = await this.profileRepo.updateProfile(userId, {
            profilePic: url
        });
        await this.audit.log(userId, 'PROFILE_PICTURE_UPDATED', `User #${userId} updated their profile picture`);
        return updated;
    }
    async getActivityLogs(userId, limit = 20) {
        return this.profileRepo.getActivityLogs(userId, limit);
    }
    constructor(profileRepo, audit){
        this.profileRepo = profileRepo;
        this.audit = audit;
    }
};
// Mirrors ChangePasswordDto @Matches rules + frontend STRONG_PW_RE — all three must stay in sync.
ProfileService.STRONG_PW_RE = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;
ProfileService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _profilerepository.ProfileRepository === "undefined" ? Object : _profilerepository.ProfileRepository,
        typeof _auditlogservice.AuditLogService === "undefined" ? Object : _auditlogservice.AuditLogService
    ])
], ProfileService);

//# sourceMappingURL=profile.service.js.map