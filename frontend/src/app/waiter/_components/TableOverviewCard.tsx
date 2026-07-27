"use client";

import { Clock, ChefHat, UserCheck, DoorOpen, Armchair, ClipboardList, Flame, BellRing, Receipt, CheckCircle2 } from "lucide-react";
import type { ElementType } from "react";
import type { TableData, TableStatus } from "@/types";
import { formatElapsed } from "@/lib/utils";

interface StatusStyle {
  label:    string;
  icon:     ElementType;
  cardBg:   string;
  border:   string;
  accent:   string;
  dot:      string;
  badge:    string;
  badgeBg:  string;
  pulse:    boolean;
}

const STATUS: Record<TableStatus, StatusStyle> = {
  AVAILABLE: {
    label:   "Available",
    icon:    DoorOpen,
    cardBg:  "bg-gradient-to-b from-emerald-50/60 to-white dark:from-slate-800 dark:to-slate-800/70",
    border:  "border-emerald-200/60 dark:border-emerald-800/30",
    accent:  "from-emerald-400 to-emerald-500",
    dot:     "bg-emerald-400",
    badge:   "text-emerald-700 dark:text-emerald-400",
    badgeBg: "bg-emerald-50 dark:bg-emerald-900/25 border-emerald-200/70 dark:border-emerald-700/40",
    pulse:   false,
  },
  SEATED: {
    label:   "Seated",
    icon:    Armchair,
    cardBg:  "bg-gradient-to-b from-yellow-50/70 to-white dark:from-slate-800 dark:to-slate-800/70",
    border:  "border-yellow-200/70 dark:border-yellow-700/30",
    accent:  "from-yellow-400 to-amber-400",
    dot:     "bg-yellow-400",
    badge:   "text-yellow-700 dark:text-yellow-400",
    badgeBg: "bg-yellow-50 dark:bg-yellow-900/25 border-yellow-200/70 dark:border-yellow-700/40",
    pulse:   true,
  },
  ORDERED: {
    label:   "Ordered",
    icon:    ClipboardList,
    cardBg:  "bg-gradient-to-b from-amber-50/60 to-white dark:from-slate-800 dark:to-slate-800/70",
    border:  "border-amber-200/70 dark:border-amber-700/30",
    accent:  "from-amber-400 to-orange-400",
    dot:     "bg-amber-400",
    badge:   "text-amber-700 dark:text-amber-400",
    badgeBg: "bg-amber-50 dark:bg-amber-900/25 border-amber-200/70 dark:border-amber-700/40",
    pulse:   false,
  },
  PREPARING: {
    label:   "Preparing",
    icon:    Flame,
    cardBg:  "bg-gradient-to-b from-orange-50/70 to-white dark:from-slate-800 dark:to-slate-800/70",
    border:  "border-orange-200/70 dark:border-orange-700/30",
    accent:  "from-orange-400 to-orange-500",
    dot:     "bg-orange-400",
    badge:   "text-orange-700 dark:text-orange-400",
    badgeBg: "bg-orange-50 dark:bg-orange-900/25 border-orange-200/70 dark:border-orange-700/40",
    pulse:   true,
  },
  READY: {
    label:   "Ready to Serve",
    icon:    BellRing,
    cardBg:  "bg-gradient-to-b from-blue-50/70 to-white dark:from-slate-800 dark:to-slate-800/70",
    border:  "border-blue-200/80 dark:border-blue-700/30",
    accent:  "from-blue-400 to-blue-600",
    dot:     "bg-blue-500",
    badge:   "text-blue-700 dark:text-blue-400",
    badgeBg: "bg-blue-50 dark:bg-blue-900/25 border-blue-200/80 dark:border-blue-700/40",
    pulse:   true,
  },
  PAID: {
    label:   "Awaiting Payment",
    icon:    Receipt,
    cardBg:  "bg-gradient-to-b from-red-50/60 to-white dark:from-slate-800 dark:to-slate-800/70",
    border:  "border-red-200/70 dark:border-red-700/30",
    accent:  "from-red-400 to-red-500",
    dot:     "bg-red-400",
    badge:   "text-red-700 dark:text-red-400",
    badgeBg: "bg-red-50 dark:bg-red-900/25 border-red-200/70 dark:border-red-700/40",
    pulse:   true,
  },
};

// status === "PAID" is overloaded: it also covers tables whose payment has
// already been completed (table.hasPaid). Those should read "Paid", not
// "Awaiting Payment".
const PAID_SETTLED: StatusStyle = {
  label:   "Paid",
  icon:    CheckCircle2,
  cardBg:  "bg-gradient-to-b from-slate-50/70 to-white dark:from-slate-800 dark:to-slate-800/70",
  border:  "border-slate-200/70 dark:border-slate-700/30",
  accent:  "from-slate-300 to-slate-400 dark:from-slate-600 dark:to-slate-500",
  dot:     "bg-slate-300 dark:bg-slate-600",
  badge:   "text-slate-600 dark:text-slate-400",
  badgeBg: "bg-slate-50 dark:bg-slate-900/25 border-slate-200/70 dark:border-slate-700/40",
  pulse:   false,
};

interface Props {
  table: TableData;
  now:   number;
}

export function TableOverviewCard({ table, now }: Props) {
  const s       = table.status === "PAID" && table.hasPaid ? PAID_SETTLED : STATUS[table.status];
  const elapsed = formatElapsed(table.statusSince, now);
  const StatusIcon = s.icon;

  const elapsedLabel =
    table.status === "AVAILABLE" ? `Free for ${elapsed}` :
    table.status === "SEATED"    ? `${elapsed}` :
    table.status === "PAID"      ? `${elapsed}` :
    `${elapsed}`;

  const hasOrders  = table.orderItems.length > 0;
  const waiterName = table.assignedWaiterNames?.join(", ") ?? null;

  return (
    <div className={`
      relative rounded-[20px] border ${s.border} ${s.cardBg}
      shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_28px_-12px_rgba(15,23,42,0.16)]
      dark:shadow-[0_1px_2px_rgba(0,0,0,0.30),0_10px_28px_-12px_rgba(0,0,0,0.55)]
      overflow-hidden
    `}>
      {/* Top gradient accent */}
      <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${s.accent} ${s.pulse ? "opacity-95" : "opacity-60"}`} />

      {/* Subtle premium sheen */}
      <div className="pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/40 dark:bg-white/[0.03] blur-2xl" />

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="relative pl-5 pr-4 pt-4 pb-3 flex items-start justify-between gap-3">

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
          <div className={`flex items-center gap-1.5 px-3 py-[5px] rounded-full border shadow-sm ${s.badgeBg}`}>
            <StatusIcon className={`w-3 h-3 flex-shrink-0 ${s.badge} ${s.pulse ? "animate-pulse" : ""}`} strokeWidth={2.25} />
            <span className={`text-[11px] font-bold ${s.badge}`}>
              {s.label}
            </span>
          </div>
          {/* Elapsed */}
          <div className="flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 pr-1">
            <Clock className="w-3 h-3 flex-shrink-0" strokeWidth={2} />
            <span className="tabular-nums font-medium">{elapsedLabel}</span>
          </div>
        </div>
      </div>

      {/* ── Divider ───────────────────────────────────────────────────────── */}
      <div className="mx-4 h-px bg-gradient-to-r from-transparent via-slate-200 dark:via-slate-700/60 to-transparent" />

      {/* ── Body ─────────────────────────────────────────────────────────── */}
      <div className="relative pl-5 pr-4 pt-2.5 pb-4 space-y-2">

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
          <p className="text-[12px] text-yellow-600 dark:text-yellow-400 font-medium pl-0.5">
            Awaiting order…
          </p>
        )}

        {!hasOrders && table.status === "AVAILABLE" && (
          <p className="text-[12px] text-slate-300 dark:text-slate-600 italic pl-0.5">No orders</p>
        )}

        {hasOrders && table.status !== "SEATED" && (
          <ul className="space-y-1.5">
            {table.orderItems.slice(0, 5).map((item, i) => {
              const isReady   = item.status === "READY";
              const isCooking = item.status === "COOKING";
              return (
                <li key={item.id ?? i} className="flex items-center gap-2 min-w-0">
                  <span className={`
                    h-[6px] w-[6px] rounded-full flex-shrink-0
                    ${isReady   ? "bg-blue-400 animate-pulse ring-4 ring-blue-100 dark:ring-blue-900/30"
                    : isCooking ? "bg-orange-400 animate-pulse ring-4 ring-orange-100 dark:ring-orange-900/30"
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
              <li className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 pl-4">
                +{table.orderItems.length - 5} more items
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
