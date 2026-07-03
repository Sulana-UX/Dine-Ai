import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Injectable, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { OrdersService } from './orders.service';
import { StatusGateway } from '../status/status.gateway';
import { KdsGateway } from './kds.gateway';
import { OrderEventsService } from './services/order-events.service';
import {
  AddToOrderDto,
  CancelItemDto,
  CancelOrderDto,
  PlaceOrderDto,
} from './dto/place-order.dto';

@WebSocketGateway({
  namespace: '/menu',
  cors: {
    origin: (process.env.FRONTEND_URL ?? 'http://localhost:3000')
      .split(',')
      .map((s) => s.trim()),
    credentials: true,
  },
})
@Injectable()
export class OrdersGateway implements OnGatewayInit {
  private readonly logger = new Logger(OrdersGateway.name);

  @WebSocketServer()
  private readonly server!: Server;

  constructor(
    private readonly ordersService: OrdersService,
    private readonly statusGateway: StatusGateway,
    private readonly kdsGateway: KdsGateway,
    private readonly orderEventsService: OrderEventsService,
  ) {}

  afterInit(server: Server): void {
    this.orderEventsService.registerServer(server);
  }

  /**
   * Customer subscribes to live status of their order.
   * They join the order:N room on /menu so chef transitions reach them.
   * We immediately send the current item statuses so a page-refresh shows
   * the correct state without waiting for the next chef action.
   */
  @SubscribeMessage('order:track')
  async handleOrderTrack(
    @MessageBody() payload: { orderId: number },
    @ConnectedSocket() socket: Socket,
  ): Promise<void> {
    await socket.join(`order:${payload.orderId}`);
    const items = await this.ordersService.getOrderItemStatuses(
      payload.orderId,
    );
    socket.emit('order:tracking_started', { orderId: payload.orderId, items });
  }

  /**
   * Customer places an order.
   * 1. Persists order to DB.
   * 2. Auto-joins the order tracking room so future chef transitions arrive.
   * 3. Confirms back to the placing socket (including per-item IDs).
   * 4. Broadcasts to each chef's KDS room.
   * 5. Notifies all staff.
   */
  @SubscribeMessage('new_order')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async handleNewOrder(
    @MessageBody() payload: PlaceOrderDto,
    @ConnectedSocket() socket: Socket,
  ): Promise<void> {
    try {
      const order = await this.ordersService.placeOrder(payload);

      // Join tracking room so future chef transitions arrive without a separate order:track call
      if (order.orderId !== null) {
        await socket.join(`order:${order.orderId}`);
      }

      // Confirm to the specific customer who placed the order
      socket.emit('order_confirmed', {
        orderId: order.orderId,
        tableNumber: order.tableNumber,
        estimatedWait: order.estimatedWait,
        items: order.items,
      });

      // Push only newly created items to each chef's KDS room (not merged ones — those
      // already exist in the queue and only need a quantity bump).
      const hasNewItems = order.items.some((i) => !i.merged);
      if (hasNewItems && order.orderId !== null) {
        const newItemIds = order.items
          .filter((i) => !i.merged)
          .map((i) => i.orderItemId);
        void this.kdsGateway.broadcastOrderToChefs(
          order.orderId,
          payload.tableNumber,
          newItemIds,
        );
      }

      // For merged items, push a quantity update to the owning chef's KDS room instantly.
      for (const item of order.items) {
        if (item.merged && item.assignedChefId !== null) {
          this.kdsGateway.notifyItemQuantityUpdated(
            item.orderItemId,
            item.assignedChefId,
            item.quantity,
          );
        }
      }

      // Notify all kitchen / manager staff
      this.statusGateway.broadcastToStaff('kitchen_new_order', {
        orderId: order.orderId,
        tableNumber: payload.tableNumber,
        guestToken: payload.guestToken,
        guestNickname: payload.guestNickname,
        items: payload.items,
        total: order.total,
        itemCount: order.itemCount,
        estimatedWait: order.estimatedWait,
        placedAt: new Date().toISOString(),
      });

      this.logger.log(
        `[new_order] socket=${socket.id} → Order #${order.orderId} · table ${payload.tableNumber}`,
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[new_order] failed: ${msg}`);
      socket.emit('order_error', {
        message: 'Failed to place order. Please try again.',
      });
    }
  }

  /**
   * Customer adds more items to an existing confirmed order.
   * Items are appended to the same DB order — no new order is created.
   */
  @SubscribeMessage('add_to_order')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async handleAddToOrder(
    @MessageBody() payload: AddToOrderDto,
    @ConnectedSocket() socket: Socket,
  ): Promise<void> {
    try {
      const items = await this.ordersService.addItemsToOrder(payload);

      // Emit only to the placing socket — other table members get updates via
      // group:items_added (group socket broadcast sent by the placer's client).
      // Broadcasting to the whole order room caused non-placers to run
      // appendConfirmedItems and re-broadcast, creating duplicate cart entries.
      socket.emit('items_added', { orderId: payload.orderId, items });

      // Only push newly created items to the KDS — merged items are already in the queue.
      // Broadcasting all order items on add_to_order caused the original items to be duplicated.
      const newItemIds = items
        .filter((i) => !i.merged)
        .map((i) => i.orderItemId);
      if (newItemIds.length > 0) {
        void this.kdsGateway.broadcastOrderToChefs(
          payload.orderId,
          payload.tableNumber,
          newItemIds,
        );
      }

      // For merged items, notify the assigned chef that the quantity changed.
      for (const item of items.filter(
        (i) => i.merged && i.assignedChefId !== null,
      )) {
        this.kdsGateway.notifyItemQuantityUpdated(
          item.orderItemId,
          item.assignedChefId!,
          item.quantity,
        );
      }

      this.statusGateway.broadcastToStaff('kitchen_new_order', {
        orderId: payload.orderId,
        tableNumber: payload.tableNumber,
        guestToken: payload.guestToken,
        guestNickname: payload.guestNickname,
        items: payload.items,
        total: payload.total,
        itemCount: items.length,
        placedAt: new Date().toISOString(),
      });

      this.logger.log(
        `[add_to_order] socket=${socket.id} → Order #${payload.orderId} · ${items.length} item(s) added`,
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[add_to_order] failed: ${msg}`);
      socket.emit('add_to_order_rejected', {
        message: 'Failed to add items. Please try again.',
      });
    }
  }

  /**
   * Customer cancels a specific order item directly.
   * Only allowed while the item is still PENDING (chef hasn't touched it).
   * No manager approval required — the kitchen hasn't invested work yet.
   */
  @SubscribeMessage('cancel_item')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async handleCancelItem(
    @MessageBody() payload: CancelItemDto,
    @ConnectedSocket() socket: Socket,
  ): Promise<void> {
    this.logger.log(
      `[cancel_item] socket=${socket.id} · itemId=${payload.itemId} · orderId=${payload.orderId}`,
    );

    try {
      const result = await this.ordersService.cancelOrderItem(
        payload.itemId,
        payload.guestNickname,
        payload.quantity ?? 1,
      );

      // Confirm to the customer — include remainingQuantity so the UI knows
      // whether to remove the row (0) or just update its displayed qty (>0).
      socket.emit('item_cancelled', {
        itemId: result.itemId,
        orderId: result.orderId,
        remainingQuantity: result.remainingQuantity,
      });

      // Only remove from the chef's KDS display on a full cancellation
      if (result.remainingQuantity === 0 && result.chefId !== null) {
        this.kdsGateway.notifyItemCancelledToChef(result.itemId, result.chefId);
      }

      // Notify staff
      this.statusGateway.broadcastToStaff('order_item_cancelled', {
        itemId: result.itemId,
        orderId: result.orderId,
        chefId: result.chefId,
      });
    } catch (err: unknown) {
      const resp =
        err != null && typeof err === 'object' && 'getResponse' in err
          ? (err as { getResponse: () => unknown }).getResponse()
          : null;
      const body = typeof resp === 'object' && resp !== null ? resp : {};
      socket.emit('cancel_item_rejected', {
        itemId: payload.itemId,
        ...(body as object),
      });
      this.logger.warn(
        `[cancel_item] rejected itemId=${payload.itemId}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  /**
   * Customer requests cancellation of the entire order.
   * Still requires manager approval — only forwarded if ALL items are still PENDING.
   */
  @SubscribeMessage('cancel_order')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async handleCancelOrder(
    @MessageBody() payload: CancelOrderDto,
    @ConnectedSocket() socket: Socket,
  ): Promise<void> {
    this.logger.log(
      `[cancel_order] socket=${socket.id} · orderId=${payload.orderId} · table ${payload.tableNumber}`,
    );

    if (!payload.orderId) {
      socket.emit('cancel_rejected', {
        orderId: null,
        code: 'INVALID_ORDER',
        message: 'No order ID provided.',
      });
      return;
    }

    const cancellable = await this.ordersService.checkCancellable(
      payload.orderId,
    );
    if (!cancellable) {
      socket.emit('cancel_rejected', {
        orderId: payload.orderId,
        code: 'KITCHEN_IN_PROGRESS',
        message:
          'Kitchen has already started preparing your order. Cancellation is no longer possible.',
      });
      return;
    }

    // All items still PENDING — forward to staff for approval
    this.statusGateway.broadcastToStaff('cancel_request', {
      orderId: payload.orderId,
      tableNumber: payload.tableNumber,
      guestToken: payload.guestToken,
      requestedAt: new Date().toISOString(),
      socketId: socket.id,
    });

    socket.emit('cancel_request_received', { orderId: payload.orderId });
  }
}
