import { Controller, Get, Query } from '@nestjs/common';
import { MenuService } from './menu/menu.service';
import { PrismaService } from './prisma/prisma.service';

@Controller()
export class AppController {
  constructor(
    private readonly menuService: MenuService,
    private readonly prisma: PrismaService,
  ) {}

  // GET /api/v1/health — liveness check for the hosting platform and uptime pingers.
  // Deliberately does not touch the database, so it stays fast even if Supabase is cold.
  @Get('health')
  getHealth() {
    return { status: 'ok' };
  }

  // GET /api/v1/public/menu — no auth, customer PWA
  @Get('public/menu')
  getPublicMenu() {
    return this.menuService.findPublic();
  }

  // GET /api/v1/public/guest-history?token=<uuid>
  // Returns the names of items the guest has ordered in any past session.
  // Used by the recommendation engine to personalise AI picks.
  @Get('public/guest-history')
  async getGuestHistory(@Query('token') token: string) {
    if (!token) return [];

    const rows = await this.prisma.db.orderItem.findMany({
      where: { guestToken: token },
      select: {
        quantity: true,
        MenuItem: { select: { name: true, category: true } },
      },
      orderBy: { id: 'desc' },
      take: 30,
    });

    return rows.map((r) => ({
      name: r.MenuItem.name,
      category: r.MenuItem.category,
      quantity: r.quantity,
    }));
  }
}
