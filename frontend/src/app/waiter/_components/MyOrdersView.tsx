"use client";
import { useState } from "react";
import { ClipboardList, ChefHat, Banknote, Clock, ChevronDown, Hash } from "lucide-react";
import type { TableData } from "@/types";
import { TableGrid } from "./TableGrid";
import { formatElapsed } from "@/lib/utils";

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
        bg-white dark:bg-slate-800/80
        border border-amber-100/80 dark:border-amber-800/20
        shadow-[0_2px_12px_rgba(0,0,0,0.05)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.20)]
        transition-shadow duration-200
        ${expanded ? "shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.28)]" : ""}
      `}
    >
      <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-amber-400 opacity-80" />

      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-4 pl-5 pr-4 py-4 text-left hover:bg-amber-50/50 dark:hover:bg-slate-700/30 transition-colors duration-150"
      >
        <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-800/30 flex items-center justify-center flex-shrink-0">
          <Banknote className="w-[18px] h-[18px] text-amber-500 dark:text-amber-400" strokeWidth={2} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[8px] font-bold tracking-[0.35em] uppercase text-slate-400 dark:text-slate-500">
              Table
            </span>
            <span
              className="text-[1.6rem] font-bold leading-none text-slate-800 dark:text-slate-100"
              style={{ fontFamily: "var(--font-cormorant),'Cormorant Garamond',Georgia,serif" }}
            >
              {table.tableNumber}
            </span>
          </div>
          <div className="flex items-center gap-1 mt-0.5">
            <Clock className="w-3 h-3 text-slate-300 dark:text-slate-600 flex-shrink-0" strokeWidth={2} />
            <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium tabular-nums">
              Served {elapsed} ago
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-[9px] font-black tracking-[0.06em] px-2 py-1 rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-100 dark:border-amber-800/30 whitespace-nowrap">
            Awaiting payment
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-300 dark:text-slate-600 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
            strokeWidth={2.5}
          />
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 dark:border-slate-700/60 pl-5 pr-4 pt-3 pb-4 space-y-2">
          {itemCount === 0 ? (
            <p className="text-[12px] text-slate-400 dark:text-slate-500 italic py-1">
              No item details available
            </p>
          ) : (
            <ul className="space-y-1.5">
              {table.orderItems.map((item, i) => (
                <li
                  key={item.id ?? i}
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-50/80 dark:bg-slate-700/30"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-300 dark:bg-amber-600 flex-shrink-0" />
                  <span className="text-[12px] font-black text-slate-500 dark:text-slate-400 flex-shrink-0 tabular-nums">
                    {item.quantity}×
                  </span>
                  <span className="text-[12px] text-slate-700 dark:text-slate-200 flex-1 leading-snug">
                    {item.name}
                    {item.notes && (
                      <span className="ml-1.5 text-[10px] text-slate-400 dark:text-slate-500 italic">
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
              <Hash className="w-3 h-3 text-slate-200 dark:text-slate-700 flex-shrink-0" strokeWidth={2} />
              <span className="text-[10px] font-semibold tracking-[0.15em] text-slate-300 dark:text-slate-600">
                {table.orderId}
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
  if (activeTables.length === 0 && awaitingPaymentTables.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-16 h-16 rounded-3xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
          <ClipboardList className="w-8 h-8 text-slate-400 dark:text-slate-500" strokeWidth={1.5} />
        </div>
        <p className="text-[15px] font-bold text-slate-700 dark:text-slate-300">No active orders</p>
        <p className="text-[13px] text-slate-400 dark:text-slate-500">
          Orders will appear here once placed
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Active Orders ─────────────────────────────────────────────── */}
      {activeTables.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="h-2 w-2 rounded-full bg-[#f97316]" />
            <p className="text-[10px] font-black tracking-[0.18em] uppercase text-[#f97316]">
              Active Orders
            </p>
          </div>

          <div className="space-y-5">
            {activeTables.some((t) => t.status === "READY") && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                  <p className="text-[10px] font-black tracking-[0.18em] uppercase text-blue-500 dark:text-blue-400">
                    Ready to Serve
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
            {activeTables.some((t) => t.status === "PREPARING") && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <ChefHat className="w-3.5 h-3.5 text-orange-400" strokeWidth={2.5} />
                  <p className="text-[10px] font-black tracking-[0.18em] uppercase text-orange-400 dark:text-orange-500">
                    Preparing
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
            {activeTables.some((t) => t.status === "ORDERED") && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <ClipboardList className="w-3.5 h-3.5 text-amber-500" strokeWidth={2.5} />
                  <p className="text-[10px] font-black tracking-[0.18em] uppercase text-amber-500 dark:text-amber-400">
                    Ordered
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
            {activeTables.some((t) => t.status === "SEATED") && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <ClipboardList className="w-3.5 h-3.5 text-slate-400" strokeWidth={2.5} />
                  <p className="text-[10px] font-black tracking-[0.18em] uppercase text-slate-400 dark:text-slate-500">
                    Seated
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

      {/* ── Awaiting Payment ──────────────────────────────────────────── */}
      {awaitingPaymentTables.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Banknote className="w-3.5 h-3.5 text-amber-500" strokeWidth={2.5} />
            <p className="text-[10px] font-black tracking-[0.18em] uppercase text-amber-500 dark:text-amber-400">
              Awaiting Payment
            </p>
          </div>
          <div className="space-y-2.5">
            {awaitingPaymentTables.map((table) => (
              <AwaitingPaymentCard key={table.id} table={table} now={now} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
