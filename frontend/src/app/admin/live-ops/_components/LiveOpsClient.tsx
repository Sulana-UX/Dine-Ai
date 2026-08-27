"use client";

import { useState, useEffect, useCallback } from "react";
import { SlidersHorizontal, RefreshCw, WifiOff, X } from "lucide-react";
import type { TableStatus } from "@/types";
import { useManagerTables } from "../_hooks/useManagerTables";
import TableCard from "./TableCard";

// ─── Filter config ────────────────────────────────────────────────────────────

type FilterOption = TableStatus | "ALL" | "UNPAID";

const FILTER_OPTIONS: FilterOption[] = [
  "ALL", "AVAILABLE", "SEATED", "ORDERED", "PREPARING", "READY", "PAID", "UNPAID",
];

const FILTER_LABELS: Record<FilterOption, string> = {
  ALL:       "All",
  AVAILABLE: "Available",
  SEATED:    "Seated",
  ORDERED:   "Ordered",
  PREPARING: "Preparing",
  READY:     "Ready",
  PAID:      "Served",
  UNPAID:    "Awaiting Pay",
};

const ACTIVE_CHIP: Record<FilterOption, string> = {
  ALL:       "bg-slate-800 text-white border-slate-800",
  AVAILABLE: "bg-emerald-500 text-white border-emerald-500",
  SEATED:    "bg-violet-500 text-white border-violet-500",
  ORDERED:   "bg-amber-400  text-white border-amber-400",
  PREPARING: "bg-red-500    text-white border-red-500",
  READY:     "bg-blue-500   text-white border-blue-500",
  PAID:      "bg-slate-400  text-white border-slate-400",
  UNPAID:    "bg-orange-500 text-white border-orange-500",
};

const IDLE_CHIP: Record<FilterOption, string> = {
  ALL:       "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700",
  AVAILABLE: "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40 hover:bg-emerald-50 dark:hover:bg-emerald-900/20",
  SEATED:    "bg-white dark:bg-slate-800 text-violet-700 dark:text-violet-400  border-violet-200 dark:border-violet-800/40  hover:bg-violet-50 dark:hover:bg-violet-900/20",
  ORDERED:   "bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-400   border-amber-200 dark:border-amber-800/40   hover:bg-amber-50 dark:hover:bg-amber-900/20",
  PREPARING: "bg-white dark:bg-slate-800 text-red-700 dark:text-red-400       border-red-200 dark:border-red-800/40       hover:bg-red-50 dark:hover:bg-red-900/20",
  READY:     "bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400     border-blue-200 dark:border-blue-800/40     hover:bg-blue-50 dark:hover:bg-blue-900/20",
  PAID:      "bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400   border-slate-200 dark:border-slate-700      hover:bg-slate-50 dark:hover:bg-slate-700",
  UNPAID:    "bg-white dark:bg-slate-800 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-800/40 hover:bg-orange-50 dark:hover:bg-orange-900/20",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

interface SummaryTileProps {
  label:  string;
  count:  number;
  color:  string;
  pulse?: boolean;
}

function SummaryTile({ label, count, color, pulse }: SummaryTileProps) {
  return (
    <div className={`flex items-center justify-between px-4 py-3 rounded-xl border ${color}`}>
      <span className="text-[11px] font-semibold leading-tight">{label}</span>
      <span className={`text-xl font-black leading-none ${pulse ? "animate-pulse" : ""}`}>
        {count}
      </span>
    </div>
  );
}

function timeAgo(d: Date): string {
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 10)  return "just now";
  if (s < 60)  return `${s}s ago`;
  return `${Math.floor(s / 60)}m ago`;
}

// ─── Main client component ────────────────────────────────────────────────────

export default function LiveOpsClient() {
  const { tables, loading, lastUpdated, refetch, allWaitersOffline, dismissWaitersAlert } = useManagerTables();

  const [filter, setFilter] = useState<FilterOption>("ALL");

  const handleClearSeat = useCallback(async (tableNumber: string) => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const match = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
    if (match) headers["Authorization"] = `Bearer ${decodeURIComponent(match[1])}`;
    await fetch(`/api/v1/tables/${tableNumber}/session`, { method: "DELETE", headers });
    refetch();
  }, [refetch]);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  // ── Derived counts ─────────────────────────────────────────────────────────
  const counts = {
    available:    tables.filter((t) => t.status === "AVAILABLE").length,
    seated:       tables.filter((t) => t.status === "SEATED").length,
    ordered:      tables.filter((t) => t.status === "ORDERED").length,
    preparing:    tables.filter((t) => t.status === "PREPARING").length,
    ready:        tables.filter((t) => t.status === "READY").length,
    served:       tables.filter((t) => t.status === "PAID").length,
    awaitingPay:  tables.filter((t) => t.status === "PAID" && t.hasPaid === false).length,
  };

  const visible =
    filter === "ALL"    ? tables :
    filter === "UNPAID" ? tables.filter((t) => t.status === "PAID" && t.hasPaid === false) :
    tables.filter((t) => t.status === filter);

  const countFor = (opt: FilterOption): number => {
    if (opt === "ALL")    return tables.length;
    if (opt === "UNPAID") return counts.awaitingPay;
    return tables.filter((t) => t.status === opt).length;
  };

  const occupied = tables.filter((t) => t.status !== "AVAILABLE").length;

  return (
    <div className="p-6 lg:p-8 space-y-7 max-w-[1400px] mx-auto font-poppins">

      {/* ── All-waiters-offline alert ────────────────────────────────────── */}
      {allWaitersOffline && (
        <div className="flex items-start gap-3 px-4 py-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-300 animate-pulse-once">
          <WifiOff className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-bold leading-tight">All Waiters Offline</p>
            <p className="text-[12px] mt-0.5 opacity-80">No waiter could be assigned to a new table. Please ensure at least one waiter is online.</p>
          </div>
          <button onClick={dismissWaitersAlert} className="shrink-0 p-1 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Heading ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-slate-400 dark:text-slate-500 mb-1">
            Command Center
          </p>
          <h1 className="text-[1.75rem] font-black text-slate-800 dark:text-slate-100 tracking-tight leading-tight">
            Live Operations
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5">
            {tables.length} tables · {occupied} occupied
          </p>
        </div>

        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              Updated {timeAgo(lastUpdated)}
            </span>
          )}
          <button
            onClick={refetch}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 border border-slate-200 dark:border-slate-600 text-[11px] font-semibold text-slate-500 dark:text-slate-400 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} strokeWidth={2.5} />
            Refresh
          </button>
        </div>
      </div>

      {/* ── Summary tiles ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
        <SummaryTile label="Available"      count={counts.available}   color="text-emerald-700 bg-emerald-50 border-emerald-200" />
        <SummaryTile label="Seated"         count={counts.seated}      color="text-violet-700  bg-violet-50  border-violet-200"  />
        <SummaryTile label="Ordered"        count={counts.ordered}     color="text-amber-700   bg-amber-50   border-amber-200"   />
        <SummaryTile label="Preparing"      count={counts.preparing}   color="text-red-700     bg-red-50     border-red-200"     />
        <SummaryTile label="Ready to Serve" count={counts.ready}       color="text-blue-700    bg-blue-50    border-blue-200"    pulse={counts.ready > 0} />
        <SummaryTile label="Served"         count={counts.served}      color="text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700" />
        <SummaryTile
          label="Awaiting Pay"
          count={counts.awaitingPay}
          color={counts.awaitingPay > 0
            ? "text-orange-700 bg-orange-50 border-orange-300"
            : "text-slate-500 bg-slate-50 border-slate-200"
          }
          pulse={counts.awaitingPay > 0}
        />
      </div>

      {/* ── Filter chips ────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-slate-400 dark:text-slate-500 mr-1">
          <SlidersHorizontal className="w-3 h-3" strokeWidth={2.5} />
          Filter
        </span>

        {FILTER_OPTIONS.map((opt) => {
          const isActive = filter === opt;
          const n = countFor(opt);
          return (
            <button
              key={opt}
              onClick={() => setFilter(opt)}
              className={`
                flex items-center gap-1.5 px-3 py-1.5 rounded-xl
                border text-[11px] font-bold
                transition-all duration-150
                ${isActive ? ACTIVE_CHIP[opt] : IDLE_CHIP[opt]}
              `}
            >
              {FILTER_LABELS[opt]}
              <span className={`
                text-[9px] font-black px-1.5 py-[1px] rounded-full
                ${isActive ? "bg-white/25" : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400"}
              `}>
                {n}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Table grid ──────────────────────────────────────────────────── */}
      {loading && tables.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border-2 border-slate-100 shadow-sm h-48 animate-pulse" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-400 dark:text-slate-500 gap-3">
          <span className="text-5xl">🍽️</span>
          <p className="text-[13px] font-medium">No tables match this filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {visible.map((table) => (
            <TableCard
              key={table.id}
              table={table}
              now={now}
              onClearSeat={handleClearSeat}
            />
          ))}
        </div>
      )}
    </div>
  );
}
