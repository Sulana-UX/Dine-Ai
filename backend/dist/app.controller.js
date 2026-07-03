"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "AppController", {
    enumerable: true,
    get: function() {
        return AppController;
    }
});
const _common = require("@nestjs/common");
const _menuservice = require("./menu/menu.service");
const _prismaservice = require("./prisma/prisma.service");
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
let AppController = class AppController {
    // GET /api/v1/public/menu — no auth, customer PWA
    getPublicMenu() {
        return this.menuService.findPublic();
    }
    // GET /api/v1/public/guest-history?token=<uuid>
    // Returns the names of items the guest has ordered in any past session.
    // Used by the recommendation engine to personalise AI picks.
    async getGuestHistory(token) {
        if (!token) return [];
        const rows = await this.prisma.db.orderItem.findMany({
            where: {
                guestToken: token
            },
            select: {
                quantity: true,
                MenuItem: {
                    select: {
                        name: true,
                        category: true
                    }
                }
            },
            orderBy: {
                id: 'desc'
            },
            take: 30
        });
        return rows.map((r)=>({
                name: r.MenuItem.name,
                category: r.MenuItem.category,
                quantity: r.quantity
            }));
    }
    constructor(menuService, prisma){
        this.menuService = menuService;
        this.prisma = prisma;
    }
};
_ts_decorate([
    (0, _common.Get)('public/menu'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "getPublicMenu", null);
_ts_decorate([
    (0, _common.Get)('public/guest-history'),
    _ts_param(0, (0, _common.Query)('token')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], AppController.prototype, "getGuestHistory", null);
AppController = _ts_decorate([
    (0, _common.Controller)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _menuservice.MenuService === "undefined" ? Object : _menuservice.MenuService,
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], AppController);

//# sourceMappingURL=app.controller.js.map