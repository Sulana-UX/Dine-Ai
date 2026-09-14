"use client";

import { useState, useMemo } from "react";
import {
  ClipboardList,
  ChefHat,
  Banknote,
  Clock,
  ChevronDown,
  Hash,
  Utensils,
  CheckCircle2,
  Sparkles,
  Flame,
  Hourglass,
} from "lucide-react";
import type { TableData } from "@/types";
import { TableGrid } from "./TableGrid";
import { formatElapsed } from "@/lib/utils";

export type MyOrdersFilter = "all" | "active" | "awaiting";

interface Props {
  activeTables:          TableData[];
  awaitingPaymentTables: TableData[];
  now:                   number;
  onMarkServed:          (id: string) => void;
  onAckWaiter:           (id: string) => void;
  onRequestBill:         (id: string) => void;
  onMarkItemServed:      (itemId: number) => Promise<void>;
}

function AwaitingPaymentCard({ table, now }: { table: TableData; now: number }) {
  const [expanded, setExpanded] = useState(false);
  const elapsed   = formatElapsed(table.statusSince, now);
  const itemCount = table.orderItems.length;

  return (
    <div
      className={`
        relative rounded-2xl overflow-hidden
        bg-white dark:bg-slate-900
        border border-amber-500/30 dark:border-amber-500/20
        shadow-md transition-all duration-200
        ${expanded ? "shadow-lg ring-1 ring-amber-500/30" : ""}
      `}
    >
      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-amber-500" />

      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-4 pl-5 pr-4 py-4 text-left hover:bg-amber-50/40 dark:hover:bg-slate-800/50 transition-colors duration-150"
      >
        <div className="w-11 h-11 rounded-xl bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/30 flex items-center justify-center flex-shrink-0">
          <Banknote className="w-5 h-5 text-amber-600 dark:text-amber-400" strokeWidth={2} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="text-[9px] font-bold tracking-[0.25em] uppercase text-slate-400 dark:text-slate-500">
              Table
            </span>
            <span
              className="text-[1.8rem] font-bold leading-none text-slate-900 dark:text-white"
              style={{ fontFamily: "var(--font-cormorant),'Cormorant Garamond',Georgia,serif" }}
            >
              {table.tableNumber}
            </span>
          </div>
          <div className="flex items-center gap-1 mt-0.5">
            <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0" strokeWidth={2} />
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold tabular-nums">
              Served {elapsed} ago
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-[10px] font-black tracking-wider px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300/40 dark:border-amber-700/40 whitespace-nowrap">
            Awaiting Payment
          </span>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 dark:text-slate-500 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
            strokeWidth={2.5}
          />
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 dark:border-slate-800 pl-5 pr-4 pt-3.5 pb-4 space-y-2.5 bg-slate-50/50 dark:bg-slate-900/50">
          {itemCount === 0 ? (
            <p className="text-[12px] text-slate-400 dark:text-slate-500 italic py-1">
              No item details available
            </p>
          ) : (
            <ul className="space-y-1.5">
              {table.orderItems.map((item, i) => (
                <li
                  key={item.id ?? i}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 shadow-sm"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400 dark:bg-amber-500 flex-shrink-0" />
                  <span className="text-[12px] font-black text-slate-700 dark:text-slate-300 flex-shrink-0 tabular-nums">
                    {item.quantity}×
                  </span>
                  <span className="text-[12px] font-bold text-slate-800 dark:text-slate-200 flex-1 leading-snug">
                    {item.name}
                    {item.notes && (
                      <span className="ml-1.5 text-[11px] text-slate-400 dark:text-slate-500 italic font-normal">
                        · {item.notes}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {table.orderId && (
            <div className="flex items-center gap-1.5 pt-1">
              <Hash className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 flex-shrink-0" strokeWidth={2} />
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
                Order #{table.orderId}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function MyOrdersView({
  activeTables,
  awaitingPaymentTables,
  now,
  onMarkServed,
  onAckWaiter,
  onRequestBill,
  onMarkItemServed,
}: Props) {
  const [filter, setFilter] = useState<MyOrdersFilter>("all");

  const totalAssignedCount = activeTables.length + awaitingPaymentTables.length;

  const readyCount = useMemo(
    () => activeTables.filter((t) => t.status === "READY").length,
    [activeTables]
  );
  const preparingCount = useMemo(
    () => activeTables.filter((t) => t.status === "PREPARING").length,
    [activeTables]
  );

  return (
    <div className="flex flex-col gap-5 pb-28 max-w-3xl mx-auto w-full font-poppins">
      {/* ── Header Title & Filter Bar ────────────────────────────────────── */}
      <div className="flex flex-col gap-3.5">
        <div>
          <h1 className="text-[22px] sm:text-[24px] font-black text-slate-900 dark:text-white tracking-tight leading-none">
            My Floor Orders
          </h1>
          <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
            Live kitchen preparation stages and food service for your assigned tables
          </p>
        </div>

        {/* ── Segmented Category Filter ──────────────────────────────────── */}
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
            <span>All Assigned</span>
            {totalAssignedCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-black">
                {totalAssignedCount}
              </span>
            )}
          </button>

          {/* Active Orders */}
          <button
            onClick={() => setFilter("active")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
              filter === "active"
                ? "bg-[#f97316] text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Active Orders</span>
            {activeTables.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-white text-[#ea580c] text-[10px] font-black">
                {activeTables.length}
              </span>
            )}
          </button>

          {/* Awaiting Payment */}
          <button
            onClick={() => setFilter("awaiting")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
              filter === "awaiting"
                ? "bg-amber-500 text-slate-950 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Hourglass className="w-3.5 h-3.5" />
            <span>Awaiting Payment</span>
            {awaitingPaymentTables.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-slate-950 text-amber-400 text-[10px] font-black">
                {awaitingPaymentTables.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── Empty State ──────────────────────────────────────────────────── */}
      {totalAssignedCount === 0 && (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
          <div className="w-16 h-16 rounded-3xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
            <ClipboardList className="w-8 h-8 text-slate-400 dark:text-slate-500" strokeWidth={1.5} />
          </div>
          <h3 className="text-[17px] font-bold text-slate-900 dark:text-white">
            No Active Orders Assigned
          </h3>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 max-w-xs mt-1">
            New orders from your assigned tables will appear here automatically.
          </p>
        </div>
      )}

      {/* ── Active Orders Section ───────────────────────────────────────── */}
      {(filter === "all" || filter === "active") && activeTables.length > 0 && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-black tracking-[0.15em] uppercase text-[#f97316] flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              Kitchen & Food Prep ({activeTables.length})
            </span>
          </div>

          <div className="space-y-5">
            {/* 1. Ready to Serve Subgroup */}
            {activeTables.some((t) => t.status === "READY") && (
              <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-500/25 shadow-sm">
                <div className="flex items-center gap-2 mb-3.5">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500" />
                  </span>
                  <p className="text-[11px] font-black tracking-[0.15em] uppercase text-blue-600 dark:text-blue-400">
                    Dishes Ready to Serve ({readyCount})
                  </p>
                </div>
                <TableGrid
                  tables={activeTables.filter((t) => t.status === "READY")}
                  now={now}
                  onMarkServed={onMarkServed}
                  onAckWaiter={onAckWaiter}
                  onRequestBill={onRequestBill}
                  onMarkItemServed={onMarkItemServed}
                  emptyMessage=""
                />
              </div>
            )}

            {/* 2. Preparing Subgroup */}
            {activeTables.some((t) => t.status === "PREPARING") && (
              <div>
                <div className="flex items-center gap-2 mb-3 px-1">
                  <ChefHat className="w-3.5 h-3.5 text-orange-500" strokeWidth={2.5} />
                  <p className="text-[11px] font-black tracking-[0.15em] uppercase text-orange-500 dark:text-orange-400">
                    Preparing in Kitchen ({preparingCount})
                  </p>
                </div>
                <TableGrid
                  tables={activeTables.filter((t) => t.status === "PREPARING")}
                  now={now}
                  onMarkServed={onMarkServed}
                  onAckWaiter={onAckWaiter}
                  onRequestBill={onRequestBill}
                  onMarkItemServed={onMarkItemServed}
                  emptyMessage=""
                />
              </div>
            )}

            {/* 3. Ordered Subgroup */}
            {activeTables.some((t) => t.status === "ORDERED") && (
              <div>
                <div className="flex items-center gap-2 mb-3 px-1">
                  <ClipboardList className="w-3.5 h-3.5 text-amber-500" strokeWidth={2.5} />
                  <p className="text-[11px] font-black tracking-[0.15em] uppercase text-amber-500 dark:text-amber-400">
                    Just Ordered (Queued)
                  </p>
                </div>
                <TableGrid
                  tables={activeTables.filter((t) => t.status === "ORDERED")}
                  now={now}
                  onMarkServed={onMarkServed}
                  onAckWaiter={onAckWaiter}
                  onRequestBill={onRequestBill}
                  onMarkItemServed={onMarkItemServed}
                  emptyMessage=""
                />
              </div>
            )}

            {/* 4. Seated Subgroup */}
            {activeTables.some((t) => t.status === "SEATED") && (
              <div>
                <div className="flex items-center gap-2 mb-3 px-1">
                  <Utensils className="w-3.5 h-3.5 text-slate-400" strokeWidth={2.5} />
                  <p className="text-[11px] font-black tracking-[0.15em] uppercase text-slate-400 dark:text-slate-500">
                    Guests Seated
                  </p>
                </div>
                <TableGrid
                  tables={activeTables.filter((t) => t.status === "SEATED")}
                  now={now}
                  onMarkServed={onMarkServed}
                  onAckWaiter={onAckWaiter}
                  onRequestBill={onRequestBill}
                  onMarkItemServed={onMarkItemServed}
                  emptyMessage=""
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Awaiting Payment Section ────────────────────────────────────── */}
      {(filter === "all" || filter === "awaiting") && awaitingPaymentTables.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-black tracking-[0.15em] uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <Banknote className="w-3.5 h-3.5" />
              Awaiting Payment Settlement ({awaitingPaymentTables.length})
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {awaitingPaymentTables.map((table) => (
              <AwaitingPaymentCard key={table.id} table={table} now={now} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
