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
    get AddToOrderDto () {
        return AddToOrderDto;
    },
    get CancelItemDto () {
        return CancelItemDto;
    },
    get CancelOrderDto () {
        return CancelOrderDto;
    },
    get OrderLineDto () {
        return OrderLineDto;
    },
    get PlaceOrderDto () {
        return PlaceOrderDto;
    }
});
const _classtransformer = require("class-transformer");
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
let OrderLineDto = class OrderLineDto {
};
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    (0, _classvalidator.IsPositive)(),
    _ts_metadata("design:type", Number)
], OrderLineDto.prototype, "menuItemId", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], OrderLineDto.prototype, "name", void 0);
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    (0, _classvalidator.IsPositive)(),
    _ts_metadata("design:type", Number)
], OrderLineDto.prototype, "quantity", void 0);
_ts_decorate([
    (0, _classvalidator.IsNumber)(),
    (0, _classvalidator.IsPositive)(),
    _ts_metadata("design:type", Number)
], OrderLineDto.prototype, "unitPrice", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsOptional)(),
    _ts_metadata("design:type", Object)
], OrderLineDto.prototype, "notes", void 0);
_ts_decorate([
    (0, _classvalidator.IsBoolean)(),
    (0, _classvalidator.IsOptional)(),
    _ts_metadata("design:type", Boolean)
], OrderLineDto.prototype, "isExpress", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], OrderLineDto.prototype, "guestToken", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], OrderLineDto.prototype, "guestNickname", void 0);
let PlaceOrderDto = class PlaceOrderDto {
};
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], PlaceOrderDto.prototype, "tableNumber", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], PlaceOrderDto.prototype, "guestToken", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], PlaceOrderDto.prototype, "guestNickname", void 0);
_ts_decorate([
    (0, _classvalidator.IsArray)(),
    (0, _classvalidator.ValidateNested)({
        each: true
    }),
    (0, _classtransformer.Type)(()=>OrderLineDto),
    _ts_metadata("design:type", Array)
], PlaceOrderDto.prototype, "items", void 0);
_ts_decorate([
    (0, _classvalidator.IsNumber)(),
    (0, _classvalidator.IsPositive)(),
    _ts_metadata("design:type", Number)
], PlaceOrderDto.prototype, "total", void 0);
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    _ts_metadata("design:type", Number)
], PlaceOrderDto.prototype, "timestamp", void 0);
let CancelOrderDto = class CancelOrderDto {
};
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    (0, _classvalidator.IsOptional)(),
    _ts_metadata("design:type", Object)
], CancelOrderDto.prototype, "orderId", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], CancelOrderDto.prototype, "tableNumber", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], CancelOrderDto.prototype, "guestToken", void 0);
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    _ts_metadata("design:type", Number)
], CancelOrderDto.prototype, "timestamp", void 0);
let CancelItemDto = class CancelItemDto {
};
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    (0, _classvalidator.IsPositive)(),
    _ts_metadata("design:type", Number)
], CancelItemDto.prototype, "itemId", void 0);
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    (0, _classvalidator.IsPositive)(),
    _ts_metadata("design:type", Number)
], CancelItemDto.prototype, "orderId", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], CancelItemDto.prototype, "guestToken", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], CancelItemDto.prototype, "guestNickname", void 0);
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    (0, _classvalidator.IsPositive)(),
    (0, _classvalidator.IsOptional)(),
    _ts_metadata("design:type", Number)
], CancelItemDto.prototype, "quantity", void 0);
let AddToOrderDto = class AddToOrderDto {
};
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    (0, _classvalidator.IsPositive)(),
    _ts_metadata("design:type", Number)
], AddToOrderDto.prototype, "orderId", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], AddToOrderDto.prototype, "guestToken", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], AddToOrderDto.prototype, "tableNumber", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsNotEmpty)(),
    _ts_metadata("design:type", String)
], AddToOrderDto.prototype, "guestNickname", void 0);
_ts_decorate([
    (0, _classvalidator.IsArray)(),
    (0, _classvalidator.ValidateNested)({
        each: true
    }),
    (0, _classtransformer.Type)(()=>OrderLineDto),
    _ts_metadata("design:type", Array)
], AddToOrderDto.prototype, "items", void 0);
_ts_decorate([
    (0, _classvalidator.IsNumber)(),
    (0, _classvalidator.IsPositive)(),
    _ts_metadata("design:type", Number)
], AddToOrderDto.prototype, "total", void 0);
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    _ts_metadata("design:type", Number)
], AddToOrderDto.prototype, "timestamp", void 0);

//# sourceMappingURL=place-order.dto.js.map