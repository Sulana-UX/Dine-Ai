import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { JwtPayload } from '../auth/guards/jwt.guard';

@WebSocketGateway({
  namespace: '/staff',
  cors: {
    origin: (process.env.FRONTEND_URL ?? 'http://localhost:3000')
      .split(',')
      .map((s) => s.trim()),
    credentials: true,
  },
})
@Injectable()
export class StatusGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit
{
  private readonly logger = new Logger(StatusGateway.name);

  @WebSocketServer()
  server!: Server;

  // socketId → userId — tracks every connected tab/window per user
  private readonly socketUserMap = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.prisma.db.user.updateMany({ data: { isOnline: false } });
      this.logger.log('Server boot: all users reset to isOnline=false');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `Server boot: could not reset online statuses (DB unreachable?) — ${msg}`,
      );
    }
  }

  async handleConnection(socket: Socket): Promise<void> {
    const token = this.extractToken(socket);

    if (!token) {
      this.logger.warn(`[${socket.id}] rejected — no token`);
      socket.disconnect();
      return;
    }

    let payload: JwtPayload;
    try {
      payload = this.jwtService.verify<JwtPayload>(token);
    } catch {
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
      this.server.emit('statusUpdated', { userId, isOnline: true });
      this.logger.log(`User #${userId} is now ONLINE (socket ${socket.id})`);
    } else {
      this.logger.log(
        `User #${userId} opened another tab (socket ${socket.id})`,
      );
    }
  }

  async handleDisconnect(socket: Socket): Promise<void> {
    const userId = this.socketUserMap.get(socket.id);
    if (userId === undefined) return;

    // Remove BEFORE counting so remaining count excludes this socket
    this.socketUserMap.delete(socket.id);

    // Only mark offline when the last tab/window closes
    if (this.countSocketsForUser(userId) === 0) {
      await this.setOnline(userId, false);
      this.server.emit('statusUpdated', { userId, isOnline: false });
      this.logger.log(
        `User #${userId} is now OFFLINE (socket ${socket.id} closed)`,
      );
    } else {
      this.logger.log(
        `User #${userId} closed a tab — still has active sockets`,
      );
    }
  }

  private extractToken(socket: Socket): string | null {
    const fromAuth = socket.handshake.auth?.token as string | undefined;
    if (fromAuth) return fromAuth;

    const header = socket.handshake.headers?.authorization as
      | string
      | undefined;
    if (header?.startsWith('Bearer ')) return header.slice(7);

    return null;
  }

  private countSocketsForUser(userId: number): number {
    let count = 0;
    for (const uid of this.socketUserMap.values()) {
      if (uid === userId) count++;
    }
    return count;
  }

  /** Send any event to every connected staff member on this namespace. */
  broadcastToStaff(event: string, data: unknown): void {
    this.server.emit(event, data);
  }

  /** Emit an event only to every open socket belonging to a specific user. */
  emitToUser(userId: number, event: string, data: unknown): void {
    for (const [socketId, uid] of this.socketUserMap.entries()) {
      if (uid === userId) {
        this.server.to(socketId).emit(event, data);
      }
    }
  }

  private async setOnline(userId: number, isOnline: boolean): Promise<void> {
    try {
      await this.prisma.db.user.update({
        where: { id: userId },
        data: { isOnline },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(
        `Failed to set user #${userId} isOnline=${isOnline}: ${msg}`,
      );
    }
  }
}
