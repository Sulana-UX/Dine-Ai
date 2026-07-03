"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "StatusGateway", {
    enumerable: true,
    get: function() {
        return StatusGateway;
    }
});
const _websockets = require("@nestjs/websockets");
const _common = require("@nestjs/common");
const _jwt = require("@nestjs/jwt");
const _socketio = require("socket.io");
const _prismaservice = require("../prisma/prisma.service");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let StatusGateway = class StatusGateway {
    async onModuleInit() {
        try {
            await this.prisma.db.user.updateMany({
                data: {
                    isOnline: false
                }
            });
            this.logger.log('Server boot: all users reset to isOnline=false');
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            this.logger.warn(`Server boot: could not reset online statuses (DB unreachable?) — ${msg}`);
        }
    }
    async handleConnection(socket) {
        const token = this.extractToken(socket);
        if (!token) {
            this.logger.warn(`[${socket.id}] rejected — no token`);
            socket.disconnect();
            return;
        }
        let payload;
        try {
            payload = this.jwtService.verify(token);
        } catch  {
            this.logger.warn(`[${socket.id}] rejected — invalid or expired token`);
            socket.disconnect();
            return;
        }
        const { sub: userId } = payload;
        // Register this socket BEFORE counting so the count includes it
        this.socketUserMap.set(socket.id, userId);
        // Only update DB and broadcast on first connection for this user
        if (this.countSocketsForUser(userId) === 1) {
            await this.setOnline(userId, true);
            this.server.emit('statusUpdated', {
                userId,
                isOnline: true
            });
            this.logger.log(`User #${userId} is now ONLINE (socket ${socket.id})`);
        } else {
            this.logger.log(`User #${userId} opened another tab (socket ${socket.id})`);
        }
    }
    async handleDisconnect(socket) {
        const userId = this.socketUserMap.get(socket.id);
        if (userId === undefined) return;
        // Remove BEFORE counting so remaining count excludes this socket
        this.socketUserMap.delete(socket.id);
        // Only mark offline when the last tab/window closes
        if (this.countSocketsForUser(userId) === 0) {
            await this.setOnline(userId, false);
            this.server.emit('statusUpdated', {
                userId,
                isOnline: false
            });
            this.logger.log(`User #${userId} is now OFFLINE (socket ${socket.id} closed)`);
        } else {
            this.logger.log(`User #${userId} closed a tab — still has active sockets`);
        }
    }
    extractToken(socket) {
        const fromAuth = socket.handshake.auth?.token;
        if (fromAuth) return fromAuth;
        const header = socket.handshake.headers?.authorization;
        if (header?.startsWith('Bearer ')) return header.slice(7);
        return null;
    }
    countSocketsForUser(userId) {
        let count = 0;
        for (const uid of this.socketUserMap.values()){
            if (uid === userId) count++;
        }
        return count;
    }
    /** Send any event to every connected staff member on this namespace. */ broadcastToStaff(event, data) {
        this.server.emit(event, data);
    }
    /** Emit an event only to every open socket belonging to a specific user. */ emitToUser(userId, event, data) {
        for (const [socketId, uid] of this.socketUserMap.entries()){
            if (uid === userId) {
                this.server.to(socketId).emit(event, data);
            }
        }
    }
    async setOnline(userId, isOnline) {
        try {
            await this.prisma.db.user.update({
                where: {
                    id: userId
                },
                data: {
                    isOnline
                }
            });
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            this.logger.error(`Failed to set user #${userId} isOnline=${isOnline}: ${msg}`);
        }
    }
    constructor(prisma, jwtService){
        this.prisma = prisma;
        this.jwtService = jwtService;
        this.logger = new _common.Logger(StatusGateway.name);
        // socketId → userId — tracks every connected tab/window per user
        this.socketUserMap = new Map();
    }
};
_ts_decorate([
    (0, _websockets.WebSocketServer)(),
    _ts_metadata("design:type", typeof _socketio.Server === "undefined" ? Object : _socketio.Server)
], StatusGateway.prototype, "server", void 0);
StatusGateway = _ts_decorate([
    (0, _websockets.WebSocketGateway)({
        namespace: '/staff',
        cors: {
            origin: (process.env.FRONTEND_URL ?? 'http://localhost:3000').split(',').map((s)=>s.trim()),
            credentials: true
        }
    }),
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _jwt.JwtService === "undefined" ? Object : _jwt.JwtService
    ])
], StatusGateway);

//# sourceMappingURL=status.gateway.js.map