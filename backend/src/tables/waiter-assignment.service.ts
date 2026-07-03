import { Injectable, Logger } from '@nestjs/common';
import { WaiterAssignmentRepository } from './waiter-assignment.repository';
import { StatusGateway } from '../status/status.gateway';

@Injectable()
export class WaiterAssignmentService {
  private readonly logger = new Logger(WaiterAssignmentService.name);

  // Shared round-robin counter across all assignment calls
  private rrCounter = 0;

  constructor(
    private readonly waiterRepo: WaiterAssignmentRepository,
    private readonly statusGateway: StatusGateway,
  ) {}

  async assignWaiter(sessionId: string): Promise<void> {
    const rows = await this.waiterRepo.getSessionWaiterIds(sessionId);
    if (!rows.length || rows[0].assignedWaiterIds.length > 0) return;

    const waiters = await this.waiterRepo.findOnlineWaiters();

    if (waiters.length === 0) {
      this.logger.warn('All waiters offline — alerting manager');
      this.statusGateway.broadcastToStaff('manager:all_waiters_offline', {
        message:
          'All waiters are offline. No waiter could be assigned to a new table.',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // Round-robin: pick next waiter in the stable (id-sorted) list
    const idx = this.rrCounter % waiters.length;
    this.rrCounter = idx + 1;
    const primary = waiters[idx];

    await this.waiterRepo.assignWaiterToSession(sessionId, primary.id);
    this.logger.log(
      `Session ${sessionId} → Waiter #${primary.id} (round-robin slot ${idx}/${waiters.length})`,
    );
  }

  /**
   * Called when a waiter comes online. Any table seated while every waiter
   * was offline is left with an empty assignedWaiterIds — nothing ever
   * retried that assignment, so it silently stayed unowned. Catch those up
   * by handing them straight to the first waiter who shows up.
   */
  async backfillUnassignedSessions(waiterId: number): Promise<number> {
    const sessionIds = await this.waiterRepo.getUnassignedActiveSessionIds();
    if (sessionIds.length === 0) return 0;

    await Promise.all(
      sessionIds.map((id) =>
        this.waiterRepo.assignWaiterToSession(id, waiterId),
      ),
    );

    this.logger.log(
      `Waiter #${waiterId} came online — backfilled ${sessionIds.length} unassigned table(s): [${sessionIds.join(', ')}]`,
    );
    return sessionIds.length;
  }

  async upgradeIfNeeded(sessionId: string): Promise<void> {
    const rows = await this.waiterRepo.getSessionWaiterIds(sessionId);
    if (!rows.length || rows[0].assignedWaiterIds.length !== 1) return;

    const session = await this.waiterRepo.findSessionOrderItems(sessionId);
    const totalItems = session
      .flatMap((o) => o.OrderItem)
      .reduce((sum, i) => sum + i.quantity, 0);

    if (totalItems <= 10) return;

    // Only upgrade using online, non-suspended waiters
    const waiters = await this.waiterRepo.findOnlineWaiters();
    if (waiters.length < 2) return;

    const primaryId = rows[0].assignedWaiterIds[0];
    const secondary = waiters.find((w) => w.id !== primaryId);
    if (!secondary) return;

    await this.waiterRepo.upgradeSessionWaiters(sessionId, [
      primaryId,
      secondary.id,
    ]);
    this.logger.log(
      `Session ${sessionId} upgraded to 2 waiters (>10 items): [${primaryId}, ${secondary.id}]`,
    );
  }
}
