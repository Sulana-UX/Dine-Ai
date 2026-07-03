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
    get AuditAction () {
        return AuditAction;
    },
    get AuditLogService () {
        return AuditLogService;
    }
});
const _common = require("@nestjs/common");
const _auditlogrepository = require("./audit-log.repository");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
const AuditAction = {
    STAFF_CREATED: 'STAFF_CREATED',
    STAFF_UPDATED: 'STAFF_UPDATED',
    STAFF_SUSPENDED: 'STAFF_SUSPENDED',
    STAFF_RESTORED: 'STAFF_RESTORED',
    STAFF_DELETED: 'STAFF_DELETED',
    USER_LOGIN: 'USER_LOGIN',
    ORDER_CANCELLED: 'ORDER_CANCELLED'
};
let AuditLogService = class AuditLogService {
    async log(userId, action, details) {
        try {
            await this.auditRepo.create(userId, action, details);
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            this.logger.error(`Failed to write audit log [${action}]: ${msg}`);
        // Intentionally swallowed — audit log failures must never block the primary operation
        }
    }
    async findAll(query) {
        return this.auditRepo.findAll(query);
    }
    constructor(auditRepo){
        this.auditRepo = auditRepo;
        this.logger = new _common.Logger(AuditLogService.name);
    }
};
AuditLogService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _auditlogrepository.AuditLogRepository === "undefined" ? Object : _auditlogrepository.AuditLogRepository
    ])
], AuditLogService);

//# sourceMappingURL=audit-log.service.js.map