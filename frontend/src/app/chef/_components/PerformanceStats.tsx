"use client";

import { useMemo, useState, useEffect, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { TrendingUp, Zap, Award, Clock, CheckCircle2, Flame, RefreshCw } from "lucide-react";
import type { KDSOrder, ChefProfile } from "./kds.types";
import { ageMin } from "./OrderCard";

// ── Helpers ────────────────────────────────────────────────────────────────────

// Fixed restaurant shift: 11 AM → midnight (14 hourly buckets)
const SHIFT_HOURS = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0] as const;

function fmtMs(ms: number) {
  const min = Math.floor(ms / 60_000);
  const sec = Math.floor((ms % 60_000) / 1000);
  if (min === 0) return `${sec}s`;
  return `${min}m ${sec}s`;
}

function fmtShiftHour(h: number): string {
  if (h === 0)  return "12 AM";
  if (h < 12)   return `${h} AM`;
  if (h === 12) return "12 PM";
  return `${h - 12} PM`;
}

// ── Custom tooltip ─────────────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: { value: number }[];
  label?:   string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-100 rounded-xl px-3 py-2 shadow-md">
      <p className="text-[11px] font-semibold text-slate-500">{label}</p>
      <p className="text-[14px] font-black text-slate-900 tabular-nums">{payload[0].value} completed</p>
    </div>
  );
}

// ── KPI card ───────────────────────────────────────────────────────────────────

function KpiCard({
  icon: Icon, label, value, sub, accent,
}: {
  icon:   React.ElementType;
  label:  string;
  value:  string;
  sub?:   string;
  accent: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
        style={{ background: accent + "15", border: `1px solid ${accent}25` }}
      >
        <Icon className="w-5 h-5" style={{ color: accent }} strokeWidth={2} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em]">{label}</p>
        <p className="text-[22px] font-black text-slate-800 tabular-nums leading-tight mt-0.5">{value}</p>
        {sub && <p className="text-[11px] text-slate-400 font-medium mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ── Auth helper ────────────────────────────────────────────────────────────────

function getAuthHeaders(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const match = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  const token = match ? decodeURIComponent(match[1]) : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ── PerformanceStats ───────────────────────────────────────────────────────────

export default function PerformanceStats({
  chef,
  orders,
  now,
}: {
  chef:   ChefProfile;
  orders: KDSOrder[];
  now:    number;
}) {
  // ── Real DB data ────────────────────────────────────────────────────────────
  const [dbThroughput, setDbThroughput] = useState<{ hour: number; count: number }[]>([]);
  const [dbStats, setDbStats] = useState<{
    bumpedToday: number; avgPrepMs: number | null; fastestPrepMs: number | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    try {
      const headers = getAuthHeaders();
      const [throughputRes, statsRes] = await Promise.all([
        fetch(`/api/v1/orders/kds/throughput?chefId=${chef.id}`, { headers }),
        fetch(`/api/v1/orders/kds/stats?chefId=${chef.id}`,      { headers }),
      ]);
      if (throughputRes.ok) setDbThroughput(await throughputRes.json() as { hour: number; count: number }[]);
      if (statsRes.ok)      setDbStats(await statsRes.json() as typeof dbStats);
    } catch {
      // Network error — keep current data, retry on next interval
    } finally {
      setLoading(false);
    }
  }, [chef.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void fetchAll();
    const id = setInterval(() => void fetchAll(), 60_000);
    return () => clearInterval(id);
  }, [fetchAll]);

  // bumped kept for the completed-orders log at the bottom (session activity)
  const bumped = useMemo(
    () => orders.filter(o => o.done && o.bumpedAt),
    [orders],
  );

  const activeOrders = orders.filter(o => !o.done);
  const overdueCount = activeOrders.filter(o => ageMin(o.placedAt, now) >= 18).length;

  const hourlyData = useMemo<{ hour: string; orders: number; isNow: boolean }[]>(() => {
    const buckets = new Map<number, number>(dbThroughput.map(({ hour, count }) => [hour, count]));
    const currentH = new Date(now).getHours();
    return SHIFT_HOURS.map((h) => ({
      hour:   fmtShiftHour(h),
      orders: buckets.get(h) ?? 0,
      isNow:  h === currentH,
    }));
  }, [dbThroughput, now]);

  const peakHour = hourlyData.reduce((a, b) => a.orders >= b.orders ? a : b, { hour: "Now", orders: 0 });

  return (
    <div className="h-full overflow-y-auto" style={{ scrollbarWidth: "thin", scrollbarColor: "#CBD5E1 transparent" }}>
      <div className="max-w-4xl mx-auto p-6 space-y-6">

        {/* Heading */}
        <div>
          <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-slate-400 mb-1">Analytics</p>
          <h1 className="text-[1.6rem] font-black text-slate-800 tracking-tight">Performance Stats</h1>
          <p className="text-[13px] text-slate-400 mt-1">Today's session · {chef.name} · {chef.section === "ALL" ? "All Stations" : `${chef.section} Station`}</p>
        </div>

        {/* KPI row */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <KpiCard
            icon={CheckCircle2}
            label="Bumped Today"
            value={loading ? "—" : String(dbStats?.bumpedToday ?? 0)}
            sub={(dbStats?.bumpedToday ?? 0) > 0 ? "orders completed" : "Start bumping orders"}
            accent="#10b981"
          />
          <KpiCard
            icon={Clock}
            label="Avg Prep Time"
            value={loading ? "—" : dbStats?.avgPrepMs != null ? fmtMs(dbStats.avgPrepMs) : "—"}
            sub="from order to ready"
            accent="#0284C7"
          />
          <KpiCard
            icon={Zap}
            label="Fastest Bump"
            value={loading ? "—" : dbStats?.fastestPrepMs != null ? fmtMs(dbStats.fastestPrepMs) : "—"}
            sub="single order"
            accent="#7C3AED"
          />
          <KpiCard
            icon={Flame}
            label="Overdue Now"
            value={String(overdueCount)}
            sub={overdueCount > 0 ? "> 18 min threshold" : "All orders on time"}
            accent={overdueCount > 0 ? "#EF4444" : "#10b981"}
          />
        </div>

        {/* Hourly throughput chart */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400">Hourly Throughput</p>
              <p className="text-[13px] font-black text-slate-800 mt-0.5">Orders completed per hour · 11 AM – Midnight</p>
            </div>
            <div className="flex items-center gap-2">
              {peakHour.orders > 0 && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 border border-violet-100">
                  <TrendingUp className="w-3.5 h-3.5 text-violet-600" strokeWidth={2} />
                  <span className="text-[11px] font-bold text-violet-700">Peak {peakHour.hour}: {peakHour.orders}</span>
                </div>
              )}
              <button
                onClick={() => void fetchAll()}
                disabled={loading}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors disabled:opacity-50"
                title="Refresh data"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? "animate-spin" : ""}`} strokeWidth={2} />
              </button>
            </div>
          </div>
          {loading && dbThroughput.length === 0 ? (
            <div className="h-[190px] flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-slate-300 animate-spin" strokeWidth={2} />
            </div>
          ) : null}
          <ResponsiveContainer width="100%" height={loading && dbThroughput.length === 0 ? 0 : 190}>
            <BarChart data={hourlyData} barSize={16} barCategoryGap="28%" margin={{ bottom: 8 }}>
              <XAxis
                dataKey="hour"
                tick={{ fontSize: 9, fill: "#94a3b8", fontWeight: 600 }}
                angle={-40}
                textAnchor="end"
                height={44}
                axisLine={false}
                tickLine={false}
              />
              <YAxis hide />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "#F1F5F9", radius: 6 }} />
              <Bar dataKey="orders" radius={[5, 5, 0, 0]}>
                {hourlyData.map((entry, i) => {
                  const isPeak = entry.orders > 0 && entry.orders === peakHour.orders;
                  const color  = entry.isNow
                    ? "#f97316"
                    : isPeak
                    ? "#0F172A"
                    : entry.orders > 0
                    ? "#10b981"
                    : "#E2E8F0";
                  return <Cell key={i} fill={color} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          {/* Legend */}
          <div className="flex items-center gap-4 mt-3 flex-wrap">
            {[
              { color: "#10b981", label: "Completed" },
              { color: "#f97316", label: "Current hour" },
              { color: "#0F172A", label: "Peak hour" },
              { color: "#E2E8F0", label: "No orders" },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: color }} />
                <span className="text-[10px] text-slate-400 font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent bumped log */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400">Completed Orders</p>
              <p className="text-[13px] font-black text-slate-800 mt-0.5">Bumped this session</p>
            </div>
            <span className="text-[11px] font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
              {bumped.length} orders
            </span>
          </div>

          {bumped.length === 0 ? (
            <div className="flex flex-col items-center py-10 gap-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                <Award className="w-6 h-6 text-slate-300" strokeWidth={1.5} />
              </div>
              <p className="text-[13px] text-slate-400 font-medium">No orders bumped yet.</p>
              <p className="text-[11px] text-slate-300 font-medium">Swipe an order card to mark it complete.</p>
            </div>
          ) : (
            <div className="space-y-px">
              {[...bumped].reverse().map(order => {
                const prepMs = order.bumpedAt!.getTime() - order.placedAt.getTime();
                return (
                  <div
                    key={order.id}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] font-black text-slate-700">#{order.id}</span>
                        <span className="text-[11px] font-bold text-slate-400">Table {order.tableNum}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 font-bold">
                          {order.station}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {order.items.map(i => i.name).join(", ")}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-[12px] font-bold text-emerald-600">{fmtMs(prepMs)}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">prep time</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
