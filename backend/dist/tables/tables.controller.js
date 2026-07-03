"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TablesController", {
    enumerable: true,
    get: function() {
        return TablesController;
    }
});
const _common = require("@nestjs/common");
const _jwtguard = require("../auth/guards/jwt.guard");
const _createtabledto = require("./dto/create-table.dto");
const _updateqrdto = require("./dto/update-qr.dto");
const _tablesservice = require("./tables.service");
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
let TablesController = class TablesController {
    // GET /api/v1/tables
    findAll() {
        return this.tablesService.findAll();
    }
    // GET /api/v1/tables/waiter-status
    // Returns every QR-enabled table with its live status (Table Overview).
    findWaiterStatus() {
        return this.tablesService.findWaiterStatus();
    }
    // GET /api/v1/tables/live-ops
    // Returns all tables with full per-item statuses and payment state for the manager view.
    findLiveOpsStatus() {
        return this.tablesService.findLiveOpsStatus();
    }
    // GET /api/v1/tables/my-tables
    // Returns only the tables assigned to the authenticated waiter (My Orders view).
    findMyTables(req) {
        return this.tablesService.findMyTables(req.user.sub);
    }
    // GET /api/v1/tables/completed?date=YYYY-MM-DD
    // Returns completed orders for the authenticated waiter on a given day
    // (defaults to today) — powers the Completed tab's date picker.
    findCompleted(req, date) {
        return this.tablesService.findCompletedForWaiter(req.user.sub, date);
    }
    // POST /api/v1/tables
    create(dto) {
        return this.tablesService.create(dto);
    }
    // PATCH /api/v1/tables/:id/qr
    updateQr(id, dto) {
        return this.tablesService.updateQr(id, dto);
    }
    // DELETE /api/v1/tables/:id
    deactivate(id) {
        return this.tablesService.deactivate(id);
    }
    // PATCH /api/v1/tables/items/:id/serve
    // Waiter confirms delivery of a single item.
    markItemServed(id) {
        return this.tablesService.markItemServed(id);
    }
    // PATCH /api/v1/tables/:tableNumber/serve
    // Waiter confirms delivery — marks all READY items on the table as SERVED.
    markServed(tableNumber) {
        return this.tablesService.markTableServed(tableNumber);
    }
    // DELETE /api/v1/tables/:tableNumber/session
    // Manager removes an empty (SEATED, no orders) session to reset table to AVAILABLE.
    clearSeatedTable(tableNumber) {
        return this.tablesService.clearSeatedTable(tableNumber);
    }
    constructor(tablesService){
        this.tablesService = tablesService;
    }
};
_ts_decorate([
    (0, _common.Get)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], TablesController.prototype, "findAll", null);
_ts_decorate([
    (0, _common.Get)('waiter-status'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], TablesController.prototype, "findWaiterStatus", null);
_ts_decorate([
    (0, _common.Get)('live-ops'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], TablesController.prototype, "findLiveOpsStatus", null);
_ts_decorate([
    (0, _common.Get)('my-tables'),
    _ts_param(0, (0, _common.Req)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], TablesController.prototype, "findMyTables", null);
_ts_decorate([
    (0, _common.Get)('completed'),
    _ts_param(0, (0, _common.Req)()),
    _ts_param(1, (0, _common.Query)('date')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], TablesController.prototype, "findCompleted", null);
_ts_decorate([
    (0, _common.Post)(),
    _ts_param(0, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _createtabledto.CreateTableDto === "undefined" ? Object : _createtabledto.CreateTableDto
    ]),
    _ts_metadata("design:returntype", void 0)
], TablesController.prototype, "create", null);
_ts_decorate([
    (0, _common.Patch)(':id/qr'),
    _ts_param(0, (0, _common.Param)('id', _common.ParseIntPipe)),
    _ts_param(1, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number,
        typeof _updateqrdto.UpdateQrDto === "undefined" ? Object : _updateqrdto.UpdateQrDto
    ]),
    _ts_metadata("design:returntype", void 0)
], TablesController.prototype, "updateQr", null);
_ts_decorate([
    (0, _common.Delete)(':id'),
    _ts_param(0, (0, _common.Param)('id', _common.ParseIntPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number
    ]),
    _ts_metadata("design:returntype", void 0)
], TablesController.prototype, "deactivate", null);
_ts_decorate([
    (0, _common.Patch)('items/:id/serve'),
    (0, _common.HttpCode)(200),
    _ts_param(0, (0, _common.Param)('id', _common.ParseIntPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Number
    ]),
    _ts_metadata("design:returntype", void 0)
], TablesController.prototype, "markItemServed", null);
_ts_decorate([
    (0, _common.Patch)(':tableNumber/serve'),
    (0, _common.HttpCode)(200),
    _ts_param(0, (0, _common.Param)('tableNumber')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], TablesController.prototype, "markServed", null);
_ts_decorate([
    (0, _common.Delete)(':tableNumber/session'),
    (0, _common.HttpCode)(200),
    _ts_param(0, (0, _common.Param)('tableNumber')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], TablesController.prototype, "clearSeatedTable", null);
TablesController = _ts_decorate([
    (0, _common.UseGuards)(_jwtguard.JwtGuard),
    (0, _common.Controller)('tables'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _tablesservice.TablesService === "undefined" ? Object : _tablesservice.TablesService
    ])
], TablesController);

//# sourceMappingURL=tables.controller.js.map