import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  readonly db: PrismaClient;
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 3, // stay well under Supabase free-tier 15-conn limit
      idleTimeoutMillis: 10_000, // close idle conns quickly so they don't linger on Supabase
      connectionTimeoutMillis: 10_000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 5_000,
    });

    // Without this, a stale idle connection drops → pool emits 'error' → Node crashes
    pool.on('error', (err) => {
      this.logger.warn(
        `pg pool background error (connection will be replaced): ${err.message}`,
      );
    });

    const adapter = new PrismaPg(pool);
    this.db = new PrismaClient({ adapter });
  }

  async onModuleInit() {
    await this.db.$connect();
  }

  async onModuleDestroy() {
    await this.db.$disconnect();
  }
}
