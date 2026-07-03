import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';

@Injectable()
export class OrderEventsService {
  private menuServer: Server | null = null;

  /** Called by OrdersGateway once its Socket.io server is ready. */
  registerServer(server: Server): void {
    this.menuServer = server;
  }

  /** Push an item status change to any customer tracking this order. */
  emitItemUpdate(orderId: number, itemId: number, status: string): void {
    if (!this.menuServer) return;
    this.menuServer.to(`order:${orderId}`).emit('order:item_updated', {
      itemId,
      status,
      canCancel: status === 'PENDING',
    });
  }

  emitPaymentConfirmed(
    orderId: number,
    paymentId: number,
    payerNickname: string,
    splitType: string,
  ): void {
    if (!this.menuServer) return;
    this.menuServer.to(`order:${orderId}`).emit('payment:confirmed', {
      orderId,
      paymentId,
      payerNickname,
      splitType,
    });
  }

  emitPaymentFailed(orderId: number, paymentId: number): void {
    if (!this.menuServer) return;
    this.menuServer
      .to(`order:${orderId}`)
      .emit('payment:failed', { orderId, paymentId });
  }

  emitSessionEnded(orderId: number): void {
    if (!this.menuServer) return;
    this.menuServer.to(`order:${orderId}`).emit('session:ended', { orderId });
  }
}
