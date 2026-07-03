import { Injectable } from '@nestjs/common';
import { PerformanceRepository } from './performance.repository';

export interface ChefPerformance {
  chefId: number;
  name: string;
  avgCompletionMin: number | null;
  itemsCompleted: number;
  fastestBumpMin: number | null;
  overdueCount: number;
}

@Injectable()
export class PerformanceService {
  constructor(private readonly perfRepo: PerformanceRepository) {}

  async getChefPerformance(chefId: number): Promise<ChefPerformance> {
    const chef = await this.perfRepo.findChef(chefId);

    const completed = await this.perfRepo.findCompletedItemsWithTimes(chefId);

    const durations = completed
      .map((i) => (i.completedAt!.getTime() - i.acceptedAt!.getTime()) / 60_000)
      .filter((d) => d > 0);

    const avgCompletionMin = durations.length
      ? Math.round(
          (durations.reduce((s, d) => s + d, 0) / durations.length) * 10,
        ) / 10
      : null;

    const fastestBumpMin = durations.length
      ? Math.round(Math.min(...durations) * 10) / 10
      : null;

    const overdueCount = await this.perfRepo.countOverdueItems(chefId);

    return {
      chefId: chef.id,
      name: chef.name,
      avgCompletionMin,
      itemsCompleted: completed.length,
      fastestBumpMin,
      overdueCount,
    };
  }

  async getDailyStats(chefId: number): Promise<{
    bumpedToday: number;
    avgPrepMs: number | null;
    fastestPrepMs: number | null;
  }> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const items = await this.perfRepo.findDailyItems(chefId, startOfDay);

    const orderCompletion = new Map<
      number,
      { completedAt: Date; placedAt: Date }
    >();
    for (const item of items) {
      const prev = orderCompletion.get(item.orderId);
      if (!prev || item.completedAt! > prev.completedAt) {
        orderCompletion.set(item.orderId, {
          completedAt: item.completedAt!,
          placedAt: item.placedAt,
        });
      }
    }

    const prepTimes = [...orderCompletion.values()]
      .map(
        ({ completedAt, placedAt }) =>
          completedAt.getTime() - placedAt.getTime(),
      )
      .filter((ms) => ms > 0);

    return {
      bumpedToday: orderCompletion.size,
      avgPrepMs: prepTimes.length
        ? Math.round(prepTimes.reduce((s, t) => s + t, 0) / prepTimes.length)
        : null,
      fastestPrepMs: prepTimes.length ? Math.min(...prepTimes) : null,
    };
  }

  async getHourlyThroughput(
    chefId: number,
  ): Promise<{ hour: number; count: number }[]> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const items = await this.perfRepo.findHourlyItems(chefId, startOfDay);

    const orderLastCompletion = new Map<number, Date>();
    for (const item of items) {
      const prev = orderLastCompletion.get(item.orderId);
      if (!prev || item.completedAt! > prev) {
        orderLastCompletion.set(item.orderId, item.completedAt!);
      }
    }

    const buckets = new Map<number, number>();
    for (const completedAt of orderLastCompletion.values()) {
      const h = completedAt.getHours();
      buckets.set(h, (buckets.get(h) ?? 0) + 1);
    }

    return [...buckets.entries()].map(([hour, count]) => ({ hour, count }));
  }

  async getDashboardSummary(): Promise<{
    pendingOrders: number;
    todayRevenue: number;
    activeTables: number;
    totalTables: number;
    recentOrders: {
      orderId: number;
      tableNumber: string;
      itemSummary: string;
      status: 'ORDERED' | 'PREPARING' | 'READY' | 'PAID';
      createdAt: string;
    }[];
    alerts: {
      type: 'OVERDUE' | 'READY_TO_SERVE';
      tableNumber: string;
      message: string;
      createdAt: string;
    }[];
  }> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const overdueThreshold = new Date(Date.now() - 18 * 60_000);

    const [
      pendingCount,
      revenueAgg,
      activeSessions,
      totalTables,
      recentRaw,
      overdueRaw,
      readyRaw,
    ] = await this.perfRepo.getDashboardCounts(startOfDay, overdueThreshold);

    const alertOrderIds = [
      ...new Set([
        ...overdueRaw.map((i) => i.orderId),
        ...readyRaw.map((i) => i.orderId),
      ]),
    ];
    const alertOrderMap = new Map<number, string>();
    if (alertOrderIds.length > 0) {
      const rows =
        await this.perfRepo.findOrdersWithTableNumbers(alertOrderIds);
      for (const r of rows)
        alertOrderMap.set(r.id, r.TableSession?.tableNumber ?? '?');
    }

    const recentOrders = recentRaw.map((order) => {
      const items = order.OrderItem.filter((i) => i.status !== 'CANCELLED');
      const statuses = items.map((i) => i.status as string);

      let status: 'ORDERED' | 'PREPARING' | 'READY' | 'PAID' = 'ORDERED';
      if (statuses.some((s) => s === 'COOKING' || s === 'QUEUED')) {
        status = 'PREPARING';
      } else if (statuses.length > 0 && statuses.some((s) => s === 'READY')) {
        status = 'READY';
      } else if (statuses.length > 0 && statuses.every((s) => s === 'SERVED')) {
        status = 'PAID';
      }

      const names = items.slice(0, 2).map((i) => i.MenuItem.name);
      const extra = items.length > 2 ? ` + ${items.length - 2} more` : '';

      return {
        orderId: order.id,
        tableNumber: order.TableSession?.tableNumber ?? '?',
        itemSummary: names.join(', ') + extra || '(no items)',
        status,
        createdAt: order.createdAt.toISOString(),
      };
    });

    const alerts = [
      ...overdueRaw.map((item) => ({
        type: 'OVERDUE' as const,
        tableNumber: alertOrderMap.get(item.orderId) ?? '?',
        message: `Table ${alertOrderMap.get(item.orderId) ?? '?'} order cooking for 18+ minutes`,
        createdAt: item.acceptedAt!.toISOString(),
      })),
      ...readyRaw.map((item) => ({
        type: 'READY_TO_SERVE' as const,
        tableNumber: alertOrderMap.get(item.orderId) ?? '?',
        message: `Table ${alertOrderMap.get(item.orderId) ?? '?'} order is ready to serve`,
        createdAt: item.completedAt?.toISOString() ?? new Date().toISOString(),
      })),
    ].slice(0, 4);

    return {
      pendingOrders: pendingCount,
      todayRevenue: Number(revenueAgg._sum.amount ?? 0),
      activeTables: activeSessions,
      totalTables,
      recentOrders,
      alerts,
    };
  }

  async getKitchenLeaderboard(): Promise<ChefPerformance[]> {
    const chefs = await this.perfRepo.findAllChefIds();

    const results = await Promise.all(
      chefs.map((c) => this.getChefPerformance(c.id)),
    );

    return results.sort((a, b) => {
      if (a.avgCompletionMin === null) return 1;
      if (b.avgCompletionMin === null) return -1;
      return a.avgCompletionMin - b.avgCompletionMin;
    });
  }
}
