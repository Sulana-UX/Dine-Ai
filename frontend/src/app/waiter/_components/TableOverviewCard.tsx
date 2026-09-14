"use client";

import {
  Clock,
  ChefHat,
  UserCheck,
  DoorOpen,
  Armchair,
  ClipboardList,
  Flame,
  BellRing,
  Receipt,
  CheckCircle2,
  Users,
} from "lucide-react";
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
    cardBg:  "bg-white dark:bg-slate-900",
    border:  "border-emerald-500/30 dark:border-emerald-500/20",
    accent:  "bg-emerald-500",
    dot:     "bg-emerald-400",
    badge:   "text-emerald-700 dark:text-emerald-400",
    badgeBg: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/40",
    pulse:   false,
  },
  SEATED: {
    label:   "Seated",
    icon:    Armchair,
    cardBg:  "bg-white dark:bg-slate-900",
    border:  "border-yellow-500/30 dark:border-yellow-500/20",
    accent:  "bg-yellow-500",
    dot:     "bg-yellow-400",
    badge:   "text-yellow-800 dark:text-yellow-400",
    badgeBg: "bg-yellow-50 dark:bg-yellow-950/50 border-yellow-200 dark:border-yellow-800/40",
    pulse:   true,
  },
  ORDERED: {
    label:   "Ordered",
    icon:    ClipboardList,
    cardBg:  "bg-white dark:bg-slate-900",
    border:  "border-amber-500/30 dark:border-amber-500/20",
    accent:  "bg-amber-500",
    dot:     "bg-amber-400",
    badge:   "text-amber-800 dark:text-amber-400",
    badgeBg: "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/40",
    pulse:   false,
  },
  PREPARING: {
    label:   "Preparing",
    icon:    Flame,
    cardBg:  "bg-white dark:bg-slate-900",
    border:  "border-orange-500/30 dark:border-orange-500/20",
    accent:  "bg-orange-500",
    dot:     "bg-orange-400",
    badge:   "text-orange-800 dark:text-orange-400",
    badgeBg: "bg-orange-50 dark:bg-orange-950/50 border-orange-200 dark:border-orange-800/40",
    pulse:   true,
  },
  READY: {
    label:   "Ready to Serve",
    icon:    BellRing,
    cardBg:  "bg-white dark:bg-slate-900",
    border:  "border-blue-500/35 dark:border-blue-500/25",
    accent:  "bg-blue-500",
    dot:     "bg-blue-500",
    badge:   "text-blue-700 dark:text-blue-400",
    badgeBg: "bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800/40",
    pulse:   true,
  },
  PAID: {
    label:   "Awaiting Payment",
    icon:    Receipt,
    cardBg:  "bg-white dark:bg-slate-900",
    border:  "border-rose-500/30 dark:border-rose-500/20",
    accent:  "bg-rose-500",
    dot:     "bg-rose-400",
    badge:   "text-rose-700 dark:text-rose-400",
    badgeBg: "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/40",
    pulse:   true,
  },
};

const PAID_SETTLED: StatusStyle = {
  label:   "Settled & Paid",
  icon:    CheckCircle2,
  cardBg:  "bg-white dark:bg-slate-900",
  border:  "border-slate-200 dark:border-slate-800",
  accent:  "bg-slate-400 dark:bg-slate-600",
  dot:     "bg-slate-400",
  badge:   "text-slate-600 dark:text-slate-400",
  badgeBg: "bg-slate-100 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700",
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
    table.status === "AVAILABLE" ? `Available for ${elapsed}` :
    table.status === "SEATED"    ? `Seated ${elapsed}` :
    table.status === "PAID"      ? `Awaiting payment ${elapsed}` :
    `${elapsed}`;

  const hasOrders  = table.orderItems.length > 0;
  const waiterName = table.assignedWaiterNames?.join(", ") ?? null;

  return (
    <div
      className={`
        relative rounded-2xl border ${s.border} ${s.cardBg}
        shadow-md hover:shadow-lg transition-all duration-200
        overflow-hidden font-poppins
      `}
    >
      {/* Left accent indicator strip */}
      <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${s.accent}`} />

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="relative pl-5 pr-4 pt-4 pb-3 flex items-start justify-between gap-3">
        {/* Table Number Cluster */}
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold tracking-[0.25em] uppercase text-slate-400 dark:text-slate-500">
              Table
            </span>
            {table.seats && (
              <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 dark:text-slate-500 font-semibold">
                <Users className="w-3 h-3" />
                {table.seats}
              </span>
            )}
          </div>
          <p
            className="text-[2.2rem] font-bold leading-none text-slate-900 dark:text-white mt-0.5"
            style={{ fontFamily: "var(--font-cormorant),'Cormorant Garamond',Georgia,serif" }}
          >
            {table.tableNumber || "—"}
          </p>
        </div>

        {/* Status + time */}
        <div className="flex flex-col items-end gap-1.5 pt-0.5">
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border shadow-sm ${s.badgeBg}`}>
            <StatusIcon className={`w-3.5 h-3.5 flex-shrink-0 ${s.badge} ${s.pulse ? "animate-pulse" : ""}`} strokeWidth={2.25} />
            <span className={`text-[11px] font-bold ${s.badge}`}>
              {s.label}
            </span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            <Clock className="w-3.5 h-3.5 flex-shrink-0 text-slate-400 dark:text-slate-500" strokeWidth={2} />
            <span className="tabular-nums">{elapsedLabel}</span>
          </div>
        </div>
      </div>

      {/* ── Divider ───────────────────────────────────────────────────────── */}
      <div className="mx-4 h-px bg-slate-100 dark:bg-slate-800" />

      {/* ── Body ─────────────────────────────────────────────────────────── */}
      <div className="relative pl-5 pr-4 pt-3 pb-4 space-y-2.5">
        {/* Waiter Assigned & Order Ref Pill */}
        <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
          {waiterName ? (
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
              <UserCheck className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" strokeWidth={2} />
              <span className="truncate">{waiterName}</span>
            </div>
          ) : (
            <span className="text-[11px] text-slate-400 italic">No assigned staff</span>
          )}

          {table.orderId && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold text-[10px]">
              <ChefHat className="w-3 h-3" />
              <span>#{table.orderId}</span>
            </div>
          )}
        </div>

        {/* Items list / Status message */}
        {table.status === "SEATED" && (
          <p className="text-[12px] text-yellow-600 dark:text-yellow-400 font-medium pl-0.5">
            Guests seated · Awaiting order placement…
          </p>
        )}

        {!hasOrders && table.status === "AVAILABLE" && (
          <p className="text-[12px] text-slate-400 dark:text-slate-500 italic pl-0.5">
            Clean and ready for seating
          </p>
        )}

        {hasOrders && table.status !== "SEATED" && (
          <ul className="space-y-1.5 pt-1">
            {table.orderItems.slice(0, 4).map((item, i) => {
              const isReady   = item.status === "READY";
              const isCooking = item.status === "COOKING";
              return (
                <li
                  key={item.id ?? i}
                  className="flex items-center justify-between p-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/50 dark:border-slate-700/50 text-[12px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`
                        h-2 w-2 rounded-full flex-shrink-0
                        ${isReady ? "bg-blue-500 animate-pulse" : isCooking ? "bg-orange-500 animate-pulse" : "bg-slate-300 dark:bg-slate-600"}
                      `}
                    />
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                      {item.quantity}× {item.name}
                    </span>
                  </div>

                  {item.status && (
                    <span
                      className={`
                        text-[10px] font-black uppercase px-2 py-0.5 rounded-md flex-shrink-0
                        ${isReady ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300" : isCooking ? "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"}
                      `}
                    >
                      {item.status}
                    </span>
                  )}
                </li>
              );
            })}
            {table.orderItems.length > 4 && (
              <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 pl-1">
                +{table.orderItems.length - 4} more items
              </p>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
