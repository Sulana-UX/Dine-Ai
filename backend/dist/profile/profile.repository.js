"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ProfileRepository", {
    enumerable: true,
    get: function() {
        return ProfileRepository;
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
let ProfileRepository = class ProfileRepository {
    async findProfile(userId) {
        return this.prisma.db.user.findUnique({
            where: {
                id: userId,
                isDeleted: false
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                phone: true,
                profilePic: true,
                kitchenSection: true,
                isOnline: true,
                createdAt: true
            }
        });
    }
    async findPasswordHash(userId) {
        return this.prisma.db.user.findUnique({
            where: {
                id: userId
            },
            select: {
                passwordHash: true
            }
        });
    }
    async updateProfile(userId, data) {
        return this.prisma.db.user.update({
            where: {
                id: userId
            },
            data,
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                phone: true,
                profilePic: true,
                kitchenSection: true,
                isOnline: true,
                createdAt: true
            }
        });
    }
    async updatePassword(userId, passwordHash) {
        return this.prisma.db.user.update({
            where: {
                id: userId
            },
            data: {
                passwordHash
            }
        });
    }
    async getActivityLogs(userId, limit) {
        return this.prisma.db.activityLog.findMany({
            where: {
                userId
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: Math.min(limit, 100),
            select: {
                id: true,
                action: true,
                details: true,
                createdAt: true
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
ProfileRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], ProfileRepository);

//# sourceMappingURL=profile.repository.js.map