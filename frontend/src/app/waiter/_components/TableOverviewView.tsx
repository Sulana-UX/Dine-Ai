"use client";

import { useState, useMemo } from "react";
import { Loader2, WifiOff, LayoutGrid, RefreshCw, DoorOpen, Flame, Receipt, Users } from "lucide-react";
import type { TableData, TableStatus } from "@/types";
import type { FetchStatus } from "../_hooks/useWaiterLiveTables";
import { StatRow } from "./StatRow";
import { TableOverviewCard } from "./TableOverviewCard";

const STATUS_PRIORITY: Record<TableStatus, number> = {
  READY:     1,
  ORDERED:   2,
  SEATED:    3,
  PREPARING: 4,
  PAID:      5,
  AVAILABLE: 6,
};

function sortOverview(tables: TableData[]): TableData[] {
  const isNumeric = (n: string | number) => /^\d+$/.test(String(n));
  const named   = tables.filter((t) => !isNumeric(t.tableNumber));
  const numeric = tables.filter((t) =>  isNumeric(t.tableNumber));
  named.sort((a, b) => (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9));
  numeric.sort((a, b) => Number(a.tableNumber) - Number(b.tableNumber));
  return [...named, ...numeric];
}

export type OverviewFilter = "all" | "available" | "occupied" | "awaiting";

interface Props {
  tables:           TableData[];
  stats:            Record<string, number>;
  fetchStatus:      FetchStatus;
  fetchError:       string | null;
  now:              number;
  onMarkServed:     (id: string) => void;
  onAckWaiter:      (id: string) => void;
  onRequestBill:    (id: string) => void;
  onMarkItemServed: (itemId: number) => Promise<void>;
  onRefresh:        () => void;
}

export function TableOverviewView({
  tables,
  stats,
  fetchStatus,
  fetchError,
  now,
  onRefresh,
}: Props) {
  const [filter, setFilter] = useState<OverviewFilter>("all");

  const availableTables = useMemo(() => tables.filter((t) => t.status === "AVAILABLE"), [tables]);
  const occupiedTables = useMemo(
    () => tables.filter((t) => ["SEATED", "ORDERED", "PREPARING", "READY"].includes(t.status)),
    [tables]
  );
  const awaitingPaymentTables = useMemo(() => tables.filter((t) => t.status === "PAID"), [tables]);

  const filteredTables = useMemo(() => {
    if (filter === "available") return availableTables;
    if (filter === "occupied") return occupiedTables;
    if (filter === "awaiting") return awaitingPaymentTables;
    return tables;
  }, [filter, tables, availableTables, occupiedTables, awaitingPaymentTables]);

  const sortedList = useMemo(() => sortOverview(filteredTables), [filteredTables]);

  return (
    <div className="flex flex-col gap-5 pb-28 max-w-3xl mx-auto w-full font-poppins">
      {/* ── Top Header Banner & Actions ─────────────────────────────────── */}
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[22px] sm:text-[24px] font-black text-slate-900 dark:text-white tracking-tight leading-none">
              Floor Overview
            </h1>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
              Real-time occupancy and status across all dining tables
            </p>
          </div>

          <button
            onClick={onRefresh}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors shadow-sm"
            title="Refresh floor status"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* ── Status Metrics Bar ───────────────────────────────────────────── */}
        <StatRow stats={stats} />

        {/* ── Filter Segmented Tabs ────────────────────────────────────────── */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80 backdrop-blur-md overflow-x-auto no-scrollbar border border-slate-300/50 dark:border-slate-700/60 shadow-inner">
          {/* All */}
          <button
            onClick={() => setFilter("all")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
              filter === "all"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <span>All Tables</span>
            {tables.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-black">
                {tables.length}
              </span>
            )}
          </button>

          {/* Available */}
          <button
            onClick={() => setFilter("available")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
              filter === "available"
                ? "bg-emerald-500 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span>Available</span>
            {availableTables.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-white text-emerald-600 text-[10px] font-black">
                {availableTables.length}
              </span>
            )}
          </button>

          {/* Occupied / In Prep */}
          <button
            onClick={() => setFilter("occupied")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
              filter === "occupied"
                ? "bg-[#f97316] text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Occupied</span>
            {occupiedTables.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-white text-[#ea580c] text-[10px] font-black">
                {occupiedTables.length}
              </span>
            )}
          </button>

          {/* Awaiting Payment */}
          <button
            onClick={() => setFilter("awaiting")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
              filter === "awaiting"
                ? "bg-rose-500 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Awaiting Payment</span>
            {awaitingPaymentTables.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-white text-rose-600 text-[10px] font-black">
                {awaitingPaymentTables.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── Loading State ────────────────────────────────────────────────── */}
      {fetchStatus === "loading" && (
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-slate-400 dark:text-slate-500">
          <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#f97316]" strokeWidth={2.5} />
          </div>
          <p className="text-[13px] font-semibold">Updating floor layout…</p>
        </div>
      )}

      {/* ── Error State ──────────────────────────────────────────────────── */}
      {fetchStatus === "error" && (
        <div className="flex flex-col items-center justify-center py-16 gap-4 text-center rounded-3xl bg-white dark:bg-slate-900 border border-red-500/20 shadow-sm p-6">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center">
            <WifiOff className="w-6 h-6" strokeWidth={2} />
          </div>
          <div>
            <p className="text-[15px] font-bold text-slate-900 dark:text-white">Couldn&apos;t load floor tables</p>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">{fetchError}</p>
          </div>
          <button
            onClick={onRefresh}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[12px] font-bold bg-[#f97316] text-white shadow-md transition-all active:scale-95"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Connection
          </button>
        </div>
      )}

      {/* ── Ready State (Cards Grid) ─────────────────────────────────────── */}
      {fetchStatus === "ready" && (
        sortedList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm p-6">
            <div className="w-16 h-16 rounded-3xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
              <LayoutGrid className="w-8 h-8 text-[#f97316]" strokeWidth={1.8} />
            </div>
            <p className="text-[16px] font-bold text-slate-900 dark:text-white">No Tables Match This Filter</p>
            <p className="text-[13px] text-slate-500 dark:text-slate-400 max-w-xs">
              Try switching back to &quot;All Tables&quot; to see the entire dining room.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {sortedList.map((table) => (
              <TableOverviewCard key={table.id} table={table} now={now} />
            ))}
          </div>
        )
      )}
    </div>
  );
}
