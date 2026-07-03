"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
function _export(target, all) {
    for(var name in all)Object.defineProperty(target, name, {
        enumerable: true,
        get: Object.getOwnPropertyDescriptor(all, name).get
    });
}
_export(exports, {
    get JoinKDSDto () {
        return JoinKDSDto;
    },
    get SetExpressDto () {
        return SetExpressDto;
    },
    get TransitionItemDto () {
        return TransitionItemDto;
    }
});
const _classvalidator = require("class-validator");
const _client = require("@prisma/client");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let JoinKDSDto = class JoinKDSDto {
};
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    (0, _classvalidator.IsPositive)(),
    _ts_metadata("design:type", Number)
], JoinKDSDto.prototype, "chefId", void 0);
let TransitionItemDto = class TransitionItemDto {
};
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    (0, _classvalidator.IsPositive)(),
    _ts_metadata("design:type", Number)
], TransitionItemDto.prototype, "itemId", void 0);
_ts_decorate([
    (0, _classvalidator.IsEnum)(_client.ItemStatus),
    _ts_metadata("design:type", typeof _client.ItemStatus === "undefined" ? Object : _client.ItemStatus)
], TransitionItemDto.prototype, "toStatus", void 0);
let SetExpressDto = class SetExpressDto {
};
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    (0, _classvalidator.IsPositive)(),
    _ts_metadata("design:type", Number)
], SetExpressDto.prototype, "itemId", void 0);
_ts_decorate([
    (0, _classvalidator.IsBoolean)(),
    _ts_metadata("design:type", Boolean)
], SetExpressDto.prototype, "isExpress", void 0);

//# sourceMappingURL=kds-transition.dto.js.map