"use client";

import { Loader2, WifiOff, LayoutGrid, RefreshCw } from "lucide-react";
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
  tables, stats, fetchStatus, fetchError, now, onRefresh,
}: Props) {
  return (
    <>
      <div className="mb-5">
        <StatRow stats={stats} />
      </div>

      {fetchStatus === "loading" && (
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-slate-400 dark:text-slate-500">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-50 to-white dark:from-slate-800 dark:to-slate-800/60 border border-orange-100 dark:border-slate-700 shadow-[0_8px_20px_-8px_rgba(249,115,22,0.25)] flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#f97316]" strokeWidth={2} />
          </div>
          <p className="text-[13px] font-semibold">Loading tables…</p>
        </div>
      )}

      {fetchStatus === "error" && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-50 to-white dark:from-slate-800 dark:to-slate-800/60 border border-red-100 dark:border-red-900/30 shadow-[0_8px_20px_-8px_rgba(239,68,68,0.25)] flex items-center justify-center">
            <WifiOff className="w-6 h-6 text-red-400 dark:text-red-500" strokeWidth={1.75} />
          </div>
          <div className="text-center">
            <p className="text-[14px] font-bold text-slate-700 dark:text-slate-300">Couldn&apos;t load tables</p>
            <p className="text-[12px] text-slate-400 dark:text-slate-500 mt-1">{fetchError}</p>
          </div>
          <button
            onClick={onRefresh}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={2.5} />
            Retry
          </button>
        </div>
      )}

      {fetchStatus === "ready" && (
        tables.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-orange-50 to-white dark:from-slate-800 dark:to-slate-800/60 border border-orange-100 dark:border-slate-700 shadow-[0_10px_24px_-10px_rgba(249,115,22,0.25)] flex items-center justify-center">
              <LayoutGrid className="w-7 h-7 text-[#f97316]" strokeWidth={1.75} />
            </div>
            <p className="text-[15px] font-bold text-slate-700 dark:text-slate-300">No active tables</p>
            <p className="text-[13px] text-slate-400 dark:text-slate-500 text-center max-w-xs">
              The manager hasn&apos;t generated QR codes yet
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sortOverview(tables).map((table) => (
              <TableOverviewCard
                key={table.id}
                table={table}
                now={now}
              />
            ))}
          </div>
        )
      )}
    </>
  );
}
