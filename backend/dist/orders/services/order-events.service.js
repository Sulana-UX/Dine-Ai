"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "OrderEventsService", {
    enumerable: true,
    get: function() {
        return OrderEventsService;
    }
});
const _common = require("@nestjs/common");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
let OrderEventsService = class OrderEventsService {
    /** Called by OrdersGateway once its Socket.io server is ready. */ registerServer(server) {
        this.menuServer = server;
    }
    /** Push an item status change to any customer tracking this order. */ emitItemUpdate(orderId, itemId, status) {
        if (!this.menuServer) return;
        this.menuServer.to(`order:${orderId}`).emit('order:item_updated', {
            itemId,
            status,
            canCancel: status === 'PENDING'
        });
    }
    emitPaymentConfirmed(orderId, paymentId, payerNickname, splitType) {
        if (!this.menuServer) return;
        this.menuServer.to(`order:${orderId}`).emit('payment:confirmed', {
            orderId,
            paymentId,
            payerNickname,
            splitType
        });
    }
    emitPaymentFailed(orderId, paymentId) {
        if (!this.menuServer) return;
        this.menuServer.to(`order:${orderId}`).emit('payment:failed', {
            orderId,
            paymentId
        });
    }
    emitSessionEnded(orderId) {
        if (!this.menuServer) return;
        this.menuServer.to(`order:${orderId}`).emit('session:ended', {
            orderId
        });
    }
    constructor(){
        this.menuServer = null;
    }
};
OrderEventsService = _ts_decorate([
    (0, _common.Injectable)()
], OrderEventsService);

//# sourceMappingURL=order-events.service.js.map