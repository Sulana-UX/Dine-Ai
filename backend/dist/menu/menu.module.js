"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "MenuModule", {
    enumerable: true,
    get: function() {
        return MenuModule;
    }
});
const _common = require("@nestjs/common");
const _authmodule = require("../auth/auth.module");
const _menucontroller = require("./menu.controller");
const _menugateway = require("./menu.gateway");
const _menuservice = require("./menu.service");
const _menurepository = require("./menu.repository");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
let MenuModule = class MenuModule {
};
MenuModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _authmodule.AuthModule
        ],
        controllers: [
            _menucontroller.MenuController
        ],
        providers: [
            _menuservice.MenuService,
            _menurepository.MenuRepository,
            _menugateway.MenuGateway
        ],
        exports: [
            _menuservice.MenuService
        ]
    })
], MenuModule);

//# sourceMappingURL=menu.module.js.map