"use client";

import { useState } from "react";
import { BellOff, Clock, ChefHat, CheckCircle2, Printer, Utensils, Zap } from "lucide-react";
import type { TableData, TableStatus } from "@/types";
import { formatElapsed } from "@/lib/utils";

// ── Status config ──────────────────────────────────────────────────────────────

interface StatusStyle {
  label:      string;
  border:     string;
  headerBg:   string;
  badge:      string;
  dot:        string;
  pulse:      boolean;
  accent:     string;   // left-edge bar colour
}

const STATUS: Record<TableStatus, StatusStyle> = {
  AVAILABLE: {
    label:    "Available",
    border:   "border-slate-200/80 dark:border-slate-700/60",
    headerBg: "bg-slate-50/60 dark:bg-slate-800/40",
    badge:    "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/40",
    dot:      "bg-emerald-400",
    pulse:    false,
    accent:   "bg-emerald-400",
  },
  SEATED: {
    label:    "Seated",
    border:   "border-slate-200/80 dark:border-slate-700/60",
    headerBg: "bg-slate-50/60 dark:bg-slate-800/40",
    badge:    "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700/50",
    dot:      "bg-slate-400 dark:bg-slate-500",
    pulse:    false,
    accent:   "bg-slate-400 dark:bg-slate-500",
  },
  ORDERED: {
    label:    "Ordered",
    border:   "border-amber-200/80 dark:border-amber-700/40",
    headerBg: "bg-amber-50/50 dark:bg-amber-950/20",
    badge:    "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-100 dark:border-amber-800/40",
    dot:      "bg-amber-400",
    pulse:    false,
    accent:   "bg-amber-400",
  },
  PREPARING: {
    label:    "Preparing",
    border:   "border-orange-200/80 dark:border-orange-700/40",
    headerBg: "bg-orange-50/50 dark:bg-orange-950/20",
    badge:    "bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400 border border-orange-100 dark:border-orange-800/40",
    dot:      "bg-orange-400",
    pulse:    true,
    accent:   "bg-orange-400",
  },
  READY: {
    label:    "Ready to Serve",
    border:   "border-blue-300/90 dark:border-blue-500/40",
    headerBg: "bg-blue-50/60 dark:bg-blue-950/25",
    badge:    "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400 border border-blue-100 dark:border-blue-800/40",
    dot:      "bg-blue-500",
    pulse:    true,
    accent:   "bg-blue-500",
  },
  PAID: {
    label:    "Paid",
    border:   "border-slate-200/60 dark:border-slate-700/40",
    headerBg: "bg-slate-50/40 dark:bg-slate-800/30",
    badge:    "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 border border-slate-200 dark:border-slate-700/50",
    dot:      "bg-slate-300 dark:bg-slate-600",
    pulse:    false,
    accent:   "bg-slate-300 dark:bg-slate-600",
  },
};
// ── Ready food waiting too long ────────────────────────────────────────────────

const COLD_AFTER_MIN = 3; // minutes before a READY dish is flagged

const GETTING_COLD: StatusStyle = {
  label:    "Getting Cold!",
  border:   "border-orange-400 dark:border-orange-500/60",
  headerBg: "bg-orange-50 dark:bg-orange-950/30",
  badge:    "bg-orange-500 text-white border border-orange-600",
  dot:      "bg-orange-500",
  pulse:    true,
  accent:   "bg-orange-500",
};
// ── Component ──────────────────────────────────────────────────────────────────

export interface WaiterTableCardProps {
  table:             TableData;
  now:               number;
  onMarkServed:      (id: string) => void;
  onAckWaiter:       (id: string) => void;
  onRequestBill:     (id: string) => void;
  onMarkItemServed:  (itemId: number) => Promise<void>;
}

export default function WaiterTableCard({
  table, now, onMarkServed, onAckWaiter, onRequestBill, onMarkItemServed,
}: WaiterTableCardProps) {
  const readyMin   = table.status === "READY"
    ? (now - new Date(table.statusSince).getTime()) / 60_000
    : 0;
  const isCooling  = readyMin >= COLD_AFTER_MIN;
  const s          = isCooling ? GETTING_COLD : STATUS[table.status];
  const elapsed    = formatElapsed(table.statusSince, now);
  const isOccupied = table.status !== "AVAILABLE" && table.status !== "PAID";

  const [servedIds, setServedIds] = useState<Set<number>>(new Set());

  const hasExpress = isOccupied && table.orderItems.some((i) => i.isExpress);

  const elapsedLabel =
    table.status === "AVAILABLE" ? `Free for ${elapsed}` :
    table.status === "PAID"      ? `Cleared ${elapsed} ago` :
    `${elapsed}`;

  async function handleServeItem(itemId: number) {
    setServedIds((prev) => new Set(prev).add(itemId));
    await onMarkItemServed(itemId);
  }

  const readyWithId = table.orderItems.filter((i) => i.status === "READY" && i.id != null);
  const allServed   = readyWithId.length > 0 && readyWithId.every((i) => servedIds.has(i.id!));

  return (
    <div className={`
      relative flex flex-col rounded-2xl border ${s.border}
      bg-white dark:bg-slate-800/80
      shadow-[0_2px_12px_rgba(0,0,0,0.06)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.25)]
      hover:shadow-[0_4px_20px_rgba(0,0,0,0.10)] dark:hover:shadow-[0_4px_24px_rgba(0,0,0,0.35)]
      transition-shadow duration-200 overflow-hidden
      backdrop-blur-sm
    `}>

      {/* Left accent bar */}
      <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${s.accent} ${s.pulse ? "opacity-90" : "opacity-60"}`} />

      {/* Express order banner */}
      {hasExpress && (
        <div className="flex items-center gap-2 pl-5 pr-3 py-2 bg-gradient-to-r from-amber-400 to-yellow-400">
          <Zap className="w-3 h-3 text-amber-900 flex-shrink-0" strokeWidth={2.5} />
          <span className="text-[10px] font-black tracking-[0.12em] uppercase text-amber-900">
            Express Order — Priority Delivery
          </span>
        </div>
      )}

      {/* Waiter call banner */}
      {table.waiterCall && (
        <div className="flex items-center justify-between gap-2 pl-5 pr-3 py-2.5 bg-gradient-to-r from-red-500 to-rose-500">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2 flex-shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-70" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
            </span>
            <span className="text-[10px] font-black tracking-[0.12em] uppercase text-white">
              Waiter Requested
            </span>
          </div>
          <button
            onClick={() => onAckWaiter(table.id)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/30 text-[10px] font-bold text-white transition-colors border border-white/20"
          >
            <BellOff className="w-3 h-3" strokeWidth={2.5} />
            Dismiss
          </button>
        </div>
      )}

      {/* Card header */}
      <div className={`pl-5 pr-4 pt-4 pb-3.5 ${s.headerBg}`}>
        <div className="flex items-start justify-between gap-3">

          {/* Table number */}
          <div>
            <p className="text-[8px] font-bold tracking-[0.35em] uppercase text-slate-400 dark:text-slate-500 mb-0.5">
              Table
            </p>
            <p
              className="text-[2.6rem] leading-none font-bold text-slate-800 dark:text-slate-100 tabular-nums"
              style={{ fontFamily: "var(--font-cormorant),'Cormorant Garamond',Georgia,serif", letterSpacing: "-0.01em" }}
            >
              {table.tableNumber || "—"}
            </p>
          </div>

          {/* Right: status badge + elapsed */}
          <div className="flex flex-col items-end gap-2 pt-0.5">
            <div className="flex items-center gap-1.5">
              <span className={`
                w-1.5 h-1.5 rounded-full flex-shrink-0 ${s.dot}
                ${s.pulse ? "animate-pulse" : ""}
              `} />
              <span className={`text-[10px] font-semibold px-2.5 py-[3px] rounded-full ${s.badge}`}>
                {s.label}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-slate-400 dark:text-slate-500">
              <Clock className="w-3 h-3 flex-shrink-0" strokeWidth={2} />
              <span className="font-medium tabular-nums">{elapsedLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="mx-4 h-px bg-slate-100 dark:bg-slate-700/60" />

      {/* Card body */}
      <div className="flex-1 pl-5 pr-4 py-3.5 space-y-3">

        {/* Order ref */}
        {isOccupied && table.orderId && (
          <div className="flex items-center gap-1.5">
            <ChefHat className="w-3 h-3 text-slate-300 dark:text-slate-600 flex-shrink-0" strokeWidth={2} />
            <span className="text-[9px] font-black tracking-[0.2em] uppercase text-slate-300 dark:text-slate-600">
              {table.orderId}
            </span>
          </div>
        )}

        {/* "All Served" confirmation banner */}
        {allServed && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-800/30">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" strokeWidth={2.5} />
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              All items served
            </span>
          </div>
        )}

        {/* Order items */}
        {isOccupied && table.orderItems.length > 0 && (
          <ul className="space-y-1.5">
            {table.orderItems.map((item, i) => {
              const isReady   = item.status === "READY";
              const isCooking = item.status === "COOKING";
              const isPending = item.status === "PENDING" || item.status === "QUEUED";
              const isServed  = item.id != null && servedIds.has(item.id);

              return (
                <li
                  key={item.id ?? i}
                  className={`
                    flex items-center gap-2.5 px-3 py-2 rounded-xl
                    transition-all duration-200
                    ${isServed  ? "bg-slate-50 dark:bg-slate-700/30 opacity-50"
                    : isReady   ? "bg-blue-50/70 dark:bg-blue-950/25 ring-1 ring-blue-100 dark:ring-blue-800/30"
                    : isCooking ? "bg-orange-50/60 dark:bg-orange-950/15"
                    : isPending ? ""
                    : ""}
                  `}
                >
                  {/* Status indicator */}
                  <span className={`
                    h-1.5 w-1.5 rounded-full flex-shrink-0
                    ${isServed  ? "bg-slate-300 dark:bg-slate-600"
                    : isReady   ? "bg-blue-500 animate-pulse"
                    : isCooking ? "bg-orange-400 animate-pulse"
                    : "bg-slate-200 dark:bg-slate-600"}
                  `} />

                  {/* Name + notes */}
                  <span className={`
                    flex-1 text-[12px] leading-snug
                    ${isServed  ? "line-through text-slate-400 dark:text-slate-500"
                    : isReady   ? "font-semibold text-blue-700 dark:text-blue-300"
                    : isCooking ? "text-orange-600 dark:text-orange-400"
                    : "text-slate-600 dark:text-slate-300"}
                  `}>
                    <span className="font-black">{item.quantity}×</span>{" "}
                    {item.name}
                    {item.isExpress && !isServed && (
                      <span className="inline-flex items-center gap-0.5 ml-1.5 px-1.5 py-px rounded text-[9px] font-black uppercase tracking-wide bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 border border-amber-200 dark:border-amber-700/50 align-middle">
                        <Zap className="w-2.5 h-2.5" strokeWidth={2.5} />
                        Express
                      </span>
                    )}
                    {item.notes && (
                      <span className="ml-1 text-[10px] text-slate-400 dark:text-slate-500 italic not-italic">
                        · {item.notes}
                      </span>
                    )}
                  </span>

                  {/* Per-item Served button */}
                  {isReady && !isServed && item.id != null && (
                    <button
                      onClick={() => void handleServeItem(item.id!)}
                      className="
                        flex-shrink-0 px-2.5 py-1 rounded-lg
                        bg-blue-500 hover:bg-blue-600 active:scale-95
                        text-white text-[10px] font-black tracking-wide
                        shadow-[0_1px_4px_rgba(59,130,246,0.35)]
                        hover:shadow-[0_2px_8px_rgba(59,130,246,0.45)]
                        transition-all duration-150
                      "
                    >
                      Serve
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {/* Empty state */}
        {!isOccupied && (
          <div className="flex items-center gap-2 py-1">
            <Utensils className="w-3.5 h-3.5 text-slate-200 dark:text-slate-700 flex-shrink-0" strokeWidth={1.5} />
            <p className="text-[12px] text-slate-300 dark:text-slate-600 italic">No active orders</p>
          </div>
        )}
      </div>

      {/* Footer */}
      {isOccupied && (
        <>
          <div className="mx-4 h-px bg-slate-100 dark:bg-slate-700/60" />
          <div className="pl-5 pr-4 py-3 flex gap-2">
            <button
              onClick={() => onRequestBill(table.id)}
              className="
                flex flex-1 items-center justify-center gap-1.5
                px-3 py-2 rounded-xl
                bg-slate-50 dark:bg-slate-700/50
                border border-slate-200/80 dark:border-slate-600/50
                text-[11px] font-semibold text-slate-500 dark:text-slate-400
                hover:bg-slate-100 dark:hover:bg-slate-700
                hover:text-slate-700 dark:hover:text-slate-200
                hover:border-slate-300 dark:hover:border-slate-500
                transition-all duration-150
              "
            >
              <Printer className="w-3.5 h-3.5" strokeWidth={2} />
              Print Bill
            </button>

            {table.status === "READY" && !allServed && (
              <button
                onClick={() => onMarkServed(table.id)}
                className="
                  flex flex-1 items-center justify-center gap-1.5
                  px-3 py-2 rounded-xl
                  bg-blue-500 hover:bg-blue-600 active:scale-[0.98]
                  border border-blue-400 dark:border-blue-600
                  text-[11px] font-black tracking-wide text-white
                  shadow-[0_1px_6px_rgba(59,130,246,0.30)]
                  hover:shadow-[0_2px_10px_rgba(59,130,246,0.40)]
                  transition-all duration-150
                "
              >
                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                Serve All
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
