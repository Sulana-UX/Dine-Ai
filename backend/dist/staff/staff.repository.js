"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "StaffRepository", {
    enumerable: true,
    get: function() {
        return StaffRepository;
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
let StaffRepository = class StaffRepository {
    async findAll() {
        return this.prisma.db.user.findMany({
            where: {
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
                isSuspended: true,
                currentQueueTime: true,
                createdAt: true
            },
            orderBy: {
                name: 'asc'
            }
        });
    }
    async findByEmail(email) {
        return this.prisma.db.user.findUnique({
            where: {
                email
            },
            select: {
                id: true,
                isDeleted: true
            }
        });
    }
    async findById(id) {
        return this.prisma.db.user.findUnique({
            where: {
                id
            },
            select: {
                id: true,
                isDeleted: true
            }
        });
    }
    async create(data) {
        return this.prisma.db.user.create({
            data: {
                name: data.name,
                email: data.email,
                passwordHash: data.passwordHash,
                role: data.role,
                phone: data.phone,
                kitchenSection: data.kitchenSection
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true
            }
        });
    }
    async reactivate(id, data) {
        return this.prisma.db.user.update({
            where: {
                id
            },
            data: {
                name: data.name,
                role: data.role,
                phone: data.phone ?? null,
                kitchenSection: data.kitchenSection ?? null,
                passwordHash: data.passwordHash,
                isDeleted: false,
                isSuspended: false,
                isOnline: false
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true
            }
        });
    }
    async update(id, data) {
        return this.prisma.db.user.update({
            where: {
                id
            },
            data: {
                ...data.name !== undefined && {
                    name: data.name
                },
                ...data.role !== undefined && {
                    role: data.role
                },
                ...data.phone !== undefined && {
                    phone: data.phone
                },
                ...data.kitchenSection !== undefined && {
                    kitchenSection: data.kitchenSection
                },
                ...data.isOnline !== undefined && {
                    isOnline: data.isOnline
                }
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isOnline: true,
                isSuspended: true,
                kitchenSection: true
            }
        });
    }
    async suspend(id) {
        return this.prisma.db.user.update({
            where: {
                id
            },
            data: {
                isSuspended: true,
                isOnline: false
            },
            select: {
                id: true,
                name: true,
                isSuspended: true
            }
        });
    }
    async restore(id) {
        return this.prisma.db.user.update({
            where: {
                id
            },
            data: {
                isSuspended: false
            },
            select: {
                id: true,
                name: true,
                isSuspended: true
            }
        });
    }
    async softDelete(id) {
        return this.prisma.db.user.update({
            where: {
                id
            },
            data: {
                isDeleted: true,
                isOnline: false
            },
            select: {
                id: true,
                email: true,
                isDeleted: true
            }
        });
    }
    async findAllChefsWithName() {
        return this.prisma.db.user.findMany({
            where: {
                role: 'CHEF',
                isDeleted: false
            },
            select: {
                id: true,
                name: true
            }
        });
    }
    async findCompletedItemsToday(chefId, startOfDay) {
        return this.prisma.db.orderItem.findMany({
            where: {
                assignedChefId: chefId,
                status: {
                    in: [
                        'READY',
                        'SERVED'
                    ]
                },
                readyAt: {
                    not: null,
                    gte: startOfDay
                }
            },
            select: {
                readyAt: true,
                Order: {
                    select: {
                        createdAt: true
                    }
                }
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
StaffRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], StaffRepository);

//# sourceMappingURL=staff.repository.js.map