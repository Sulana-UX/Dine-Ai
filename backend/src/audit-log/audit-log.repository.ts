import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { QueryLogDto } from './dto/query-log.dto';

@Injectable()
export class AuditLogRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number | null, action: string, details?: string) {
    return this.prisma.db.activityLog.create({
      data: { userId, action, details },
    });
  }

  async findAll(query: QueryLogDto) {
    const { userId, action, limit = 100 } = query;
    return this.prisma.db.activityLog.findMany({
      where: {
        ...(userId !== undefined ? { userId } : {}),
        ...(action
          ? { action: { contains: action, mode: 'insensitive' } }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 500),
      include: {
        User: { select: { id: true, name: true, role: true } },
      },
    });
  }
}
