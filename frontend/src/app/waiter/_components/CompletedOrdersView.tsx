"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, PackageCheck, ChevronDown, Hash, Loader2, WifiOff, RefreshCw } from "lucide-react";
import type { CompletedOrder } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { waiterService } from "../_services/waiter.service";
import { CompletedDatePicker } from "./CompletedDatePicker";

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function CompletedOrdersView() {
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [orders, setOrders]     = useState<CompletedOrder[]>([]);
  const [status, setStatus]     = useState<"loading" | "ready" | "error">("loading");
  const [error, setError]       = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async (date: string) => {
    setStatus("loading");
    try {
      const rows = await waiterService.getCompleted(date);
      setOrders(Array.isArray(rows) ? rows : []);
      setStatus("ready");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load completed orders");
      setStatus("error");
    }
  }, []);

  useEffect(() => { void load(selectedDate); }, [selectedDate, load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
          {status === "ready" && `${orders.length} table${orders.length !== 1 ? "s" : ""}`}
        </p>
        <CompletedDatePicker value={selectedDate} onChange={setSelectedDate} />
      </div>

      {status === "loading" && (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400 dark:text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin" strokeWidth={1.5} />
          <p className="text-sm font-medium">Loading completed orders…</p>
        </div>
      )}

      {status === "error" && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
            <WifiOff className="w-6 h-6 text-red-400 dark:text-red-500" strokeWidth={1.5} />
          </div>
          <div className="text-center">
            <p className="text-[14px] font-bold text-slate-700 dark:text-slate-300">Couldn&apos;t load completed orders</p>
            <p className="text-[12px] text-slate-400 dark:text-slate-500 mt-1">{error}</p>
          </div>
          <button
            onClick={() => void load(selectedDate)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={2.5} />
            Retry
          </button>
        </div>
      )}

      {status === "ready" && orders.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center shadow-[0_2px_12px_rgba(16,185,129,0.10)]">
            <PackageCheck className="w-7 h-7 text-emerald-400 dark:text-emerald-500" strokeWidth={1.5} />
          </div>
          <div className="text-center space-y-1">
            <p className="text-[15px] font-bold text-slate-700 dark:text-slate-300">No completed orders</p>
            <p className="text-[13px] text-slate-400 dark:text-slate-500 max-w-xs">
              Tables you served that were fully paid on this day will appear here
            </p>
          </div>
        </div>
      )}

      {status === "ready" && orders.length > 0 && (
        <div className="space-y-2.5">
          {orders.map((order) => {
            const isExpanded = expandedId === order.id;
            const itemCount  = order.items.length;

            return (
              <div
                key={order.id}
                className={`
                  relative rounded-2xl overflow-hidden
                  bg-white dark:bg-slate-800/80
                  border border-emerald-100/80 dark:border-emerald-800/20
                  shadow-[0_2px_12px_rgba(0,0,0,0.05)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.20)]
                  transition-shadow duration-200
                  ${isExpanded ? "shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.28)]" : ""}
                `}
              >
                <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-emerald-400 opacity-70" />

                <button
                  onClick={() => setExpandedId(isExpanded ? null : order.id)}
                  className="w-full flex items-center gap-4 pl-5 pr-4 py-4 text-left hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition-colors duration-150"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/30 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 dark:text-emerald-400" strokeWidth={2.5} />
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
                        {order.tableNumber}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3 text-slate-300 dark:text-slate-600 flex-shrink-0" strokeWidth={2} />
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium tabular-nums">
                        Cleared at {formatTime(order.completedAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-[12px] font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatCurrency(order.total)}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-300 dark:text-slate-600 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                      strokeWidth={2.5}
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-100 dark:border-slate-700/60 pl-5 pr-4 pt-3 pb-4 space-y-2">
                    {itemCount === 0 ? (
                      <p className="text-[12px] text-slate-400 dark:text-slate-500 italic py-1">
                        No item details available
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {order.items.map((item, i) => (
                          <li
                            key={item.id ?? i}
                            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-50/80 dark:bg-slate-700/30"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 dark:bg-emerald-600 flex-shrink-0" />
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

                    {order.orderId && (
                      <div className="flex items-center gap-1.5 pt-1">
                        <Hash className="w-3 h-3 text-slate-200 dark:text-slate-700 flex-shrink-0" strokeWidth={2} />
                        <span className="text-[10px] font-semibold tracking-[0.15em] text-slate-300 dark:text-slate-600">
                          {order.orderId}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
