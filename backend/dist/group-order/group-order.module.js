"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "GroupOrderModule", {
    enumerable: true,
    get: function() {
        return GroupOrderModule;
    }
});
const _common = require("@nestjs/common");
const _prismamodule = require("../prisma/prisma.module");
const _tablesmodule = require("../tables/tables.module");
const _waitermodule = require("../waiter/waiter.module");
const _statusmodule = require("../status/status.module");
const _groupordergateway = require("./group-order.gateway");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
let GroupOrderModule = class GroupOrderModule {
};
GroupOrderModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _prismamodule.PrismaModule,
            _tablesmodule.TablesModule,
            _waitermodule.WaiterModule,
            _statusmodule.StatusModule
        ],
        providers: [
            _groupordergateway.GroupOrderGateway
        ]
    })
], GroupOrderModule);

//# sourceMappingURL=group-order.module.js.map