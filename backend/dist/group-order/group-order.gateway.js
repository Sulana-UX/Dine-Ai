"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "GroupOrderGateway", {
    enumerable: true,
    get: function() {
        return GroupOrderGateway;
    }
});
const _websockets = require("@nestjs/websockets");
const _common = require("@nestjs/common");
const _socketio = require("socket.io");
const _prismaservice = require("../prisma/prisma.service");
const _waiterassignmentservice = require("../tables/waiter-assignment.service");
const _waitergateway = require("../waiter/waiter.gateway");
const _statusgateway = require("../status/status.gateway");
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
let GroupOrderGateway = class GroupOrderGateway {
    // ── Disconnect ─────────────────────────────────────────────────────────────
    handleDisconnect(socket) {
        const tableNumber = this.socketMap.get(socket.id);
        if (!tableNumber) return;
        this.socketMap.delete(socket.id);
        const session = this.sessions.get(tableNumber);
        if (!session) return;
        const member = session.members.find((m)=>m.socketId === socket.id);
        session.members = session.members.filter((m)=>m.socketId !== socket.id);
        if (!member) return;
        this.logger.log(`[disconnect] "${member.nickname}" (${socket.id}) · table ${tableNumber} · ${session.members.length} remaining`);
        // 3-second grace period: if the same nickname reconnects within 3 s
        // (e.g. browser refresh) we skip the member-removed broadcast so other
        // tabs don't see a spurious leave/join flicker.
        const timerKey = `${tableNumber}:${member.nickname}`;
        const existing = this.disconnectTimers.get(timerKey);
        if (existing) clearTimeout(existing);
        const timer = setTimeout(()=>{
            this.disconnectTimers.delete(timerKey);
            const s = this.sessions.get(tableNumber);
            if (!s || s.members.some((m)=>m.nickname === member.nickname)) return;
            this.server.to(`table:${tableNumber}`).emit('group:members_updated', {
                members: s.members.map(({ nickname })=>({
                        nickname
                    }))
            });
            if (s.members.length === 0) {
                setTimeout(()=>{
                    const sess = this.sessions.get(tableNumber);
                    if (sess && sess.members.length === 0) {
                        this.sessions.delete(tableNumber);
                        this.logger.log(`[cleanup] session for table ${tableNumber} expired`);
                    }
                }, 10 * 60 * 1_000);
            }
        }, 15_000); // 15 s — covers slow mobile page reloads
        this.disconnectTimers.set(timerKey, timer);
    }
    // ── Join ──────────────────────────────────────────────────────────────────
    async handleJoin(payload, socket) {
        const { tableNumber, nickname } = payload;
        // Cancel pending disconnect timer for this nickname (reconnect after refresh)
        const timerKey = `${tableNumber}:${nickname}`;
        const pending = this.disconnectTimers.get(timerKey);
        if (pending) {
            clearTimeout(pending);
            this.disconnectTimers.delete(timerKey);
        }
        // Leave any previous table room
        const prev = this.socketMap.get(socket.id);
        if (prev && prev !== tableNumber) {
            await socket.leave(`table:${prev}`);
            const prevSession = this.sessions.get(prev);
            if (prevSession) {
                prevSession.members = prevSession.members.filter((m)=>m.socketId !== socket.id);
                this.server.to(`table:${prev}`).emit('group:members_updated', {
                    members: prevSession.members.map(({ nickname: n })=>({
                            nickname: n
                        }))
                });
            }
        }
        // Resolve canonical tableNumber from DB (handles QR-code casing/format drift)
        const registeredTable = await this.prisma.db.restaurantTable.findUnique({
            where: {
                tableNumber
            },
            select: {
                tableNumber: true
            }
        });
        if (!registeredTable) {
            this.logger.warn(`[group:join] table "${tableNumber}" not in RestaurantTable — proceeding with raw value`);
        }
        const canonicalTableNumber = registeredTable?.tableNumber ?? tableNumber;
        // ── DB: find or create ACTIVE TableSession ────────────────────────────
        let dbSession = await this.prisma.db.tableSession.findFirst({
            where: {
                tableNumber: canonicalTableNumber,
                status: 'ACTIVE'
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
        const isNewSession = !dbSession;
        if (!dbSession) {
            dbSession = await this.prisma.db.tableSession.create({
                data: {
                    tableNumber: canonicalTableNumber,
                    members: [
                        nickname
                    ],
                    status: 'ACTIVE'
                }
            });
        }
        // ── In-memory session ─────────────────────────────────────────────────
        if (!this.sessions.has(canonicalTableNumber)) {
            // Restore cart from DB — covers server restart or >10 min gap
            const savedCart = Array.isArray(dbSession.groupCart) ? dbSession.groupCart : [];
            this.sessions.set(canonicalTableNumber, {
                tableNumber: canonicalTableNumber,
                dbSessionId: dbSession.id,
                members: [],
                cart: savedCart,
                createdAt: Date.now()
            });
        }
        const session = this.sessions.get(canonicalTableNumber);
        session.dbSessionId = dbSession.id;
        // Remove any stale entry for this exact socket OR for this nickname IF that
        // socket is no longer connected (i.e. it's the same person reconnecting, not
        // a different person who happens to share a nickname).
        const connectedSocketIds = new Set(this.server.sockets.keys());
        session.members = session.members.filter((m)=>{
            if (m.socketId === socket.id) return false; // same socket — stale
            if (m.nickname === nickname && !connectedSocketIds.has(m.socketId)) return false; // same name, stale socket
            return true;
        });
        // Two different guests can type the same nickname. Since guestNickname is
        // the sole identifier used to attribute cart items, order items, and
        // itemized payments to a specific person, a collision would silently
        // merge two strangers' bills together. De-dupe against everyone else
        // currently live at this table and suffix if needed.
        const takenByOthers = new Set(session.members.map((m)=>m.nickname));
        let resolvedNickname = nickname;
        if (takenByOthers.has(resolvedNickname)) {
            let n = 2;
            while(takenByOthers.has(`${nickname} (${n})`))n++;
            resolvedNickname = `${nickname} (${n})`;
            this.logger.warn(`[group:join] nickname "${nickname}" already taken at table ${canonicalTableNumber} — resolved to "${resolvedNickname}"`);
        }
        session.members.push({
            socketId: socket.id,
            nickname: resolvedNickname
        });
        this.socketMap.set(socket.id, canonicalTableNumber);
        if (isNewSession) {
            void this.waiterAssignment.assignWaiter(dbSession.id).catch((err)=>this.logger.warn(`assignWaiter failed: ${err instanceof Error ? err.message : String(err)}`));
            this.waiterGateway.notifyAll();
            this.statusGateway.broadcastToStaff('table:seated', {
                tableNumber: canonicalTableNumber
            });
        } else if (!dbSession.members.includes(resolvedNickname)) {
            dbSession = await this.prisma.db.tableSession.update({
                where: {
                    id: dbSession.id
                },
                data: {
                    members: {
                        push: resolvedNickname
                    }
                }
            });
        }
        await socket.join(`table:${canonicalTableNumber}`);
        // ── Check for a confirmed order on this session ───────────────────────
        const confirmedOrder = await this.prisma.db.order.findFirst({
            where: {
                sessionId: dbSession.id,
                status: 'CONFIRMED'
            },
            orderBy: {
                createdAt: 'desc'
            },
            select: {
                id: true,
                OrderItem: {
                    select: {
                        id: true,
                        menuItemId: true,
                        status: true
                    }
                }
            }
        });
        const activeOrder = confirmedOrder ? {
            orderId: confirmedOrder.id,
            estimatedWait: 0,
            items: confirmedOrder.OrderItem.map((i)=>({
                    orderItemId: i.id,
                    menuItemId: i.menuItemId,
                    status: i.status
                })),
            confirmedCart: Array.isArray(dbSession.confirmedCart) ? dbSession.confirmedCart : []
        } : null;
        // Send current state only to the joining socket.
        // tableNumber is the canonical form — client must use this for all subsequent events.
        // nickname is the resolved (possibly de-duplicated) form — the client must
        // adopt it for all subsequent events so cart/order/payment attribution
        // never collides with another guest at the same table.
        socket.emit('group:cart_synced', {
            cart: session.cart,
            sessionId: session.dbSessionId,
            tableNumber: canonicalTableNumber,
            nickname: resolvedNickname,
            activeOrder
        });
        // Broadcast updated member list to everyone in the room
        this.server.to(`table:${canonicalTableNumber}`).emit('group:members_updated', {
            members: session.members.map(({ nickname: n })=>({
                    nickname: n
                }))
        });
        this.logger.log(`[group:join] "${resolvedNickname}" · table ${canonicalTableNumber} · session ${dbSession.id} · ${session.members.length} member(s)`);
    }
    // ── Cart mutations ────────────────────────────────────────────────────────
    handleCartAdd(payload) {
        const session = this.sessions.get(payload.tableNumber);
        if (!session) return;
        const existing = session.cart.find((c)=>c.menuItemId === payload.menuItemId && c.addedBy === payload.nickname);
        if (existing) {
            existing.quantity += payload.quantity;
        } else {
            session.cart.push({
                menuItemId: payload.menuItemId,
                name: payload.name,
                price: payload.price,
                imageUrl: payload.imageUrl,
                category: payload.category,
                estimatedPrepTime: payload.estimatedPrepTime,
                aiTags: payload.aiTags,
                isAvailable: payload.isAvailable,
                quantity: payload.quantity,
                addedBy: payload.nickname
            });
        }
        this.server.to(`table:${payload.tableNumber}`).emit('group:cart_updated', {
            cart: session.cart
        });
        this.syncCartToDb(payload.tableNumber);
    }
    handleCartDecrement(payload) {
        const session = this.sessions.get(payload.tableNumber);
        if (!session) return;
        const idx = session.cart.findIndex((c)=>c.menuItemId === payload.menuItemId && c.addedBy === payload.nickname);
        if (idx === -1) return;
        if (session.cart[idx].quantity <= 1) {
            session.cart.splice(idx, 1);
        } else {
            session.cart[idx].quantity -= 1;
        }
        this.server.to(`table:${payload.tableNumber}`).emit('group:cart_updated', {
            cart: session.cart
        });
        this.syncCartToDb(payload.tableNumber);
    }
    handleCartRemove(payload) {
        const session = this.sessions.get(payload.tableNumber);
        if (!session) return;
        session.cart = session.cart.filter((c)=>!(c.menuItemId === payload.menuItemId && c.addedBy === payload.nickname));
        this.server.to(`table:${payload.tableNumber}`).emit('group:cart_updated', {
            cart: session.cart
        });
        this.syncCartToDb(payload.tableNumber);
    }
    handleCartClear(payload) {
        const session = this.sessions.get(payload.tableNumber);
        if (!session) return;
        session.cart = [];
        this.server.to(`table:${payload.tableNumber}`).emit('group:cart_updated', {
            cart: []
        });
        // Write immediately — clear is definitive, no need to debounce
        this.prisma.db.tableSession.update({
            where: {
                id: session.dbSessionId
            },
            data: {
                groupCart: []
            }
        }).catch((err)=>this.logger.warn(`clearCart DB: ${String(err)}`));
    }
    /** Customer requests a waiter — notifies the assigned waiter. */ handleCallWaiter(payload) {
        this.logger.log(`[group:call_waiter] table ${payload.tableNumber} · "${payload.nickname}"`);
        void this.waiterGateway.broadcastCall(payload.tableNumber).catch((err)=>this.logger.warn(`broadcastCall failed: ${err instanceof Error ? err.message : String(err)}`));
    }
    /** Broadcasts to the room that a member has started placing the order. */ handleOrderPlacingBroadcast(payload) {
        this.server.to(`table:${payload.tableNumber}`).emit('group:order_placing', {
            placingBy: payload.nickname
        });
        this.logger.log(`[group:order_placing_broadcast] "${payload.nickname}" is placing on table ${payload.tableNumber}`);
    }
    handleItemsAddedBroadcast(payload, socket) {
        // socket.to() broadcasts to everyone in the room EXCEPT the sender,
        // so the placer never receives their own snapshot and won't double-append.
        socket.to(`table:${payload.tableNumber}`).emit('group:items_added', {
            cartSnapshot: payload.cartSnapshot,
            orderItems: payload.orderItems
        });
        this.logger.log(`[group:items_added_broadcast] "${payload.placedBy}" · table ${payload.tableNumber} · ${payload.cartSnapshot.length} item(s)`);
    }
    handleItemCancelledBroadcast(payload, socket) {
        // socket.to() excludes the canceller — they already updated their own state locally.
        socket.to(`table:${payload.tableNumber}`).emit('group:item_cancelled', {
            orderItemId: payload.orderItemId,
            menuItemId: payload.menuItemId,
            guestNickname: payload.guestNickname,
            remainingQuantity: payload.remainingQuantity
        });
        this.logger.log(`[group:item_cancelled_broadcast] table ${payload.tableNumber} · item #${payload.orderItemId} · remaining=${payload.remainingQuantity}`);
    }
    handleOrderConfirmedBroadcast(payload, socket) {
        const session = this.sessions.get(payload.tableNumber);
        // Persist snapshot so members can restore confirmed-screen state after a refresh
        if (session) {
            this.prisma.db.tableSession.update({
                where: {
                    id: session.dbSessionId
                },
                data: {
                    confirmedCart: payload.cartSnapshot
                }
            }).catch((err)=>this.logger.warn(`confirmedCart DB: ${String(err)}`));
        }
        // socket.to() excludes the sender — the placing member already confirmed via their
        // own order_confirmed event; broadcasting back risks the handler overwriting their
        // confirmedEntries and creating a race with appendConfirmedItems.
        socket.to(`table:${payload.tableNumber}`).emit('group:order_confirmed', {
            orderId: payload.orderId,
            estimatedWait: payload.estimatedWait,
            cartSnapshot: payload.cartSnapshot,
            orderItems: payload.orderItems
        });
        this.logger.log(`[group:order_confirmed_broadcast] table ${payload.tableNumber} · order #${payload.orderId}`);
    }
    // ── Helpers ───────────────────────────────────────────────────────────────
    /** Debounced DB write — coalesces rapid cart mutations into one query */ syncCartToDb(tableNumber) {
        const existing = this.syncTimers.get(tableNumber);
        if (existing) clearTimeout(existing);
        const timer = setTimeout(()=>{
            this.syncTimers.delete(tableNumber);
            const session = this.sessions.get(tableNumber);
            if (!session) return;
            // updateMany silently returns { count: 0 } when the session is already
            // COMPLETED (e.g. payment just finished) instead of throwing P2025.
            this.prisma.db.tableSession.updateMany({
                where: {
                    id: session.dbSessionId,
                    status: 'ACTIVE'
                },
                data: {
                    groupCart: session.cart
                }
            }).catch((err)=>this.logger.warn(`syncCartToDb table ${tableNumber}: ${String(err)}`));
        }, 500);
        this.syncTimers.set(tableNumber, timer);
    }
    constructor(prisma, waiterAssignment, waiterGateway, statusGateway){
        this.prisma = prisma;
        this.waiterAssignment = waiterAssignment;
        this.waiterGateway = waiterGateway;
        this.statusGateway = statusGateway;
        this.logger = new _common.Logger(GroupOrderGateway.name);
        this.sessions = new Map();
        this.socketMap = new Map();
        /** Debounced DB cart-sync timers (500 ms after last mutation) */ this.syncTimers = new Map();
        /** Grace-period timers before broadcasting member removal (handles browser refresh) */ this.disconnectTimers = new Map();
    }
};
_ts_decorate([
    (0, _websockets.WebSocketServer)(),
    _ts_metadata("design:type", typeof _socketio.Server === "undefined" ? Object : _socketio.Server)
], GroupOrderGateway.prototype, "server", void 0);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('group:join'),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_param(1, (0, _websockets.ConnectedSocket)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object,
        typeof _socketio.Socket === "undefined" ? Object : _socketio.Socket
    ]),
    _ts_metadata("design:returntype", Promise)
], GroupOrderGateway.prototype, "handleJoin", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('group:cart_add'),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], GroupOrderGateway.prototype, "handleCartAdd", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('group:cart_decrement'),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], GroupOrderGateway.prototype, "handleCartDecrement", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('group:cart_remove'),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], GroupOrderGateway.prototype, "handleCartRemove", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('group:cart_clear'),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], GroupOrderGateway.prototype, "handleCartClear", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('group:call_waiter'),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], GroupOrderGateway.prototype, "handleCallWaiter", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('group:order_placing_broadcast'),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], GroupOrderGateway.prototype, "handleOrderPlacingBroadcast", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('group:items_added_broadcast'),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_param(1, (0, _websockets.ConnectedSocket)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object,
        typeof _socketio.Socket === "undefined" ? Object : _socketio.Socket
    ]),
    _ts_metadata("design:returntype", void 0)
], GroupOrderGateway.prototype, "handleItemsAddedBroadcast", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('group:item_cancelled_broadcast'),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_param(1, (0, _websockets.ConnectedSocket)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object,
        typeof _socketio.Socket === "undefined" ? Object : _socketio.Socket
    ]),
    _ts_metadata("design:returntype", void 0)
], GroupOrderGateway.prototype, "handleItemCancelledBroadcast", null);
_ts_decorate([
    (0, _websockets.SubscribeMessage)('group:order_confirmed_broadcast'),
    _ts_param(0, (0, _websockets.MessageBody)()),
    _ts_param(1, (0, _websockets.ConnectedSocket)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object,
        typeof _socketio.Socket === "undefined" ? Object : _socketio.Socket
    ]),
    _ts_metadata("design:returntype", void 0)
], GroupOrderGateway.prototype, "handleOrderConfirmedBroadcast", null);
GroupOrderGateway = _ts_decorate([
    (0, _common.Injectable)(),
    (0, _websockets.WebSocketGateway)({
        namespace: '/group',
        cors: {
            origin: (process.env.FRONTEND_URL ?? 'http://localhost:3000').split(',').map((s)=>s.trim()),
            credentials: true
        }
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _waiterassignmentservice.WaiterAssignmentService === "undefined" ? Object : _waiterassignmentservice.WaiterAssignmentService,
        typeof _waitergateway.WaiterGateway === "undefined" ? Object : _waitergateway.WaiterGateway,
        typeof _statusgateway.StatusGateway === "undefined" ? Object : _statusgateway.StatusGateway
    ])
], GroupOrderGateway);

//# sourceMappingURL=group-order.gateway.js.map