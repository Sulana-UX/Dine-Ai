"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "AuditLogRepository", {
    enumerable: true,
    get: function() {
        return AuditLogRepository;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../prisma/prisma.service");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let AuditLogRepository = class AuditLogRepository {
    async create(userId, action, details) {
        return this.prisma.db.activityLog.create({
            data: {
                userId,
                action,
                details
            }
        });
    }
    async findAll(query) {
        const { userId, action, limit = 100 } = query;
        return this.prisma.db.activityLog.findMany({
            where: {
                ...userId !== undefined ? {
                    userId
                } : {},
                ...action ? {
                    action: {
                        contains: action,
                        mode: 'insensitive'
                    }
                } : {}
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: Math.min(limit, 500),
            include: {
                User: {
                    select: {
                        id: true,
                        name: true,
                        role: true
                    }
                }
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
AuditLogRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], AuditLogRepository);

//# sourceMappingURL=audit-log.repository.js.map