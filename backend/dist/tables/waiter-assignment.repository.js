"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "WaiterAssignmentRepository", {
    enumerable: true,
    get: function() {
        return WaiterAssignmentRepository;
    }
});
const _common = require("@nestjs/common");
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
let WaiterAssignmentRepository = class WaiterAssignmentRepository {
    async getSessionWaiterIds(sessionId) {
        const rows = await this.prisma.db.$queryRaw`
      SELECT "assignedWaiterIds" FROM "TableSession" WHERE id = ${sessionId}
    `;
        return rows;
    }
    async getActiveSessionWaiterIds() {
        return this.prisma.db.$queryRaw`
      SELECT "assignedWaiterIds" FROM "TableSession"
      WHERE status = 'ACTIVE' AND array_length("assignedWaiterIds", 1) > 0
    `;
    }
    async assignWaiterToSession(sessionId, waiterId) {
        return this.prisma.db.$executeRaw`
      UPDATE "TableSession"
      SET "assignedWaiterIds" = ${[
            waiterId
        ]}::integer[]
      WHERE id = ${sessionId}
    `;
    }
    async upgradeSessionWaiters(sessionId, waiterIds) {
        return this.prisma.db.$executeRaw`
      UPDATE "TableSession"
      SET "assignedWaiterIds" = ${waiterIds}::integer[]
      WHERE id = ${sessionId}
    `;
    }
    async getUnassignedActiveSessionIds() {
        const rows = await this.prisma.db.$queryRaw`
      SELECT id FROM "TableSession"
      WHERE status = 'ACTIVE' AND array_length("assignedWaiterIds", 1) IS NULL
    `;
        return rows.map((r)=>r.id);
    }
    async findOnlineWaiters() {
        return this.prisma.db.user.findMany({
            where: {
                role: 'WAITER',
                isOnline: true,
                isSuspended: false,
                isDeleted: false
            },
            select: {
                id: true
            },
            orderBy: {
                id: 'asc'
            }
        });
    }
    async findAllWaiters() {
        return this.prisma.db.user.findMany({
            where: {
                role: 'WAITER',
                isSuspended: false,
                isDeleted: false
            },
            select: {
                id: true
            },
            orderBy: {
                id: 'asc'
            }
        });
    }
    async findSessionOrderItems(sessionId) {
        return this.prisma.db.order.findMany({
            where: {
                sessionId,
                status: 'CONFIRMED'
            },
            select: {
                OrderItem: {
                    select: {
                        quantity: true
                    }
                }
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
WaiterAssignmentRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], WaiterAssignmentRepository);

//# sourceMappingURL=waiter-assignment.repository.js.map