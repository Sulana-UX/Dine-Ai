"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "WaiterGateway", {
    enumerable: true,
    get: function() {
        return WaiterGateway;
    }
});
const _common = require("@nestjs/common");
const _websockets = require("@nestjs/websockets");
const _jwt = require("@nestjs/jwt");
const _socketio = require("socket.io");
const _prismaservice = require("../prisma/prisma.service");
const _waiterassignmentservice = require("../tables/waiter-assignment.service");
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
let WaiterGateway = class WaiterGateway {
    afterInit(server) {
        this.groupNamespace = server.server.of('/group');
    }
    /** Verify JWT on connect and join the waiter's private room. */ handleConnection(socket) {
        const token = socket.handshake.auth?.token;
        if (!token) {
            socket.disconnect();
            return;
        }
        try {
            const payload = this.jwtService.verify(token);
            void socket.join(`waiter:${payload.sub}`);
            this.logger.log(`Waiter #${payload.sub} connected [${socket.id}]`);
            // Any table seated while every waiter was offline was left unassigned
            // with nothing to retry it — hand those over to this waiter now.
            void this.waiterAssignment.backfillUnassignedSessions(payload.sub).then((count)=>{
                if (count > 0) this.notifyAll();
            }).catch((err)=>this.logger.warn(`backfillUnassignedSessions failed for waiter #${payload.sub}: ${err instanceof Error ? err.message : String(err)}`));
        } catch  {
            socket.disconnect();
        }
    }
    /** Trigger an immediate data refresh on all connected waiter clients. */ notifyAll() {
        this.server.emit('waiter:refresh');
    }
    /** Alert waiters that an item on a specific table is ready to serve. */ notifyItemReady(tableNumber) {
        this.server.emit('waiter:item_ready', {
            tableNumber
        });
    }
    /**
   * Push an incoming-call notification ONLY to the assigned waiter.
   * Falls back to all connected waiters if no one has been assigned yet.
   */ async broadcastCall(tableNumber) {
        this.logger.log(`Incoming call from table ${tableNumber}`);
        const rows = await this.prisma.db.$queryRaw`
      SELECT "assignedWaiterIds" FROM "TableSession"
      WHERE "tableNumber" = ${tableNumber} AND status = 'ACTIVE'
      ORDER BY "createdAt" DESC
      LIMIT 1
    `;
        const assignedIds = rows[0]?.assignedWaiterIds ?? [];
        if (assignedIds.length === 0) {
            this.server.emit('waiter:incoming_call', {
                tableNumber
            });
            return;
        }
        for (const id of assignedIds){
            this.server.to(`waiter:${id}`).emit('waiter:incoming_call', {
                tableNumber
            });
        }
    }
    /** Notify the assigned waiter(s) that a table wants to pay at counter. */ async broadcastBillRequest(tableNumber, orderId, paymentId, amount) {
        const rows = await this.prisma.db.$queryRaw`
      SELECT "assignedWaiterIds" FROM "TableSession"
      WHERE "tableNumber" = ${tableNumber} AND status = 'ACTIVE'
      ORDER BY "createdAt" DESC
      LIMIT 1
    `;
        const assignedIds = rows[0]?.assignedWaiterIds ?? [];
        const payload = {
            tableNumber,
            orderId,
            paymentId,
            amount: amount.toString()
        };
        if (assignedIds.length === 0) {
            this.server.emit('waiter:bill_requested', payload);
        } else {
            for (const id of assignedIds){
                this.server.to(`waiter:${id}`).emit('waiter:bill_requested', payload);
            }
        }
        this.logger.log(`Bill request from table ${tableNumber} · order #${orderId} · payment #${paymentId}`);
    }
    /** Waiter answers the call — notify the customer's table room. */ handleRespondCall(payload, socket) {
        this.logger.log(`Waiter ${socket.id} answered call from table ${payload.tableNumber}`);
        this.groupNamespace?.to(`table:${payload.tableNumber}`).emit('group:waiter_coming', {
            tableNumber: payload.tableNumber
        });
    }
    constructor(jwtService, prisma, waiterAssignment){
        this.jwtService = jwtService;
        this.prisma = prisma;
        this.waiterAssignment = waiterAssignment;
        this.logger = new _common.Logger(WaiterGateway.name);
        this.groupNamespace = null;
    }
};
_ts_decorate([
    (0, _websockets.WebSocketServer)(),
    _ts_metadata("design:type", typeof _socketio.Server === "undefined" ? Object : _socketio.Server)
], WaiterGateway.prototype, "server", void 0);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('waiter:respond_call'),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_param(1, (0, _websockets.ConnectedSocket)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object,
        typeof _socketio.Socket === "undefined" ? Object : _socketio.Socket
    ]),
    _ts_metadata("design:returntype", void 0)
], WaiterGateway.prototype, "handleRespondCall", null);
WaiterGateway = _ts_decorate([
    (0, _common.Injectable)(),
    (0, _websockets.WebSocketGateway)({
        namespace: '/waiter',
        cors: {
            origin: (process.env.FRONTEND_URL ?? 'http://localhost:3000').split(',').map((s)=>s.trim()),
            credentials: true
        }
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _jwt.JwtService === "undefined" ? Object : _jwt.JwtService,
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _waiterassignmentservice.WaiterAssignmentService === "undefined" ? Object : _waiterassignmentservice.WaiterAssignmentService
    ])
], WaiterGateway);

//# sourceMappingURL=waiter.gateway.js.map