import { Injectable, Logger } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
  OnGatewayConnection,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Namespace, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { WaiterAssignmentService } from '../tables/waiter-assignment.service';
import type { JwtPayload } from '../auth/guards/jwt.guard';

@Injectable()
@WebSocketGateway({
  namespace: '/waiter',
  cors: {
    origin: true,
    credentials: true,
  },
})
export class WaiterGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(WaiterGateway.name);

  @WebSocketServer()
  private readonly server: Server; // runtime: Namespace

  private groupNamespace: Namespace | null = null;

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly waiterAssignment: WaiterAssignmentService,
  ) {}

  afterInit(server: Server): void {
    this.groupNamespace = (server as unknown as Namespace).server.of('/group');
  }

  /** Verify JWT on connect and join the waiter's private room. */
  handleConnection(socket: Socket): void {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) {
      socket.disconnect();
      return;
    }
    try {
      const payload = this.jwtService.verify<JwtPayload>(token);
      void socket.join(`waiter:${payload.sub}`);
      this.logger.log(`Waiter #${payload.sub} connected [${socket.id}]`);

      // Any table seated while every waiter was offline was left unassigned
      // with nothing to retry it — hand those over to this waiter now.
      void this.waiterAssignment
        .backfillUnassignedSessions(payload.sub)
        .then((count) => {
          if (count > 0) this.notifyAll();
        })
        .catch((err: unknown) =>
          this.logger.warn(
            `backfillUnassignedSessions failed for waiter #${payload.sub}: ${err instanceof Error ? err.message : String(err)}`,
          ),
        );
    } catch {
      socket.disconnect();
    }
  }

  /** Trigger an immediate data refresh on all connected waiter clients. */
  notifyAll(): void {
    this.server.emit('waiter:refresh');
  }

  /** Alert waiters that an item on a specific table is ready to serve. */
  notifyItemReady(tableNumber: string): void {
    this.server.emit('waiter:item_ready', { tableNumber });
  }

  /**
   * Push an incoming-call notification ONLY to the assigned waiter.
   * Falls back to all connected waiters if no one has been assigned yet.
   */
  async broadcastCall(tableNumber: string, nickname?: string): Promise<void> {
    this.logger.log(
      `Incoming call from table ${tableNumber}${nickname ? ` by ${nickname}` : ''}`,
    );

    const rows = await this.prisma.db.$queryRaw<
      { assignedWaiterIds: number[] }[]
    >`
      SELECT "assignedWaiterIds" FROM "TableSession"
      WHERE "tableNumber" = ${tableNumber} AND status = 'ACTIVE'
      ORDER BY "createdAt" DESC
      LIMIT 1
    `;

    const assignedIds = rows[0]?.assignedWaiterIds ?? [];
    const payload = {
      tableNumber,
      nickname,
      timestamp: Date.now(),
    };

    if (assignedIds.length === 0) {
      this.server.emit('waiter:incoming_call', payload);
      return;
    }

    for (const id of assignedIds) {
      this.server.to(`waiter:${id}`).emit('waiter:incoming_call', payload);
    }
  }

  /** Notify the assigned waiter(s) that a table wants to pay at counter. */
  async broadcastBillRequest(
    tableNumber: string,
    orderId: number,
    paymentId: number,
    amount: number | { toString(): string },
  ): Promise<void> {
    const rows = await this.prisma.db.$queryRaw<
      { assignedWaiterIds: number[] }[]
    >`
      SELECT "assignedWaiterIds" FROM "TableSession"
      WHERE "tableNumber" = ${tableNumber} AND status = 'ACTIVE'
      ORDER BY "createdAt" DESC
      LIMIT 1
    `;
    const assignedIds = rows[0]?.assignedWaiterIds ?? [];
    const payload = {
      tableNumber,
      orderId,
      paymentId,
      amount: amount.toString(),
    };

    if (assignedIds.length === 0) {
      this.server.emit('waiter:bill_requested', payload);
    } else {
      for (const id of assignedIds) {
        this.server.to(`waiter:${id}`).emit('waiter:bill_requested', payload);
      }
    }
    this.logger.log(
      `Bill request from table ${tableNumber} · order #${orderId} · payment #${paymentId}`,
    );
  }

  /** Waiter answers the call — notify the customer's table room. */
  @SubscribeMessage('waiter:respond_call')
  handleRespondCall(
    @MessageBody() payload: { tableNumber: string },
    @ConnectedSocket() socket: Socket,
  ): void {
    this.logger.log(
      `Waiter ${socket.id} answered call from table ${payload.tableNumber}`,
    );
    this.groupNamespace
      ?.to(`table:${payload.tableNumber}`)
      .emit('group:waiter_coming', { tableNumber: payload.tableNumber });
  }

  /** Waiter acknowledges a counter-payment bill request — let the customer know. */
  @SubscribeMessage('waiter:respond_bill')
  handleRespondBill(
    @MessageBody() payload: { tableNumber: string; paymentId: number },
    @ConnectedSocket() socket: Socket,
  ): void {
    this.logger.log(
      `Waiter ${socket.id} acknowledged bill request from table ${payload.tableNumber} (payment #${payload.paymentId})`,
    );
    this.groupNamespace
      ?.to(`table:${payload.tableNumber}`)
      .emit('group:waiter_coming', { tableNumber: payload.tableNumber });
  }
}
