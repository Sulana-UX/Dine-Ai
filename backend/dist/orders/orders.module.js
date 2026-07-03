"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "OrdersModule", {
    enumerable: true,
    get: function() {
        return OrdersModule;
    }
});
const _common = require("@nestjs/common");
const _authmodule = require("../auth/auth.module");
const _statusmodule = require("../status/status.module");
const _tablesmodule = require("../tables/tables.module");
const _waitermodule = require("../waiter/waiter.module");
const _orderscontroller = require("./orders.controller");
const _ordersgateway = require("./orders.gateway");
const _ordersservice = require("./orders.service");
const _ordersrepository = require("./orders.repository");
const _kdsgateway = require("./kds.gateway");
const _ordereventsmodule = require("./services/order-events.module");
const _etacalculatorservice = require("./services/eta-calculator.service");
const _etacalculatorrepository = require("./services/eta-calculator.repository");
const _chefroutingservice = require("./services/chef-routing.service");
const _chefroutingrepository = require("./services/chef-routing.repository");
const _queuemanagerservice = require("./services/queue-manager.service");
const _queuemanagerrepository = require("./services/queue-manager.repository");
const _performanceservice = require("./services/performance.service");
const _performancerepository = require("./services/performance.repository");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
let OrdersModule = class OrdersModule {
};
OrdersModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _authmodule.AuthModule,
            _statusmodule.StatusModule,
            _tablesmodule.TablesModule,
            _waitermodule.WaiterModule,
            _ordereventsmodule.OrderEventsModule
        ],
        controllers: [
            _orderscontroller.OrdersController
        ],
        providers: [
            _ordersservice.OrdersService,
            _ordersrepository.OrdersRepository,
            _ordersgateway.OrdersGateway,
            _kdsgateway.KdsGateway,
            _etacalculatorservice.EtaCalculatorService,
            _etacalculatorrepository.EtaCalculatorRepository,
            _chefroutingservice.ChefRoutingService,
            _chefroutingrepository.ChefRoutingRepository,
            _queuemanagerservice.QueueManagerService,
            _queuemanagerrepository.QueueManagerRepository,
            _performanceservice.PerformanceService,
            _performancerepository.PerformanceRepository
        ],
        exports: [
            _ordersservice.OrdersService,
            _ordereventsmodule.OrderEventsModule
        ]
    })
], OrdersModule);

//# sourceMappingURL=orders.module.js.map