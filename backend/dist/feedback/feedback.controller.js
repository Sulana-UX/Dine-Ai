"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "FeedbackController", {
    enumerable: true,
    get: function() {
        return FeedbackController;
    }
});
const _common = require("@nestjs/common");
const _classvalidator = require("class-validator");
const _feedbackservice = require("./feedback.service");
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
let SubmitFeedbackDto = class SubmitFeedbackDto {
};
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    (0, _classvalidator.Min)(1),
    (0, _classvalidator.Max)(5),
    _ts_metadata("design:type", Number)
], SubmitFeedbackDto.prototype, "rating", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsOptional)(),
    _ts_metadata("design:type", String)
], SubmitFeedbackDto.prototype, "comment", void 0);
_ts_decorate([
    (0, _classvalidator.IsInt)(),
    (0, _classvalidator.IsOptional)(),
    _ts_metadata("design:type", Number)
], SubmitFeedbackDto.prototype, "orderId", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsOptional)(),
    _ts_metadata("design:type", String)
], SubmitFeedbackDto.prototype, "tableNumber", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.IsOptional)(),
    _ts_metadata("design:type", String)
], SubmitFeedbackDto.prototype, "nickname", void 0);
let FeedbackController = class FeedbackController {
    async submit(dto) {
        return this.feedbackService.submit(dto);
    }
    constructor(feedbackService){
        this.feedbackService = feedbackService;
    }
};
_ts_decorate([
    (0, _common.Post)(),
    (0, _common.UsePipes)(new _common.ValidationPipe({
        whitelist: true,
        transform: true
    })),
    _ts_param(0, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof SubmitFeedbackDto === "undefined" ? Object : SubmitFeedbackDto
    ]),
    _ts_metadata("design:returntype", Promise)
], FeedbackController.prototype, "submit", null);
FeedbackController = _ts_decorate([
    (0, _common.Controller)('feedback'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _feedbackservice.FeedbackService === "undefined" ? Object : _feedbackservice.FeedbackService
    ])
], FeedbackController);

//# sourceMappingURL=feedback.controller.js.map