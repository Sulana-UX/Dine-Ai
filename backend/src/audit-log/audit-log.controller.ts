import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../auth/guards/jwt.guard';
import { AuditLogService } from './audit-log.service';
import { QueryLogDto } from './dto/query-log.dto';

@UseGuards(JwtGuard)
@Controller('audit-logs')
export class AuditLogController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @Get()
  findAll(@Query() query: QueryLogDto) {
    return this.auditLogService.findAll(query);
  }
}
