"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "MenuController", {
    enumerable: true,
    get: function() {
        return MenuController;
    }
});
const _common = require("@nestjs/common");
const _platformexpress = require("@nestjs/platform-express");
const _multer = require("multer");
const _jwtguard = require("../auth/guards/jwt.guard");
const _createmenuitemdto = require("./dto/create-menu-item.dto");
const _generatetagsdto = require("./dto/generate-tags.dto");
const _updateavailabilitydto = require("./dto/update-availability.dto");
const _updatemenuitemdto = require("./dto/update-menu-item.dto");
const _menuservice = require("./menu.service");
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
let MenuController = class MenuController {
    // ── Static sub-routes first (must come before /:id routes) ─────────────────
    // GET /api/v1/menu/public — no auth, customer-facing
    findPublic() {
        return this.menuService.findPublic();
    }
    // POST /api/v1/menu/ai-tags
    generateAiTags(dto) {
        return this.menuService.generateAiTags(dto);
    }
    // POST /api/v1/menu/upload
    uploadImage(file) {
        if (!file) throw new _common.BadRequestException('No file provided.');
        return this.menuService.uploadImage(file);
    }
    // ── Collection routes ───────────────────────────────────────────────────────
    // GET /api/v1/menu
    findAll() {
        return this.menuService.findAll();
    }
    // POST /api/v1/menu
    create(dto) {
        return this.menuService.create(dto);
    }
    // ── Item routes ─────────────────────────────────────────────────────────────
    // PATCH /api/v1/menu/:id
    update(id, dto) {
        return this.menuService.update(id, dto);
    }
    // DELETE /api/v1/menu/:id
    remove(id) {
        return this.menuService.remove(id);
    }
    // PATCH /api/v1/menu/:id/availability
    updateAvailability(id, dto) {
        return this.menuService.updateAvailability(id, dto);
    }
    // POST /api/v1/menu/:id/refine
    refineItemTags(id) {
        return this.menuService.refineItemTags(id);
    }
    constructor(menuService){
        this.menuService = menuService;
    }
};
_ts_decorate([
    (0, _common.Get)('public'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], MenuController.prototype, "findPublic", null);
_ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Post)('ai-tags'),
    _ts_param(0, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _generatetagsdto.GenerateTagsDto === "undefined" ? Object : _generatetagsdto.GenerateTagsDto
    ]),
    _ts_metadata("design:returntype", void 0)
], MenuController.prototype, "generateAiTags", null);
_ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Post)('upload'),
    (0, _common.UseInterceptors)((0, _platformexpress.FileInterceptor)('file', {
        storage: (0, _multer.memoryStorage)(),
        limits: {
            fileSize: 10 * 1024 * 1024
        },
        fileFilter: (_, file, cb)=>{
            if (file.mimetype.startsWith('image/')) {
                cb(null, true);
            } else {
                cb(new _common.BadRequestException('Only image files are accepted.'), false);
            }
        }
    })),
    _ts_param(0, (0, _common.UploadedFile)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof Express === "undefined" || typeof Express.Multer === "undefined" || typeof Express.Multer.File === "undefined" ? Object : Express.Multer.File
    ]),
    _ts_metadata("design:returntype", void 0)
], MenuController.prototype, "uploadImage", null);
_ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Get)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], MenuController.prototype, "findAll", null);
_ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Post)(),
    _ts_param(0, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _createmenuitemdto.CreateMenuItemDto === "undefined" ? Object : _createmenuitemdto.CreateMenuItemDto
    ]),
    _ts_metadata("design:returntype", void 0)
], MenuController.prototype, "create", null);
_ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Patch)(':id'),
    _ts_param(0, (0, _common.Param)('id', _common.ParseIntPipe)),
    _ts_param(1, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number,
        typeof _updatemenuitemdto.UpdateMenuItemDto === "undefined" ? Object : _updatemenuitemdto.UpdateMenuItemDto
    ]),
    _ts_metadata("design:returntype", void 0)
], MenuController.prototype, "update", null);
_ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Delete)(':id'),
    _ts_param(0, (0, _common.Param)('id', _common.ParseIntPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number
    ]),
    _ts_metadata("design:returntype", void 0)
], MenuController.prototype, "remove", null);
_ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Patch)(':id/availability'),
    _ts_param(0, (0, _common.Param)('id', _common.ParseIntPipe)),
    _ts_param(1, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number,
        typeof _updateavailabilitydto.UpdateAvailabilityDto === "undefined" ? Object : _updateavailabilitydto.UpdateAvailabilityDto
    ]),
    _ts_metadata("design:returntype", void 0)
], MenuController.prototype, "updateAvailability", null);
_ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Post)(':id/refine'),
    _ts_param(0, (0, _common.Param)('id', _common.ParseIntPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number
    ]),
    _ts_metadata("design:returntype", void 0)
], MenuController.prototype, "refineItemTags", null);
MenuController = _ts_decorate([
    (0, _common.Controller)('menu'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _menuservice.MenuService === "undefined" ? Object : _menuservice.MenuService
    ])
], MenuController);

//# sourceMappingURL=menu.controller.js.map