"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "MenuRepository", {
    enumerable: true,
    get: function() {
        return MenuRepository;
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
let MenuRepository = class MenuRepository {
    async findPublic() {
        return this.prisma.db.menuItem.findMany({
            where: {
                isDeleted: false
            },
            orderBy: [
                {
                    category: 'asc'
                },
                {
                    id: 'asc'
                }
            ]
        });
    }
    async findAll() {
        return this.prisma.db.menuItem.findMany({
            where: {
                isDeleted: false
            },
            orderBy: {
                id: 'desc'
            }
        });
    }
    async findById(id) {
        return this.prisma.db.menuItem.findUnique({
            where: {
                id
            },
            select: {
                id: true,
                isDeleted: true
            }
        });
    }
    async findByIdWithDetails(id) {
        return this.prisma.db.menuItem.findUnique({
            where: {
                id
            }
        });
    }
    async create(dto) {
        return this.prisma.db.menuItem.create({
            data: {
                name: dto.name,
                description: dto.description,
                price: dto.price,
                category: dto.category,
                estimatedPrepTime: dto.estimatedPrepTime,
                imageUrl: dto.imageUrl,
                aiTags: dto.aiTags ?? [],
                timeSlots: dto.timeSlots ?? [],
                weatherTags: dto.weatherTags ?? [],
                isAvailable: dto.isAvailable ?? true
            }
        });
    }
    async update(id, dto) {
        return this.prisma.db.menuItem.update({
            where: {
                id
            },
            data: {
                ...dto.name !== undefined && {
                    name: dto.name
                },
                ...dto.description !== undefined && {
                    description: dto.description
                },
                ...dto.price !== undefined && {
                    price: dto.price
                },
                ...dto.category !== undefined && {
                    category: dto.category
                },
                ...dto.estimatedPrepTime !== undefined && {
                    estimatedPrepTime: dto.estimatedPrepTime
                },
                ...dto.imageUrl !== undefined && {
                    imageUrl: dto.imageUrl
                },
                ...dto.aiTags !== undefined && {
                    aiTags: dto.aiTags
                },
                ...dto.timeSlots !== undefined && {
                    timeSlots: dto.timeSlots
                },
                ...dto.weatherTags !== undefined && {
                    weatherTags: dto.weatherTags
                },
                ...dto.isAvailable !== undefined && {
                    isAvailable: dto.isAvailable
                }
            }
        });
    }
    async softDelete(id) {
        return this.prisma.db.menuItem.update({
            where: {
                id
            },
            data: {
                isDeleted: true
            }
        });
    }
    async updateAvailability(id, isAvailable) {
        return this.prisma.db.menuItem.update({
            where: {
                id
            },
            data: {
                isAvailable
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
MenuRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], MenuRepository);

//# sourceMappingURL=menu.repository.js.map