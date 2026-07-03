"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "MenuService", {
    enumerable: true,
    get: function() {
        return MenuService;
    }
});
const _common = require("@nestjs/common");
const _config = require("@nestjs/config");
const _cloudinary = require("cloudinary");
const _menurepository = require("./menu.repository");
const _menugateway = require("./menu.gateway");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let MenuService = class MenuService {
    // ── CRUD ───────────────────────────────────────────────────────────────────
    async findPublic() {
        return this.menuRepo.findPublic();
    }
    async findAll() {
        return this.menuRepo.findAll();
    }
    async create(dto) {
        try {
            const item = await this.menuRepo.create(dto);
            this.gateway.emit('CREATED', item);
            return item;
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            console.error('[MenuService.create] Prisma error:', message);
            throw new _common.InternalServerErrorException(`Failed to create menu item: ${message}`);
        }
    }
    async update(id, dto) {
        await this.assertExists(id);
        const item = await this.menuRepo.update(id, dto);
        this.gateway.emit('UPDATED', item);
        return item;
    }
    async remove(id) {
        await this.assertExists(id);
        const item = await this.menuRepo.softDelete(id);
        this.gateway.emit('DELETED', item);
        return item;
    }
    async updateAvailability(id, dto) {
        await this.assertExists(id);
        const item = await this.menuRepo.updateAvailability(id, dto.isAvailable);
        this.gateway.emit('AVAILABILITY_CHANGED', item);
        return item;
    }
    // ── AI tag generation ──────────────────────────────────────────────────────
    async generateAiTags(dto) {
        try {
            const res = await fetch(`${this.aiServiceUrl}/generate-tags`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(dto),
                signal: AbortSignal.timeout(15_000)
            });
            if (!res.ok) {
                const detail = await res.text();
                throw new Error(`AI service responded ${res.status}: ${detail}`);
            }
            return res.json();
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            throw new _common.InternalServerErrorException(`AI tag generation failed: ${message}`);
        }
    }
    async refineItemTags(id) {
        const item = await this.menuRepo.findByIdWithDetails(id);
        if (!item) throw new _common.NotFoundException(`Menu item #${id} not found.`);
        return this.generateAiTags({
            name: item.name,
            description: item.description ?? '',
            category: item.category
        });
    }
    // ── Cloudinary image upload ────────────────────────────────────────────────
    async uploadImage(file) {
        try {
            const dataUri = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
            const result = await _cloudinary.v2.uploader.upload(dataUri, {
                folder: 'dineai/menu',
                resource_type: 'image',
                transformation: [
                    {
                        width: 800,
                        crop: 'limit',
                        quality: 'auto:good'
                    }
                ]
            });
            return {
                imageUrl: result.secure_url
            };
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            throw new _common.InternalServerErrorException(`Image upload failed: ${message}`);
        }
    }
    // ── Private helpers ────────────────────────────────────────────────────────
    async assertExists(id) {
        const item = await this.menuRepo.findById(id);
        if (!item || item.isDeleted) {
            throw new _common.NotFoundException(`Menu item #${id} not found.`);
        }
    }
    constructor(menuRepo, config, gateway){
        this.menuRepo = menuRepo;
        this.config = config;
        this.gateway = gateway;
        this.aiServiceUrl = config.get('AI_SERVICE_URL', 'http://localhost:8000');
        _cloudinary.v2.config({
            cloud_name: config.get('CLOUDINARY_CLOUD_NAME'),
            api_key: config.get('CLOUDINARY_API_KEY'),
            api_secret: config.get('CLOUDINARY_API_SECRET')
        });
    }
};
MenuService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _menurepository.MenuRepository === "undefined" ? Object : _menurepository.MenuRepository,
        typeof _config.ConfigService === "undefined" ? Object : _config.ConfigService,
        typeof _menugateway.MenuGateway === "undefined" ? Object : _menugateway.MenuGateway
    ])
], MenuService);

//# sourceMappingURL=menu.service.js.map