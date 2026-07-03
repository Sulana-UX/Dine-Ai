"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "StaffService", {
    enumerable: true,
    get: function() {
        return StaffService;
    }
});
const _common = require("@nestjs/common");
const _crypto = require("crypto");
const _bcrypt = /*#__PURE__*/ _interop_require_wildcard(require("bcrypt"));
const _staffrepository = require("./staff.repository");
const _mailservice = require("../mail/mail.service");
const _auditlogservice = require("../audit-log/audit-log.service");
const _statusgateway = require("../status/status.gateway");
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
let StaffService = class StaffService {
    async findAll() {
        return this.staffRepo.findAll();
    }
    async create(dto, actorId) {
        const email = dto.email.toLowerCase();
        const existing = await this.staffRepo.findByEmail(email);
        this.logger.log(`create: email=${email} existing=${JSON.stringify(existing)}`);
        if (existing && !existing.isDeleted) {
            throw new _common.ConflictException(`Email "${dto.email}" is already in use.`);
        }
        const tempPassword = (0, _crypto.randomBytes)(9).toString('base64url').slice(0, 12);
        const passwordHash = await _bcrypt.hash(tempPassword, 12);
        if (existing?.isDeleted) {
            const user = await this.staffRepo.reactivate(existing.id, {
                name: dto.name,
                role: dto.role,
                phone: dto.phone ?? null,
                kitchenSection: dto.role === 'CHEF' ? dto.kitchenSection ?? null : null,
                passwordHash
            });
            await Promise.all([
                this.mail.sendStaffWelcome(user.email, user.name, tempPassword, user.role, dto.kitchenSection),
                this.audit.log(actorId, 'STAFF_RECREATED', `Reactivated staff #${user.id} — ${user.name} (${user.email})`)
            ]);
            return user;
        }
        const user = await this.staffRepo.create({
            name: dto.name,
            email,
            passwordHash,
            role: dto.role,
            phone: dto.phone,
            kitchenSection: dto.role === 'CHEF' ? dto.kitchenSection ?? null : null
        });
        await Promise.all([
            this.mail.sendStaffWelcome(user.email, user.name, tempPassword, user.role, dto.kitchenSection),
            this.audit.log(actorId, 'STAFF_CREATED', `Created ${user.role} #${user.id} — ${user.name} (${user.email})`)
        ]);
        return user;
    }
    async update(id, dto, actorId) {
        await this.assertExists(id);
        const updated = await this.staffRepo.update(id, {
            ...dto.name !== undefined && {
                name: dto.name
            },
            ...dto.role !== undefined && {
                role: dto.role
            },
            ...dto.phone !== undefined && {
                phone: dto.phone
            },
            ...dto.kitchenSection !== undefined && {
                kitchenSection: dto.kitchenSection
            },
            ...dto.isOnline !== undefined && {
                isOnline: dto.isOnline
            }
        });
        await this.audit.log(actorId, 'STAFF_UPDATED', `Updated staff #${id}`);
        return updated;
    }
    async suspend(id, actorId) {
        await this.assertExists(id);
        const user = await this.staffRepo.suspend(id);
        await this.audit.log(actorId, 'STAFF_SUSPENDED', `Suspended staff #${id} — ${user.name}`);
        this.statusGateway.emitToUser(id, 'account:suspended', {
            userId: id
        });
        return user;
    }
    async restore(id, actorId) {
        await this.assertExists(id);
        const user = await this.staffRepo.restore(id);
        await this.audit.log(actorId, 'STAFF_RESTORED', `Restored staff #${id} — ${user.name}`);
        return user;
    }
    async remove(id, actorId) {
        await this.assertExists(id);
        const deleted = await this.staffRepo.softDelete(id);
        this.logger.log(`remove: confirmed isDeleted=${deleted.isDeleted} for #${deleted.id} (${deleted.email})`);
        await this.audit.log(actorId, 'STAFF_DELETED', `Soft-deleted staff #${id}`);
        return {
            success: true
        };
    }
    async getPerformance(chefId) {
        await this.assertExists(chefId);
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const items = await this.staffRepo.findCompletedItemsToday(chefId, startOfDay);
        if (!items.length) {
            return {
                chefId,
                completedItems: 0,
                avgPrepTimeSeconds: null
            };
        }
        const totalMs = items.reduce((sum, item)=>{
            return sum + (item.readyAt.getTime() - item.Order.createdAt.getTime());
        }, 0);
        return {
            chefId,
            completedItems: items.length,
            avgPrepTimeSeconds: Math.round(totalMs / items.length / 1000)
        };
    }
    async getAllPerformance() {
        const chefs = await this.staffRepo.findAllChefsWithName();
        return Promise.all(chefs.map(async (chef)=>({
                name: chef.name,
                ...await this.getPerformance(chef.id)
            })));
    }
    async assertExists(id) {
        const user = await this.staffRepo.findById(id);
        if (!user || user.isDeleted) {
            throw new _common.NotFoundException(`Staff #${id} not found.`);
        }
    }
    constructor(staffRepo, mail, audit, statusGateway){
        this.staffRepo = staffRepo;
        this.mail = mail;
        this.audit = audit;
        this.statusGateway = statusGateway;
        this.logger = new _common.Logger(StaffService.name);
    }
};
StaffService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _staffrepository.StaffRepository === "undefined" ? Object : _staffrepository.StaffRepository,
        typeof _mailservice.MailService === "undefined" ? Object : _mailservice.MailService,
        typeof _auditlogservice.AuditLogService === "undefined" ? Object : _auditlogservice.AuditLogService,
        typeof _statusgateway.StatusGateway === "undefined" ? Object : _statusgateway.StatusGateway
    ])
], StaffService);

//# sourceMappingURL=staff.service.js.map