import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

export type MenuAction =
  | 'CREATED'
  | 'UPDATED'
  | 'DELETED'
  | 'AVAILABILITY_CHANGED';

export interface MenuUpdatedPayload {
  action: MenuAction;
  item: Record<string, unknown>;
}

@WebSocketGateway({
  namespace: '/menu',
  cors: {
    origin: (process.env.FRONTEND_URL ?? 'http://localhost:3000')
      .split(',')
      .map((s) => s.trim()),
    credentials: true,
  },
})
export class MenuGateway {
  @WebSocketServer()
  private readonly server: Server;

  /** Broadcast a menu mutation to every connected customer screen. */
  emit(action: MenuAction, item: Record<string, unknown>): void {
    const payload: MenuUpdatedPayload = { action, item };
    this.server.emit('menu_updated', payload);
  }
}
