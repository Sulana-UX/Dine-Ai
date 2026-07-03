"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "AppModule", {
    enumerable: true,
    get: function() {
        return AppModule;
    }
});
const _common = require("@nestjs/common");
const _config = require("@nestjs/config");
const _schedule = require("@nestjs/schedule");
const _appcontroller = require("./app.controller");
const _prismamodule = require("./prisma/prisma.module");
const _authmodule = require("./auth/auth.module");
const _menumodule = require("./menu/menu.module");
const _tablesmodule = require("./tables/tables.module");
const _mailmodule = require("./mail/mail.module");
const _auditlogmodule = require("./audit-log/audit-log.module");
const _staffmodule = require("./staff/staff.module");
const _statusmodule = require("./status/status.module");
const _profilemodule = require("./profile/profile.module");
const _ordersmodule = require("./orders/orders.module");
const _groupordermodule = require("./group-order/group-order.module");
const _waitermodule = require("./waiter/waiter.module");
const _storesettingsmodule = require("./store-settings/store-settings.module");
const _paymentsmodule = require("./payments/payments.module");
const _feedbackmodule = require("./feedback/feedback.module");
const _forecastmodule = require("./forecast/forecast.module");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
let AppModule = class AppModule {
};
AppModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _config.ConfigModule.forRoot({
                isGlobal: true
            }),
            _schedule.ScheduleModule.forRoot(),
            _prismamodule.PrismaModule,
            _authmodule.AuthModule,
            _mailmodule.MailModule,
            _auditlogmodule.AuditLogModule,
            _menumodule.MenuModule,
            _tablesmodule.TablesModule,
            _staffmodule.StaffModule,
            _statusmodule.StatusModule,
            _profilemodule.ProfileModule,
            _ordersmodule.OrdersModule,
            _groupordermodule.GroupOrderModule,
            _waitermodule.WaiterModule,
            _storesettingsmodule.StoreSettingsModule,
            _paymentsmodule.PaymentsModule,
            _feedbackmodule.FeedbackModule,
            _forecastmodule.ForecastModule
        ],
        controllers: [
            _appcontroller.AppController
        ],
        providers: []
    })
], AppModule);

//# sourceMappingURL=app.module.js.map