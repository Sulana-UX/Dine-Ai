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
    origin: true,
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

  /** Broadcast theme accent update to every connected customer screen in real time. */
  emitTheme(themeColor: string): void {
    this.server?.emit('theme_updated', { themeColor });
  }
}
