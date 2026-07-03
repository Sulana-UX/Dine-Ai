"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TablesModule", {
    enumerable: true,
    get: function() {
        return TablesModule;
    }
});
const _common = require("@nestjs/common");
const _authmodule = require("../auth/auth.module");
const _waitermodule = require("../waiter/waiter.module");
const _ordereventsmodule = require("../orders/services/order-events.module");
const _statusmodule = require("../status/status.module");
const _waiterassignmentmodule = require("./waiter-assignment.module");
const _tablescontroller = require("./tables.controller");
const _tablesservice = require("./tables.service");
const _tablesrepository = require("./tables.repository");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
let TablesModule = class TablesModule {
};
TablesModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _authmodule.AuthModule,
            _waitermodule.WaiterModule,
            _ordereventsmodule.OrderEventsModule,
            _statusmodule.StatusModule,
            _waiterassignmentmodule.WaiterAssignmentModule
        ],
        controllers: [
            _tablescontroller.TablesController
        ],
        providers: [
            _tablesservice.TablesService,
            _tablesrepository.TablesRepository
        ],
        exports: [
            _waiterassignmentmodule.WaiterAssignmentModule
        ]
    })
], TablesModule);

//# sourceMappingURL=tables.module.js.map