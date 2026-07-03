"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ProfileModule", {
    enumerable: true,
    get: function() {
        return ProfileModule;
    }
});
const _common = require("@nestjs/common");
const _authmodule = require("../auth/auth.module");
const _profilecontroller = require("./profile.controller");
const _profileservice = require("./profile.service");
const _profilerepository = require("./profile.repository");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
let ProfileModule = class ProfileModule {
};
ProfileModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _authmodule.AuthModule
        ],
        controllers: [
            _profilecontroller.ProfileController
        ],
        providers: [
            _profileservice.ProfileService,
            _profilerepository.ProfileRepository
        ]
    })
], ProfileModule);

//# sourceMappingURL=profile.module.js.map