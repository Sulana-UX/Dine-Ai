"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ChangePasswordDto", {
    enumerable: true,
    get: function() {
        return ChangePasswordDto;
    }
});
const _classvalidator = require("class-validator");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
// Must stay in sync with STRONG_PW_RE in profile.service.ts and SecurityTab RULES on the frontend.
const SPECIAL = /[!@#$%^&*]/;
let ChangePasswordDto = class ChangePasswordDto {
};
_ts_decorate([
    (0, _classvalidator.IsString)(),
    _ts_metadata("design:type", String)
], ChangePasswordDto.prototype, "oldPassword", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.MinLength)(8, {
        message: 'New password must be at least 8 characters.'
    }),
    (0, _classvalidator.Matches)(/[A-Z]/, {
        message: 'New password must contain at least 1 uppercase letter (A–Z).'
    }),
    (0, _classvalidator.Matches)(/[a-z]/, {
        message: 'New password must contain at least 1 lowercase letter (a–z).'
    }),
    (0, _classvalidator.Matches)(/\d/, {
        message: 'New password must contain at least 1 number (0–9).'
    }),
    (0, _classvalidator.Matches)(SPECIAL, {
        message: 'New password must contain at least 1 special symbol (!@#$%^&*).'
    }),
    _ts_metadata("design:type", String)
], ChangePasswordDto.prototype, "newPassword", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    _ts_metadata("design:type", String)
], ChangePasswordDto.prototype, "confirmPassword", void 0);

//# sourceMappingURL=change-password.dto.js.map