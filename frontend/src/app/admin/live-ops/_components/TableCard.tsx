"use client";

import { useState } from "react";
import { Clock, Users, ChefHat, UserCheck, CreditCard, CheckCircle2, AlertCircle, XCircle } from "lucide-react";
import type { TableData, TableStatus, ItemStatus } from "@/types";
import { formatElapsed } from "@/lib/utils";

// ─── Status visual config ─────────────────────────────────────────────────────

interface StatusStyle {
  label:    string;
  border:   string;
  headerBg: string;
  badge:    string;
  dot:      string;
  pulseDot: boolean;
}

const STATUS_STYLES: Record<TableStatus, StatusStyle> = {
  AVAILABLE: {
    label:    "Available",
    border:   "border-emerald-200",
    headerBg: "bg-emerald-50",
    badge:    "bg-emerald-100 text-emerald-700",
    dot:      "bg-emerald-500",
    pulseDot: false,
  },
  SEATED: {
    label:    "Seated",
    border:   "border-violet-200",
    headerBg: "bg-violet-50",
    badge:    "bg-violet-100 text-violet-700",
    dot:      "bg-violet-400",
    pulseDot: false,
  },
  ORDERED: {
    label:    "Ordered",
    border:   "border-amber-300",
    headerBg: "bg-amber-50",
    badge:    "bg-amber-100 text-amber-700",
    dot:      "bg-amber-500",
    pulseDot: false,
  },
  PREPARING: {
    label:    "Preparing",
    border:   "border-red-300",
    headerBg: "bg-red-50",
    badge:    "bg-red-100 text-red-700",
    dot:      "bg-red-500",
    pulseDot: true,
  },
  READY: {
    label:    "Ready to Serve",
    border:   "border-blue-400",
    headerBg: "bg-blue-50",
    badge:    "bg-blue-100 text-blue-700",
    dot:      "bg-blue-500",
    pulseDot: true,
  },
  PAID: {
    label:    "Served",
    border:   "border-slate-200",
    headerBg: "bg-slate-50",
    badge:    "bg-slate-100 text-slate-500",
    dot:      "bg-slate-400",
    pulseDot: false,
  },
};

// ─── Item status indicator ────────────────────────────────────────────────────

const ITEM_STATUS_DOT: Record<string, { color: string; pulse: boolean; label: string }> = {
  PENDING:  { color: "bg-amber-400",  pulse: false, label: "Waiting" },
  QUEUED:   { color: "bg-amber-500",  pulse: false, label: "Queued"  },
  COOKING:  { color: "bg-orange-500", pulse: true,  label: "Cooking" },
  READY:    { color: "bg-blue-500",   pulse: true,  label: "Ready"   },
  SERVED:   { color: "bg-slate-300",  pulse: false, label: "Served"  },
};

function ItemDot({ status }: { status: ItemStatus }) {
  const cfg = ITEM_STATUS_DOT[status] ?? { color: "bg-slate-300", pulse: false, label: "" };
  return (
    <span
      title={cfg.label}
      className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.color} ${cfg.pulse ? "animate-pulse" : ""}`}
    />
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

export interface TableCardProps {
  table:       TableData;
  now:         number;
  onClearSeat?: (tableNumber: string) => Promise<void>;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function TableCard({ table, now, onClearSeat }: TableCardProps) {
  const s       = STATUS_STYLES[table.status];
  const elapsed = formatElapsed(table.statusSince, now);
  const [confirming, setConfirming] = useState(false);
  const [clearing,   setClearing]   = useState(false);

  const isOccupied    = table.status !== "AVAILABLE";
  const isServedDone  = table.status === "PAID";
  const awaitingPay   = isServedDone && table.hasPaid === false;
  const settled       = isServedDone && table.hasPaid === true;

  const activeItems = table.orderItems.filter((i) => i.status !== "SERVED");
  const servedItems = table.orderItems.filter((i) => i.status === "SERVED");

  const elapsedLabel =
    table.status === "AVAILABLE" ? `Available for ${elapsed}` :
    table.status === "SEATED"    ? `Seated for ${elapsed}`    :
    table.status === "PAID"      ? `Served ${elapsed} ago`    :
    `${s.label} for ${elapsed}`;

  return (
    <div className={`
      bg-white rounded-2xl border-2 ${s.border}
      shadow-sm hover:shadow-md transition-shadow duration-200
      flex flex-col overflow-hidden font-poppins
    `}>

      {/* ── Awaiting payment banner ────────────────────────────────────── */}
      {awaitingPay && (
        <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 border-b border-amber-200">
          <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" strokeWidth={2} />
          <span className="text-[11px] font-black text-amber-700 tracking-wide uppercase">
            Awaiting Payment
          </span>
        </div>
      )}

      {/* ── Waiter call banner ─────────────────────────────────────────── */}
      {table.waiterCall && (
        <div className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white">
          <span className="relative flex h-2 w-2 flex-shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
          </span>
          <span className="text-[11px] font-black tracking-[0.1em] uppercase">
            Waiter Requested
          </span>
        </div>
      )}

      {/* ── Card header ────────────────────────────────────────────────── */}
      <div className={`flex items-start justify-between px-4 pt-4 pb-3.5 ${s.headerBg}`}>
        <div>
          <p className="text-[9px] font-bold tracking-[0.3em] uppercase text-slate-400 leading-none">
            Table
          </p>
          <p className="text-[2.2rem] font-black text-slate-800 leading-none mt-0.5">
            {table.tableNumber}
          </p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${s.dot} ${s.pulseDot ? "animate-pulse" : ""}`} />
            <span className={`text-[10px] font-bold px-2.5 py-[3px] rounded-full ${s.badge}`}>
              {settled ? (
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" strokeWidth={2.5} />
                  Paid
                </span>
              ) : s.label}
            </span>
          </div>
          {table.seats > 0 && (
            <div className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
              <Users className="w-3 h-3" strokeWidth={2} />
              {table.seats} seats
            </div>
          )}
        </div>
      </div>

      {/* ── Card body ──────────────────────────────────────────────────── */}
      <div className="flex-1 px-4 py-3.5 space-y-3">

        {/* Elapsed time */}
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" strokeWidth={2} />
          <span className="text-[11px] font-medium text-slate-500">{elapsedLabel}</span>
        </div>

        {/* Order ID */}
        {table.orderId && isOccupied && (
          <div className="flex items-center gap-1.5">
            <ChefHat className="w-3 h-3 text-slate-400" strokeWidth={2} />
            <span className="text-[9px] font-bold tracking-[0.18em] uppercase text-slate-400">
              {table.orderId}
            </span>
          </div>
        )}

        {/* Active items (not yet served) */}
        {activeItems.length > 0 && (
          <ul className="space-y-1.5">
            {activeItems.map((item, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="w-5 text-right text-[12px] font-black text-slate-600 flex-shrink-0">
                  {item.quantity}×
                </span>
                <span className="text-[12px] text-slate-700 leading-snug flex-1">
                  {item.name}
                  {item.notes && (
                    <span className="ml-1 text-[10px] text-slate-400 italic">({item.notes})</span>
                  )}
                </span>
                {item.status && <ItemDot status={item.status} />}
              </li>
            ))}
          </ul>
        )}

        {/* Served items divider + list */}
        {servedItems.length > 0 && activeItems.length > 0 && (
          <div className="flex items-center gap-2 pt-0.5">
            <div className="flex-1 h-px bg-slate-100" />
            <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-300">
              Served
            </span>
            <div className="flex-1 h-px bg-slate-100" />
          </div>
        )}

        {servedItems.length > 0 && (
          <ul className="space-y-1.5">
            {servedItems.map((item, i) => (
              <li key={i} className="flex items-center gap-2 opacity-50">
                <span className="w-5 text-right text-[12px] font-medium text-slate-400 flex-shrink-0">
                  {item.quantity}×
                </span>
                <span className="text-[12px] text-slate-400 line-through leading-snug flex-1">
                  {item.name}
                </span>
                <CheckCircle2 className="w-3 h-3 text-slate-300 flex-shrink-0" strokeWidth={2} />
              </li>
            ))}
          </ul>
        )}

        {/* Empty state */}
        {!isOccupied && (
          <p className="text-[12px] text-slate-400 italic">No active orders</p>
        )}
        {table.status === "SEATED" && (
          <p className="text-[12px] text-slate-400 italic">Guests seated, no order yet</p>
        )}
      </div>

      {/* ── Card footer — waiter info ──────────────────────────────────── */}
      {isOccupied && (table.assignedWaiterNames?.length ?? 0) > 0 && (
        <div className="flex items-center gap-1.5 px-4 pb-3.5 pt-1 border-t border-slate-50">
          <UserCheck className="w-3 h-3 text-slate-400 flex-shrink-0" strokeWidth={2} />
          <span className="text-[10px] text-slate-400 font-medium truncate">
            {table.assignedWaiterNames!.join(", ")}
          </span>
        </div>
      )}

      {/* Payment settled footer */}
      {settled && (
        <div className="flex items-center gap-1.5 px-4 pb-3.5 pt-1 border-t border-emerald-50">
          <CreditCard className="w-3 h-3 text-emerald-400 flex-shrink-0" strokeWidth={2} />
          <span className="text-[10px] text-emerald-500 font-semibold">Payment received</span>
        </div>
      )}

      {/* Mark available — only for SEATED tables with no orders */}
      {table.status === "SEATED" && onClearSeat && (
        <div className="px-4 pb-3.5 pt-1 border-t border-violet-50">
          {!confirming ? (
            <button
              onClick={() => setConfirming(true)}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold text-violet-600 hover:bg-violet-50 transition-colors"
            >
              <XCircle className="w-3.5 h-3.5" strokeWidth={2} />
              Mark as Available
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500 flex-1">Remove session?</span>
              <button
                disabled={clearing}
                onClick={async () => {
                  setClearing(true);
                  await onClearSeat(String(table.tableNumber));
                  setClearing(false);
                  setConfirming(false);
                }}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-red-500 text-white hover:bg-red-600 disabled:opacity-60 transition-colors"
              >
                {clearing ? "…" : "Yes"}
              </button>
              <button
                onClick={() => setConfirming(false)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:bg-slate-100 transition-colors"
              >
                No
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
