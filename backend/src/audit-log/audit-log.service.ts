import { Injectable, Logger } from '@nestjs/common';
import { AuditLogRepository } from './audit-log.repository';
import { QueryLogDto } from './dto/query-log.dto';

export const AuditAction = {
  STAFF_CREATED: 'STAFF_CREATED',
  STAFF_UPDATED: 'STAFF_UPDATED',
  STAFF_SUSPENDED: 'STAFF_SUSPENDED',
  STAFF_RESTORED: 'STAFF_RESTORED',
  STAFF_DELETED: 'STAFF_DELETED',
  USER_LOGIN: 'USER_LOGIN',
  ORDER_CANCELLED: 'ORDER_CANCELLED',
} as const;

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(private readonly auditRepo: AuditLogRepository) {}

  async log(
    userId: number | null,
    action: string,
    details?: string,
  ): Promise<void> {
    try {
      await this.auditRepo.create(userId, action, details);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Failed to write audit log [${action}]: ${msg}`);
      // Intentionally swallowed — audit log failures must never block the primary operation
    }
  }

  async findAll(query: QueryLogDto) {
    return this.auditRepo.findAll(query);
  }
}
