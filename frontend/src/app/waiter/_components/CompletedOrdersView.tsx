"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2, Clock, PackageCheck, ChevronDown, Hash, Loader2, WifiOff, RefreshCw,
  Users, Receipt, CreditCard, Wallet, ShoppingBag,
} from "lucide-react";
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

// ── Guest nickname → color, deterministic hash so the same guest keeps the
// same identity color across the collapsed avatar stack and item chips.
const GUEST_PALETTE = [
  { bg: "bg-orange-100 dark:bg-orange-900/30",   text: "text-orange-700 dark:text-orange-400",   ring: "ring-orange-200 dark:ring-orange-800/40"   },
  { bg: "bg-blue-100 dark:bg-blue-900/30",       text: "text-blue-700 dark:text-blue-400",       ring: "ring-blue-200 dark:ring-blue-800/40"       },
  { bg: "bg-emerald-100 dark:bg-emerald-900/30", text: "text-emerald-700 dark:text-emerald-400", ring: "ring-emerald-200 dark:ring-emerald-800/40" },
  { bg: "bg-violet-100 dark:bg-violet-900/30",   text: "text-violet-700 dark:text-violet-400",   ring: "ring-violet-200 dark:ring-violet-800/40"   },
  { bg: "bg-pink-100 dark:bg-pink-900/30",       text: "text-pink-700 dark:text-pink-400",       ring: "ring-pink-200 dark:ring-pink-800/40"       },
  { bg: "bg-cyan-100 dark:bg-cyan-900/30",       text: "text-cyan-700 dark:text-cyan-400",       ring: "ring-cyan-200 dark:ring-cyan-800/40"       },
  { bg: "bg-amber-100 dark:bg-amber-900/30",     text: "text-amber-700 dark:text-amber-400",     ring: "ring-amber-200 dark:ring-amber-800/40"     },
];

function guestStyle(nickname: string) {
  let h = 0;
  for (let i = 0; i < nickname.length; i++) h = nickname.charCodeAt(i) + ((h << 5) - h);
  return GUEST_PALETTE[Math.abs(h) % GUEST_PALETTE.length];
}

function initials(name: string): string {
  return name.slice(0, 2).toUpperCase();
}

const METHOD_LABEL: Record<string, string> = {
  CARD:    "Card",
  WALLET:  "Wallet",
  COUNTER: "Counter",
};

function MethodIcon({ method }: { method: string }) {
  if (method === "CARD")   return <CreditCard className="w-3 h-3" strokeWidth={2.25} />;
  if (method === "WALLET") return <Wallet className="w-3 h-3" strokeWidth={2.25} />;
  return <ShoppingBag className="w-3 h-3" strokeWidth={2.25} />;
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
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-slate-400 dark:text-slate-500">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-50 to-white dark:from-slate-800 dark:to-slate-800/60 border border-emerald-100 dark:border-slate-700 shadow-[0_8px_20px_-8px_rgba(16,185,129,0.25)] flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" strokeWidth={2} />
          </div>
          <p className="text-[13px] font-semibold">Loading completed orders…</p>
        </div>
      )}

      {status === "error" && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-50 to-white dark:from-slate-800 dark:to-slate-800/60 border border-red-100 dark:border-red-900/30 shadow-[0_8px_20px_-8px_rgba(239,68,68,0.25)] flex items-center justify-center">
            <WifiOff className="w-6 h-6 text-red-400 dark:text-red-500" strokeWidth={1.75} />
          </div>
          <div className="text-center">
            <p className="text-[14px] font-bold text-slate-700 dark:text-slate-300">Couldn&apos;t load completed orders</p>
            <p className="text-[12px] text-slate-400 dark:text-slate-500 mt-1">{error}</p>
          </div>
          <button
            onClick={() => void load(selectedDate)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={2.5} />
            Retry
          </button>
        </div>
      )}

      {status === "ready" && orders.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-emerald-50 to-white dark:from-slate-800 dark:to-slate-800/60 border border-emerald-100 dark:border-slate-700 shadow-[0_10px_24px_-10px_rgba(16,185,129,0.25)] flex items-center justify-center">
            <PackageCheck className="w-7 h-7 text-emerald-500 dark:text-emerald-400" strokeWidth={1.75} />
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
        <div className="space-y-3">
          {orders.map((order) => {
            const isExpanded = expandedId === order.id;
            const itemCount  = order.items.length;
            const members    = order.members ?? [];
            const payments   = order.payments ?? [];
            const visibleMembers = members.slice(0, 4);
            const memberOverflow = members.length - visibleMembers.length;

            return (
              <div
                key={order.id}
                className={`
                  relative rounded-[20px] overflow-hidden
                  bg-gradient-to-b from-white to-emerald-50/20 dark:from-slate-800 dark:to-slate-800/70
                  border border-emerald-100/80 dark:border-emerald-800/20
                  shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_28px_-14px_rgba(15,23,42,0.18)]
                  dark:shadow-[0_1px_2px_rgba(0,0,0,0.30),0_10px_28px_-14px_rgba(0,0,0,0.55)]
                  transition-shadow duration-200
                  ${isExpanded ? "shadow-[0_4px_24px_-8px_rgba(16,185,129,0.22)] dark:shadow-[0_4px_28px_-8px_rgba(16,185,129,0.18)]" : ""}
                `}
              >
                {/* Top gradient accent */}
                <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-400 to-teal-400 opacity-80" />

                {/* Subtle premium sheen */}
                <div className="pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/50 dark:bg-white/[0.03] blur-2xl" />

                <button
                  onClick={() => setExpandedId(isExpanded ? null : order.id)}
                  className="relative w-full flex items-center gap-4 pl-5 pr-4 pt-4 pb-4 text-left hover:bg-emerald-50/30 dark:hover:bg-slate-700/20 transition-colors duration-150"
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-[0_4px_12px_rgba(16,185,129,0.30)] flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-4.5 h-4.5 text-white" strokeWidth={2.5} />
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

                    {/* Guest avatar stack */}
                    {visibleMembers.length > 0 && (
                      <div className="flex items-center gap-1.5 mt-2">
                        <div className="flex -space-x-1.5">
                          {visibleMembers.map((name, i) => {
                            const c = guestStyle(name);
                            return (
                              <span
                                key={`${name}-${i}`}
                                title={name}
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[7.5px] font-black ring-2 ring-white dark:ring-slate-800 ${c.bg} ${c.text}`}
                              >
                                {initials(name)}
                              </span>
                            );
                          })}
                          {memberOverflow > 0 && (
                            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[7.5px] font-black ring-2 ring-white dark:ring-slate-800 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                              +{memberOverflow}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate">
                          {members.length === 1 ? members[0] : `${members.length} guests`}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className="text-[13px] font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatCurrency(order.total)}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-300 dark:text-slate-600 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                      strokeWidth={2.5}
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="relative border-t border-emerald-100/70 dark:border-slate-700/60 pl-5 pr-4 pt-3.5 pb-4 space-y-4">

                    {/* Guests */}
                    {members.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 mb-2">
                          <Users className="w-3 h-3 text-slate-300 dark:text-slate-600" strokeWidth={2.25} />
                          <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500">
                            Guests at Table
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {members.map((name, i) => {
                            const c = guestStyle(name);
                            return (
                              <span
                                key={`${name}-${i}`}
                                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ring-1 ${c.bg} ${c.text} ${c.ring}`}
                              >
                                {name}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Items */}
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <PackageCheck className="w-3 h-3 text-slate-300 dark:text-slate-600" strokeWidth={2.25} />
                        <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500">
                          Items Ordered
                        </span>
                      </div>
                      {itemCount === 0 ? (
                        <p className="text-[12px] text-slate-400 dark:text-slate-500 italic py-1">
                          No item details available
                        </p>
                      ) : (
                        <ul className="space-y-1.5">
                          {order.items.map((item, i) => {
                            const c = item.guestNickname ? guestStyle(item.guestNickname) : null;
                            return (
                              <li
                                key={item.id ?? i}
                                className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-50/80 dark:bg-slate-700/30"
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 dark:bg-emerald-600 flex-shrink-0" />
                                <span className="text-[12px] font-black text-slate-500 dark:text-slate-400 flex-shrink-0 tabular-nums">
                                  {item.quantity}×
                                </span>
                                <span className="text-[12px] text-slate-700 dark:text-slate-200 flex-1 leading-snug min-w-0">
                                  {item.name}
                                  {item.notes && (
                                    <span className="ml-1.5 text-[10px] text-slate-400 dark:text-slate-500 italic">
                                      · {item.notes}
                                    </span>
                                  )}
                                </span>
                                {c && (
                                  <span className={`flex-shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold ${c.bg} ${c.text}`}>
                                    {item.guestNickname}
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    {/* Payment breakdown */}
                    {payments.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 mb-2">
                          <Receipt className="w-3 h-3 text-slate-300 dark:text-slate-600" strokeWidth={2.25} />
                          <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500">
                            Payment
                          </span>
                        </div>
                        <div className="rounded-xl border border-slate-100 dark:border-slate-700/60 divide-y divide-slate-100 dark:divide-slate-700/60 overflow-hidden">
                          {payments.map((p, i) => (
                            <div key={i} className="flex items-center justify-between px-3 py-2 bg-white dark:bg-slate-800/40">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-400 flex-shrink-0">
                                  <MethodIcon method={p.method} />
                                </span>
                                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                                  {p.nickname}
                                </span>
                                <span className="text-[9px] font-bold uppercase tracking-wide text-slate-300 dark:text-slate-600 flex-shrink-0">
                                  {METHOD_LABEL[p.method] ?? p.method}
                                </span>
                              </div>
                              <span className="text-[11px] font-black text-slate-700 dark:text-slate-200 tabular-nums flex-shrink-0">
                                {formatCurrency(p.amount)}
                              </span>
                            </div>
                          ))}
                          <div className="flex items-center justify-between px-3 py-2 bg-emerald-50/60 dark:bg-emerald-900/10">
                            <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                              Total
                            </span>
                            <span className="text-[12px] font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {formatCurrency(order.total)}
                            </span>
                          </div>
                        </div>
                      </div>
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
