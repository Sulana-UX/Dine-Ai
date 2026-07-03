"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "KdsGateway", {
    enumerable: true,
    get: function() {
        return KdsGateway;
    }
});
const _websockets = require("@nestjs/websockets");
const _common = require("@nestjs/common");
const _socketio = require("socket.io");
const _prismaservice = require("../prisma/prisma.service");
const _ordersservice = require("./orders.service");
const _ordereventsservice = require("./services/order-events.service");
const _queuemanagerservice = require("./services/queue-manager.service");
const _performanceservice = require("./services/performance.service");
const _kdstransitiondto = require("./dto/kds-transition.dto");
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
let KdsGateway = class KdsGateway {
    handleConnection(socket) {
        this.logger.log(`[/kds] connected: ${socket.id}`);
    }
    async handleDisconnect(socket) {
        const chefId = this.socketChefMap.get(socket.id);
        this.socketChefMap.delete(socket.id);
        if (chefId !== undefined) {
            // Only go offline if this chef has no remaining KDS sockets open
            const stillActive = [
                ...this.socketChefMap.values()
            ].some((id)=>id === chefId);
            if (!stillActive) {
                try {
                    await this.prisma.db.user.update({
                        where: {
                            id: chefId
                        },
                        data: {
                            isOnline: false
                        }
                    });
                    this.logger.log(`Chef #${chefId} went OFFLINE (socket ${socket.id} closed)`);
                } catch (err) {
                    // DB may be transiently unreachable — log and continue; the chef's online
                    // flag will self-correct on the next successful DB interaction.
                    this.logger.warn(`Chef #${chefId} offline update failed: ${err instanceof Error ? err.message : String(err)}`);
                }
            }
        } else {
            this.logger.log(`[/kds] disconnected: ${socket.id}`);
        }
    }
    // ── Chef joins their personal queue room ────────────────────────────────────
    async handleChefJoin(payload, socket) {
        const room = `chef:${payload.chefId}`;
        await socket.join(room);
        // Mark chef as online so order routing can find them
        this.socketChefMap.set(socket.id, payload.chefId);
        await this.prisma.db.user.update({
            where: {
                id: payload.chefId
            },
            data: {
                isOnline: true
            }
        });
        // Assign any PENDING items that were placed before this chef came online
        try {
            const rerouted = await this.ordersService.rerouteOrphanedItems(payload.chefId);
            if (rerouted.length > 0) {
                this.logger.log(`Chef #${payload.chefId} online — re-routed ${rerouted.length} orphaned order(s): [${rerouted.join(', ')}]`);
            }
        } catch (err) {
            this.logger.error(`rerouteOrphanedItems failed for Chef #${payload.chefId}: ${err instanceof Error ? err.message : String(err)}`);
        }
        const queue = await this.queueManager.getChefQueue(payload.chefId);
        socket.emit('queue:snapshot', queue);
        this.logger.log(`Chef #${payload.chefId} joined KDS room ${room} → ONLINE`);
    }
    // ── Chef transitions an item status (PENDING→QUEUED→COOKING→READY→SERVED) ──
    async handleItemTransition(payload, socket) {
        try {
            const result = await this.ordersService.transitionItemStatus(payload.itemId, payload.toStatus);
            // Notify the chef's room with updated queue info
            this.server.to(`chef:${result.chefId}`).emit('item:status_changed', {
                itemId: result.itemId,
                status: result.newStatus,
                chefQueueTime: result.newQueueTime
            });
            // Push status change to the customer tracking room on /menu namespace
            this.orderEventsService.emitItemUpdate(result.orderId, result.itemId, result.newStatus);
            // Broadcast kitchen load update to all connected managers
            this.server.emit('kitchen:load_update', {
                chefId: result.chefId,
                queueTime: result.newQueueTime
            });
        } catch (err) {
            this.emitError(socket, err);
        }
    }
    // ── Chef goes on break — stop receiving new order routing ───────────────────
    async handleChefBreak(payload) {
        await this.prisma.db.user.update({
            where: {
                id: payload.chefId
            },
            data: {
                isOnline: false
            }
        });
        this.logger.log(`Chef #${payload.chefId} ON BREAK`);
    }
    // ── Chef returns from break — resume routing + claim any orphaned items ──────
    async handleChefResume(payload) {
        await this.prisma.db.user.update({
            where: {
                id: payload.chefId
            },
            data: {
                isOnline: true
            }
        });
        const reroutedOrderIds = await this.ordersService.rerouteOrphanedItems(payload.chefId);
        for (const orderId of reroutedOrderIds){
            const order = await this.prisma.db.order.findUnique({
                where: {
                    id: orderId
                },
                select: {
                    TableSession: {
                        select: {
                            tableNumber: true
                        }
                    }
                }
            });
            void this.broadcastOrderToChefs(orderId, order?.TableSession?.tableNumber ?? 'Unknown');
        }
        this.logger.log(`Chef #${payload.chefId} RESUMED — rerouted ${reroutedOrderIds.length} orphaned order(s)`);
    }
    // ── Toggle express priority flag and rebroadcast sorted queue ───────────────
    async handleSetExpress(payload, socket) {
        try {
            const { chefId, queue } = await this.queueManager.setExpressFlag(payload.itemId, payload.isExpress);
            this.server.to(`chef:${chefId}`).emit('queue:reordered', queue);
        } catch (err) {
            this.emitError(socket, err, 'EXPRESS_FAILED');
        }
    }
    // ── Public: notify a chef's KDS room that one of their items was cancelled ──
    notifyItemCancelledToChef(itemId, chefId) {
        this.server.to(`chef:${chefId}`).emit('item:cancelled', {
            itemId
        });
    }
    notifyItemQuantityUpdated(itemId, chefId, quantity) {
        this.server.to(`chef:${chefId}`).emit('item:quantity_updated', {
            itemId,
            quantity
        });
    }
    // ── Called by OrdersGateway after a new order is placed ─────────────────────
    // Pushes each item to the correct chef's KDS room.
    // Pass `itemIds` to restrict broadcast to specific items (e.g. only new rows on add_to_order).
    async broadcastOrderToChefs(orderId, tableNumber, itemIds) {
        const order = await this.prisma.db.order.findUnique({
            where: {
                id: orderId
            },
            select: {
                createdAt: true
            }
        });
        const items = await this.prisma.db.orderItem.findMany({
            where: {
                orderId,
                ...itemIds ? {
                    id: {
                        in: itemIds
                    }
                } : {}
            },
            select: {
                id: true,
                assignedChefId: true,
                quantity: true,
                notes: true,
                isExpress: true,
                eta: true,
                guestNickname: true,
                MenuItem: {
                    select: {
                        name: true
                    }
                }
            }
        });
        // Collect unique chef IDs and fetch their sections in one query
        const chefIds = [
            ...new Set(items.map((i)=>i.assignedChefId).filter(Boolean))
        ];
        const chefData = await this.prisma.db.user.findMany({
            where: {
                id: {
                    in: chefIds
                }
            },
            select: {
                id: true,
                kitchenSection: true
            }
        });
        const sectionMap = new Map(chefData.map((c)=>[
                c.id,
                c.kitchenSection
            ]));
        // Group items by assigned chef
        const byChef = new Map();
        for (const item of items){
            if (!item.assignedChefId) continue;
            const list = byChef.get(item.assignedChefId) ?? [];
            list.push(item);
            byChef.set(item.assignedChefId, list);
        }
        for (const [chefId, chefItems] of byChef){
            this.server.to(`chef:${chefId}`).emit('queue:new_item', {
                orderId,
                tableNumber,
                orderPlacedAt: order?.createdAt?.toISOString() ?? new Date().toISOString(),
                kitchenSection: sectionMap.get(chefId) ?? null,
                items: chefItems.map((i)=>({
                        id: i.id,
                        menuItemName: i.MenuItem?.name ?? 'Unknown',
                        quantity: i.quantity,
                        notes: i.notes,
                        isExpress: i.isExpress,
                        eta: i.eta?.toISOString() ?? null,
                        status: 'PENDING',
                        guestNickname: i.guestNickname
                    }))
            });
        }
    }
    emitError(socket, err, fallbackCode = 'KDS_ERROR') {
        if (err != null && typeof err === 'object' && 'getResponse' in err) {
            const resp = err.getResponse();
            socket.emit('kds:error', typeof resp === 'object' ? resp : {
                message: String(resp)
            });
        } else {
            socket.emit('kds:error', {
                code: fallbackCode,
                message: err instanceof Error ? err.message : String(err)
            });
        }
    }
    constructor(prisma, ordersService, orderEventsService, queueManager, performance){
        this.prisma = prisma;
        this.ordersService = ordersService;
        this.orderEventsService = orderEventsService;
        this.queueManager = queueManager;
        this.performance = performance;
        this.logger = new _common.Logger(KdsGateway.name);
        // Tracks which chef (if any) owns each socket — used to go offline on disconnect
        this.socketChefMap = new Map();
    }
};
_ts_decorate([
    (0, _websockets.WebSocketServer)(),
    _ts_metadata("design:type", typeof _socketio.Server === "undefined" ? Object : _socketio.Server)
], KdsGateway.prototype, "server", void 0);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('chef:join'),
    (0, _common.UsePipes)(new _common.ValidationPipe({
        whitelist: true,
        transform: true
    })),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_param(1, (0, _websockets.ConnectedSocket)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _kdstransitiondto.JoinKDSDto === "undefined" ? Object : _kdstransitiondto.JoinKDSDto,
        typeof _socketio.Socket === "undefined" ? Object : _socketio.Socket
    ]),
    _ts_metadata("design:returntype", Promise)
], KdsGateway.prototype, "handleChefJoin", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('item:transition'),
    (0, _common.UsePipes)(new _common.ValidationPipe({
        whitelist: true,
        transform: true
    })),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_param(1, (0, _websockets.ConnectedSocket)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _kdstransitiondto.TransitionItemDto === "undefined" ? Object : _kdstransitiondto.TransitionItemDto,
        typeof _socketio.Socket === "undefined" ? Object : _socketio.Socket
    ]),
    _ts_metadata("design:returntype", Promise)
], KdsGateway.prototype, "handleItemTransition", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('chef:break'),
    (0, _common.UsePipes)(new _common.ValidationPipe({
        whitelist: true,
        transform: true
    })),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _kdstransitiondto.JoinKDSDto === "undefined" ? Object : _kdstransitiondto.JoinKDSDto
    ]),
    _ts_metadata("design:returntype", Promise)
], KdsGateway.prototype, "handleChefBreak", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('chef:resume'),
    (0, _common.UsePipes)(new _common.ValidationPipe({
        whitelist: true,
        transform: true
    })),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _kdstransitiondto.JoinKDSDto === "undefined" ? Object : _kdstransitiondto.JoinKDSDto
    ]),
    _ts_metadata("design:returntype", Promise)
], KdsGateway.prototype, "handleChefResume", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('item:set_express'),
    (0, _common.UsePipes)(new _common.ValidationPipe({
        whitelist: true,
        transform: true
    })),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_param(1, (0, _websockets.ConnectedSocket)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _kdstransitiondto.SetExpressDto === "undefined" ? Object : _kdstransitiondto.SetExpressDto,
        typeof _socketio.Socket === "undefined" ? Object : _socketio.Socket
    ]),
    _ts_metadata("design:returntype", Promise)
], KdsGateway.prototype, "handleSetExpress", null);
KdsGateway = _ts_decorate([
    (0, _websockets.WebSocketGateway)({
        namespace: '/kds',
        cors: {
            origin: (process.env.FRONTEND_URL ?? 'http://localhost:3000').split(',').map((s)=>s.trim()),
            credentials: true
        }
    }),
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _ordersservice.OrdersService === "undefined" ? Object : _ordersservice.OrdersService,
        typeof _ordereventsservice.OrderEventsService === "undefined" ? Object : _ordereventsservice.OrderEventsService,
        typeof _queuemanagerservice.QueueManagerService === "undefined" ? Object : _queuemanagerservice.QueueManagerService,
        typeof _performanceservice.PerformanceService === "undefined" ? Object : _performanceservice.PerformanceService
    ])
], KdsGateway);

//# sourceMappingURL=kds.gateway.js.map