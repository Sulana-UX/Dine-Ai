"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "AuditLogController", {
    enumerable: true,
    get: function() {
        return AuditLogController;
    }
});
const _common = require("@nestjs/common");
const _jwtguard = require("../auth/guards/jwt.guard");
const _auditlogservice = require("./audit-log.service");
const _querylogdto = require("./dto/query-log.dto");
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
let AuditLogController = class AuditLogController {
    findAll(query) {
        return this.auditLogService.findAll(query);
    }
    constructor(auditLogService){
        this.auditLogService = auditLogService;
    }
};
_ts_decorate([
    (0, _common.Get)(),
    _ts_param(0, (0, _common.Query)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _querylogdto.QueryLogDto === "undefined" ? Object : _querylogdto.QueryLogDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AuditLogController.prototype, "findAll", null);
AuditLogController = _ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Controller)('audit-logs'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _auditlogservice.AuditLogService === "undefined" ? Object : _auditlogservice.AuditLogService
    ])
], AuditLogController);

//# sourceMappingURL=audit-log.controller.js.map