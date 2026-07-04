"use client";

import { Clock, ChefHat, UserCheck } from "lucide-react";
import type { TableData, TableStatus } from "@/types";
import { formatElapsed } from "@/lib/utils";

interface StatusStyle {
  label:    string;
  cardBg:   string;
  border:   string;
  accent:   string;
  dot:      string;
  badge:    string;
  pulse:    boolean;
}

const STATUS: Record<TableStatus, StatusStyle> = {
  AVAILABLE: {
    label:   "Available",
    cardBg:  "bg-emerald-50/40 dark:bg-slate-800/80",
    border:  "border-emerald-200/60 dark:border-emerald-800/30",
    accent:  "bg-emerald-400",
    dot:     "bg-emerald-400",
    badge:   "text-emerald-600 border-emerald-300 dark:text-emerald-400 dark:border-emerald-700/50",
    pulse:   false,
  },
  SEATED: {
    label:   "Seated",
    cardBg:  "bg-yellow-50/50 dark:bg-slate-800/80",
    border:  "border-yellow-200/70 dark:border-yellow-700/30",
    accent:  "bg-yellow-400",
    dot:     "bg-yellow-400",
    badge:   "text-yellow-600 border-yellow-300 dark:text-yellow-400 dark:border-yellow-700/50",
    pulse:   true,
  },
  ORDERED: {
    label:   "Ordered",
    cardBg:  "bg-amber-50/40 dark:bg-slate-800/80",
    border:  "border-amber-200/70 dark:border-amber-700/30",
    accent:  "bg-amber-400",
    dot:     "bg-amber-400",
    badge:   "text-amber-600 border-amber-300 dark:text-amber-400 dark:border-amber-700/50",
    pulse:   false,
  },
  PREPARING: {
    label:   "Preparing",
    cardBg:  "bg-orange-50/40 dark:bg-slate-800/80",
    border:  "border-orange-200/70 dark:border-orange-700/30",
    accent:  "bg-orange-400",
    dot:     "bg-orange-400",
    badge:   "text-orange-600 border-orange-300 dark:text-orange-400 dark:border-orange-700/50",
    pulse:   true,
  },
  READY: {
    label:   "Ready to Serve",
    cardBg:  "bg-blue-50/40 dark:bg-slate-800/80",
    border:  "border-blue-200/80 dark:border-blue-700/30",
    accent:  "bg-blue-500",
    dot:     "bg-blue-500",
    badge:   "text-blue-600 border-blue-300 dark:text-blue-400 dark:border-blue-700/50",
    pulse:   true,
  },
  PAID: {
    label:   "Awaiting Payment",
    cardBg:  "bg-red-50/40 dark:bg-slate-800/80",
    border:  "border-red-200/70 dark:border-red-700/30",
    accent:  "bg-red-400",
    dot:     "bg-red-400",
    badge:   "text-red-600 border-red-300 dark:text-red-400 dark:border-red-700/50",
    pulse:   true,
  },
};

// status === "PAID" is overloaded: it also covers tables whose payment has
// already been completed (table.hasPaid). Those should read "Paid", not
// "Awaiting Payment".
const PAID_SETTLED: StatusStyle = {
  label:   "Paid",
  cardBg:  "bg-slate-50/40 dark:bg-slate-800/80",
  border:  "border-slate-200/70 dark:border-slate-700/30",
  accent:  "bg-slate-300 dark:bg-slate-600",
  dot:     "bg-slate-300 dark:bg-slate-600",
  badge:   "text-slate-500 border-slate-300 dark:text-slate-400 dark:border-slate-700/50",
  pulse:   false,
};

interface Props {
  table: TableData;
  now:   number;
}

export function TableOverviewCard({ table, now }: Props) {
  const s       = table.status === "PAID" && table.hasPaid ? PAID_SETTLED : STATUS[table.status];
  const elapsed = formatElapsed(table.statusSince, now);

  const elapsedLabel =
    table.status === "AVAILABLE" ? `Free for ${elapsed}` :
    table.status === "SEATED"    ? `${elapsed}` :
    table.status === "PAID"      ? `${elapsed}` :
    `${elapsed}`;

  const hasOrders  = table.orderItems.length > 0;
  const waiterName = table.assignedWaiterNames?.join(", ") ?? null;

  return (
    <div className={`
      relative rounded-2xl border ${s.border} ${s.cardBg}
      shadow-[0_1px_8px_rgba(0,0,0,0.05)] dark:shadow-[0_1px_12px_rgba(0,0,0,0.20)]
      overflow-hidden
    `}>
      {/* Left accent bar */}
      <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${s.accent} ${s.pulse ? "opacity-90" : "opacity-50"}`} />

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="pl-5 pr-4 pt-4 pb-3 flex items-start justify-between gap-3">

        {/* Table number */}
        <div>
          <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-slate-400 dark:text-slate-500 mb-0.5">
            Table
          </p>
          <p
            className="text-[2.8rem] font-bold leading-none text-slate-800 dark:text-slate-100"
            style={{ fontFamily: "var(--font-cormorant),'Cormorant Garamond',Georgia,serif", letterSpacing: "-0.01em" }}
          >
            {table.tableNumber || "—"}
          </p>
        </div>

        {/* Status + time */}
        <div className="flex flex-col items-end gap-1.5 pt-0.5">
          {/* Status pill */}
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${s.dot} ${s.pulse ? "animate-pulse" : ""}`} />
            <span className={`text-[11px] font-semibold px-3 py-[3px] rounded-full border bg-white/60 dark:bg-slate-900/30 ${s.badge}`}>
              {s.label}
            </span>
          </div>
          {/* Elapsed */}
          <div className="flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
            <Clock className="w-3 h-3 flex-shrink-0" strokeWidth={2} />
            <span className="tabular-nums font-medium">{elapsedLabel}</span>
          </div>
        </div>
      </div>

      {/* ── Divider ───────────────────────────────────────────────────────── */}
      <div className="mx-4 h-px bg-slate-100 dark:bg-slate-700/50" />

      {/* ── Body ─────────────────────────────────────────────────────────── */}
      <div className="pl-5 pr-4 pt-2.5 pb-4 space-y-2">

        {/* Waiter name */}
        {waiterName && (
          <div className="flex items-center gap-1.5">
            <UserCheck className="w-3 h-3 text-slate-300 dark:text-slate-600 flex-shrink-0" strokeWidth={2} />
            <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate">
              {waiterName}
            </span>
          </div>
        )}

        {/* Order ref */}
        {table.orderId && (
          <div className="flex items-center gap-1.5">
            <ChefHat className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 flex-shrink-0" strokeWidth={1.5} />
            <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-slate-300 dark:text-slate-600">
              {table.orderId}
            </span>
          </div>
        )}

        {/* Items */}
        {table.status === "SEATED" && (
          <p className="text-[12px] text-yellow-500 dark:text-yellow-400 font-medium pl-0.5">
            Awaiting order…
          </p>
        )}

        {!hasOrders && table.status === "AVAILABLE" && (
          <p className="text-[12px] text-slate-300 dark:text-slate-600 italic pl-0.5">No orders</p>
        )}

        {hasOrders && table.status !== "SEATED" && (
          <ul className="space-y-1">
            {table.orderItems.slice(0, 5).map((item, i) => {
              const isReady   = item.status === "READY";
              const isCooking = item.status === "COOKING";
              return (
                <li key={item.id ?? i} className="flex items-center gap-2 min-w-0">
                  <span className={`
                    h-[6px] w-[6px] rounded-full flex-shrink-0
                    ${isReady   ? "bg-blue-400 animate-pulse"
                    : isCooking ? "bg-orange-400 animate-pulse"
                    : "bg-slate-300 dark:bg-slate-600"}
                  `} />
                  <span className={`
                    text-[12px] leading-snug truncate
                    ${isReady   ? "font-semibold text-blue-600 dark:text-blue-400"
                    : isCooking ? "text-orange-500 dark:text-orange-400"
                    : "text-slate-600 dark:text-slate-300"}
                  `}>
                    <span className="font-black">{item.quantity}×</span> {item.name}
                    {item.notes && (
                      <span className="ml-1 text-[10px] text-slate-400 dark:text-slate-500 italic">· {item.notes}</span>
                    )}
                  </span>
                </li>
              );
            })}
            {table.orderItems.length > 5 && (
              <li className="text-[10px] text-slate-400 dark:text-slate-500 pl-4">
                +{table.orderItems.length - 5} more items
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
