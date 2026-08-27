"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import {
  ClipboardList,
  DollarSign,
  Layers,
  Bell,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  UtensilsCrossed,
  QrCode,
  Users,
  RefreshCw,
} from "lucide-react";

const SalesForecastCard = dynamic(
  () => import("./_components/SalesForecastCard"),
  { ssr: false },
);

const ItemForecastCard = dynamic(
  () => import("./_components/ItemForecastCard"),
  { ssr: false },
);

// ─── Types ────────────────────────────────────────────────────────────────────

interface RecentOrder {
  orderId:     number;
  tableNumber: string;
  itemSummary: string;
  status:      "ORDERED" | "PREPARING" | "READY" | "PAID";
  createdAt:   string;
}

interface DashboardAlert {
  type:        "OVERDUE" | "READY_TO_SERVE";
  tableNumber: string;
  message:     string;
  createdAt:   string;
}

interface DashboardData {
  pendingOrders: number;
  todayRevenue:  number;
  activeTables:  number;
  totalTables:   number;
  recentOrders:  RecentOrder[];
  alerts:        DashboardAlert[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAuthHeaders(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const match = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  const token = match ? decodeURIComponent(match[1]) : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min  = Math.floor(diff / 60_000);
  if (min < 1)  return "just now";
  if (min < 60) return `${min} min ago`;
  return `${Math.floor(min / 60)}h ago`;
}

function fmtRevenue(n: number): string {
  if (n >= 1000) return `Rs. ${(n / 1000).toFixed(1)}k`;
  return `Rs. ${n.toFixed(0)}`;
}

// ─── Static config ────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<RecentOrder["status"], string> = {
  ORDERED:   "text-blue-600   bg-blue-50   dark:text-blue-400   dark:bg-blue-900/30",
  PREPARING: "text-amber-600  bg-amber-50  dark:text-amber-400  dark:bg-amber-900/30",
  READY:     "text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/30",
  PAID:      "text-slate-500  bg-slate-100 dark:text-slate-400 dark:bg-slate-700",
};

const STATUS_LABELS: Record<RecentOrder["status"], string> = {
  ORDERED: "Ordered", PREPARING: "Preparing", READY: "Ready", PAID: "Paid",
};

const QUICK_ACTIONS = [
  { label: "Add Menu Item",    href: "/admin/menu",   icon: UtensilsCrossed, color: "text-amber-600 dark:text-amber-400",     bg: "bg-amber-500/10 hover:bg-amber-500/15 border-amber-500/25"   },
  { label: "Generate QR Code", href: "/admin/tables", icon: QrCode,          color: "text-blue-600 dark:text-blue-400",        bg: "bg-blue-500/10 hover:bg-blue-500/15 border-blue-500/25"           },
  { label: "Add Staff Member", href: "/admin/staff",  icon: Users,           color: "text-emerald-600 dark:text-emerald-400",  bg: "bg-emerald-500/10 hover:bg-emerald-500/15 border-emerald-500/25" },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function MetricCard({
  label, value, valueNote, sub, icon: Icon, iconBg, iconColor, loading,
}: {
  label:     string;
  value:     string;
  valueNote?: string;
  sub?:      string;
  icon:      React.ElementType;
  iconBg:    string;
  iconColor: string;
  loading:   boolean;
}) {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/80 p-5 shadow-xs hover:shadow-md hover:border-slate-200 dark:hover:border-slate-600 transition-all duration-200 font-poppins">
      <div className="flex items-start justify-between mb-3.5">
        <p className="text-[10.5px] font-bold tracking-[0.16em] uppercase text-slate-400 dark:text-slate-500 leading-tight">
          {label}
        </p>
        <div className={`w-9 h-9 rounded-xl ${iconBg} flex items-center justify-center flex-shrink-0 shadow-xs`}>
          <Icon className={`w-[17px] h-[17px] ${iconColor}`} strokeWidth={2.2} />
        </div>
      </div>

      <div className="flex items-baseline gap-1.5 mb-2">
        {loading ? (
          <div className="h-8 w-20 rounded-lg bg-slate-100 dark:bg-slate-700 animate-pulse" />
        ) : (
          <>
            <span className="text-[2.1rem] font-black text-slate-800 dark:text-slate-100 tracking-tight leading-none tabular-nums font-poppins">{value}</span>
            {valueNote && (
              <span className="text-[15px] font-semibold text-slate-400 dark:text-slate-500">{valueNote}</span>
            )}
          </>
        )}
      </div>

      {sub && (
        <p className="text-[11.5px] text-slate-400 dark:text-slate-400 font-medium">{sub}</p>
      )}
    </div>
  );
}

function SectionHeader({
  title,
  action,
}: {
  title: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
      <h2 className="text-[13px] font-bold text-slate-800 dark:text-slate-100">{title}</h2>
      {action && (
        <a
          href={action.href}
          className="flex items-center gap-0.5 text-[11px] font-semibold text-[#f97316] hover:text-[#ea580c] transition-colors"
        >
          {action.label}
          <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.5} />
        </a>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminOverviewPage() {
  const [data, setData]         = useState<DashboardData | null>(null);
  const [loading, setLoading]   = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/orders/dashboard/summary", {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setData(await res.json() as DashboardData);
        setLastUpdated(new Date());
      }
    } catch {
      // Keep stale data on error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
    const id = setInterval(() => void fetchData(), 30_000);
    return () => clearInterval(id);
  }, [fetchData]);

  const now      = new Date();
  const hour     = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today    = now.toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });

  const alertCount = data?.alerts.length ?? 0;

  const metrics = [
    {
      label:    "Pending Orders",
      value:    data ? String(data.pendingOrders) : "—",
      sub:      data?.pendingOrders === 0 ? "Kitchen clear" : `${data?.pendingOrders ?? 0} items in queue`,
      icon:     ClipboardList,
      iconBg:   "bg-orange-50 dark:bg-orange-900/20",
      iconColor:"text-[#f97316]",
    },
    {
      label:    "Today's Revenue",
      value:    data ? fmtRevenue(data.todayRevenue) : "—",
      sub:      "from payments today",
      icon:     DollarSign,
      iconBg:   "bg-emerald-50 dark:bg-emerald-900/20",
      iconColor:"text-emerald-600 dark:text-emerald-400",
    },
    {
      label:     "Active Tables",
      value:     data ? String(data.activeTables) : "—",
      valueNote: data ? ` / ${data.totalTables}` : undefined,
      sub:       "sessions open",
      icon:      Layers,
      iconBg:    "bg-blue-50 dark:bg-blue-900/20",
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    {
      label:    "Alerts",
      value:    data ? String(alertCount) : "—",
      sub:      alertCount === 0 ? "All good" : `${alertCount} need attention`,
      icon:     Bell,
      iconBg:   "bg-purple-50 dark:bg-purple-900/20",
      iconColor:"text-purple-600 dark:text-purple-400",
    },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-[1400px] mx-auto font-poppins">

      {/* ── Page heading ───────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div>
          <p
            className="text-[10px] font-bold tracking-[0.22em] uppercase text-slate-400 dark:text-slate-500 mb-1"
            suppressHydrationWarning
          >
            {today}
          </p>
          <h1
            className="text-[1.75rem] font-black text-slate-800 dark:text-slate-100 tracking-tight leading-tight"
            suppressHydrationWarning
          >
            {greeting}, Manager
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5">
            Here&apos;s what&apos;s happening at Aura Luxury Dining right now.
          </p>
        </div>
        <div className="flex items-center gap-2 mt-1">
          {lastUpdated && (
            <span className="text-[10px] text-slate-400 dark:text-slate-500 hidden sm:block">
              Updated {timeAgo(lastUpdated.toISOString())}
            </span>
          )}
          <button
            onClick={() => void fetchData()}
            disabled={loading}
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ${loading ? "animate-spin" : ""}`} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* ── Metric cards ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <MetricCard key={m.label} {...m} loading={loading && !data} />
        ))}
      </div>

      {/* ── Quick actions ─────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-3">
        {QUICK_ACTIONS.map(({ label, href, icon: Icon, color, bg }) => (
          <a
            key={label}
            href={href}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-100 dark:border-slate-700 text-[12px] font-semibold ${color} ${bg} transition-colors duration-150 shadow-sm`}
          >
            <Icon className="w-3.5 h-3.5" strokeWidth={2} />
            {label}
          </a>
        ))}
      </div>

      {/* ── AI forecasts ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SalesForecastCard />
        <ItemForecastCard />
      </div>

      {/* ── Two-column content ────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* Recent Orders */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
          <SectionHeader title="Recent Orders" action={{ label: "Live view", href: "/admin/live-ops" }} />

          {loading && !data ? (
            <div className="divide-y divide-slate-50 dark:divide-slate-700">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-5 py-3.5">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-700 animate-pulse flex-shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-24 bg-slate-100 dark:bg-slate-700 rounded animate-pulse" />
                    <div className="h-2.5 w-40 bg-slate-100 dark:bg-slate-700 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : data?.recentOrders.length === 0 ? (
            <div className="flex flex-col items-center py-12 gap-2">
              <ClipboardList className="w-8 h-8 text-slate-200 dark:text-slate-600" strokeWidth={1.5} />
              <p className="text-[13px] text-slate-400 font-medium">No orders yet today</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50 dark:divide-slate-700">
              {(data?.recentOrders ?? []).map((order) => (
                <div
                  key={order.orderId}
                  className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/60 dark:hover:bg-slate-700/50 transition-colors cursor-default"
                >
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center flex-shrink-0">
                    <span className="text-[11px] font-black text-slate-600 dark:text-slate-300">
                      {order.tableNumber}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-semibold text-slate-700 dark:text-slate-200 leading-tight">
                      Table {order.tableNumber}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate leading-tight mt-0.5">
                      {order.itemSummary}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${STATUS_STYLES[order.status]}`}>
                      {STATUS_LABELS[order.status]}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">
                      {timeAgo(order.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Alerts */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
            <h2 className="text-[13px] font-bold text-slate-800 dark:text-slate-100">Alerts</h2>
            {alertCount > 0 && (
              <span className="inline-flex items-center text-[10px] font-bold text-white bg-[#f97316] px-2 py-0.5 rounded-full">
                {alertCount} active
              </span>
            )}
          </div>

          {loading && !data ? (
            <div className="divide-y divide-slate-50 dark:divide-slate-700">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-start gap-3.5 px-5 py-3.5">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 animate-pulse flex-shrink-0 mt-0.5" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-full bg-slate-100 dark:bg-slate-700 rounded animate-pulse" />
                    <div className="h-2.5 w-16 bg-slate-100 dark:bg-slate-700 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : alertCount === 0 ? (
            <div className="flex flex-col items-center py-12 gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-500" strokeWidth={1.5} />
              </div>
              <p className="text-[13px] text-slate-400 font-medium">All good — no alerts</p>
              <p className="text-[11px] text-slate-300 dark:text-slate-500 font-medium">Kitchen is running smoothly</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50 dark:divide-slate-700">
              {(data?.alerts ?? []).map((alert, i) => {
                const isOverdue = alert.type === "OVERDUE";
                return (
                  <div
                    key={i}
                    className="flex items-start gap-3.5 px-5 py-3.5 hover:bg-slate-50/60 dark:hover:bg-slate-700/50 transition-colors cursor-default"
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      isOverdue
                        ? "bg-red-50 dark:bg-red-900/30"
                        : "bg-emerald-50 dark:bg-emerald-900/30"
                    }`}>
                      {isOverdue
                        ? <AlertCircle  className="w-[15px] h-[15px] text-red-500"     strokeWidth={2} />
                        : <CheckCircle2 className="w-[15px] h-[15px] text-emerald-500" strokeWidth={2} />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] font-medium text-slate-700 dark:text-slate-200 leading-snug">
                        {alert.message}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                        {timeAgo(alert.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-700 text-center">
            <a href="/admin/live-ops" className="text-[11px] font-medium text-slate-400 dark:text-slate-500 hover:text-[#f97316] transition-colors">
              View live operations
            </a>
          </div>
        </div>

      </div>
    </div>
  );
}
