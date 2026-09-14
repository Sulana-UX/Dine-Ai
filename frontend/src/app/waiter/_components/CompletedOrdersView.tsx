"use client";

import { useCallback, useEffect, useState, useMemo } from "react";
import {
  CheckCircle2,
  Clock,
  PackageCheck,
  ChevronDown,
  Hash,
  Loader2,
  WifiOff,
  RefreshCw,
  Users,
  Receipt,
  CreditCard,
  Wallet,
  ShoppingBag,
  Coins,
  TrendingUp,
  Utensils,
  Sparkles,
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
  COUNTER: "Cash / Counter",
};

function MethodIcon({ method }: { method: string }) {
  if (method === "CARD")   return <CreditCard className="w-3.5 h-3.5" strokeWidth={2} />;
  if (method === "WALLET") return <Wallet className="w-3.5 h-3.5" strokeWidth={2} />;
  return <Coins className="w-3.5 h-3.5" strokeWidth={2} />;
}

export type CompletedFilter = "all" | "counter" | "card";

export function CompletedOrdersView() {
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [orders, setOrders]             = useState<CompletedOrder[]>([]);
  const [status, setStatus]             = useState<"loading" | "ready" | "error">("loading");
  const [error, setError]               = useState<string | null>(null);
  const [expandedId, setExpandedId]     = useState<string | null>(null);
  const [filter, setFilter]             = useState<CompletedFilter>("all");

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

  // Metrics
  const totalRevenue = useMemo(() => {
    return orders.reduce((sum, ord) => sum + (ord.total || 0), 0);
  }, [orders]);

  const totalItemsServed = useMemo(() => {
    return orders.reduce((sum, ord) => sum + ord.items.reduce((iSum, it) => iSum + it.quantity, 0), 0);
  }, [orders]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    if (filter === "counter") {
      return orders.filter((o) => o.payments?.some((p) => p.method === "COUNTER"));
    }
    if (filter === "card") {
      return orders.filter((o) => o.payments?.some((p) => ["CARD", "WALLET"].includes(p.method)));
    }
    return orders;
  }, [orders, filter]);

  return (
    <div className="flex flex-col gap-5 pb-28 max-w-3xl mx-auto w-full font-poppins">
      {/* ── Top Header Banner & Date Selector ────────────────────────────── */}
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] sm:text-[24px] font-black text-slate-900 dark:text-white tracking-tight leading-none">
              Completed Orders
            </h1>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
              Historical settled tables, guest split payments, and receipt records
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <CompletedDatePicker value={selectedDate} onChange={setSelectedDate} />
            <button
              onClick={() => void load(selectedDate)}
              className="p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors shadow-sm"
              title="Refresh date records"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── Daily Summary Stat Cards ─────────────────────────────────────── */}
        {status === "ready" && orders.length > 0 && (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {/* Tables Settled */}
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col items-center sm:items-start text-center sm:text-left">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-1.5">
                <PackageCheck className="w-4 h-4" />
              </div>
              <span className="text-[18px] sm:text-[20px] font-black text-slate-900 dark:text-white leading-tight">
                {orders.length}
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Settled Tables
              </span>
            </div>

            {/* Total Revenue */}
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col items-center sm:items-start text-center sm:text-left">
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-1.5">
                <TrendingUp className="w-4 h-4" />
              </div>
              <span className="text-[18px] sm:text-[20px] font-black text-amber-600 dark:text-amber-400 leading-tight">
                {formatCurrency(totalRevenue)}
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Total Settled
              </span>
            </div>

            {/* Items Served */}
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col items-center sm:items-start text-center sm:text-left">
              <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-1.5">
                <Utensils className="w-4 h-4" />
              </div>
              <span className="text-[18px] sm:text-[20px] font-black text-slate-900 dark:text-white leading-tight">
                {totalItemsServed}
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Dishes Served
              </span>
            </div>
          </div>
        )}

        {/* ── Segmented Category Filter ──────────────────────────────────── */}
        {orders.length > 0 && (
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80 backdrop-blur-md overflow-x-auto no-scrollbar border border-slate-300/50 dark:border-slate-700/60 shadow-inner">
            <button
              onClick={() => setFilter("all")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
                filter === "all"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <span>All Settled</span>
              <span className="px-1.5 py-0.2 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-black">
                {orders.length}
              </span>
            </button>

            <button
              onClick={() => setFilter("counter")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
                filter === "counter"
                  ? "bg-amber-500 text-slate-950 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Cash / Counter</span>
            </button>

            <button
              onClick={() => setFilter("card")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
                filter === "card"
                  ? "bg-blue-500 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Card / Digital</span>
            </button>
          </div>
        )}
      </div>

      {/* ── Loading State ────────────────────────────────────────────────── */}
      {status === "loading" && (
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-slate-400 dark:text-slate-500">
          <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" strokeWidth={2.5} />
          </div>
          <p className="text-[13px] font-semibold">Retrieving history records…</p>
        </div>
      )}

      {/* ── Error State ──────────────────────────────────────────────────── */}
      {status === "error" && (
        <div className="flex flex-col items-center justify-center py-16 gap-4 text-center rounded-3xl bg-white dark:bg-slate-900 border border-red-500/20 shadow-sm p-6">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center">
            <WifiOff className="w-6 h-6" strokeWidth={2} />
          </div>
          <div>
            <p className="text-[15px] font-bold text-slate-900 dark:text-white">Couldn&apos;t load order history</p>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">{error}</p>
          </div>
          <button
            onClick={() => void load(selectedDate)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[12px] font-bold bg-emerald-600 text-white shadow-md transition-all active:scale-95"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Query
          </button>
        </div>
      )}

      {/* ── Empty State ──────────────────────────────────────────────────── */}
      {status === "ready" && filteredOrders.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm p-6">
          <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <PackageCheck className="w-8 h-8" strokeWidth={1.8} />
          </div>
          <div>
            <p className="text-[16px] font-bold text-slate-900 dark:text-white">No Completed Orders Found</p>
            <p className="text-[13px] text-slate-500 dark:text-slate-400 max-w-xs mt-1">
              No settled table records for the selected date filter.
            </p>
          </div>
        </div>
      )}

      {/* ── Orders List ──────────────────────────────────────────────────── */}
      {status === "ready" && filteredOrders.length > 0 && (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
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
                  relative rounded-2xl overflow-hidden
                  bg-white dark:bg-slate-900
                  border border-emerald-500/25 dark:border-emerald-500/20
                  shadow-md transition-all duration-200
                  ${isExpanded ? "shadow-lg ring-1 ring-emerald-500/30" : ""}
                `}
              >
                {/* Left accent strip */}
                <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-emerald-500" />

                <button
                  onClick={() => setExpandedId(isExpanded ? null : order.id)}
                  className="relative w-full flex items-center gap-4 pl-5 pr-4 py-4 text-left hover:bg-emerald-50/30 dark:hover:bg-slate-800/50 transition-colors duration-150"
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" strokeWidth={2.2} />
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
                        {order.tableNumber}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0" strokeWidth={2} />
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold tabular-nums">
                        Settled at {formatTime(order.completedAt)}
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
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-black ring-2 ring-white dark:ring-slate-900 ${c.bg} ${c.text}`}
                              >
                                {initials(name)}
                              </span>
                            );
                          })}
                          {memberOverflow > 0 && (
                            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-black ring-2 ring-white dark:ring-slate-900 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              +{memberOverflow}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                          {members.length === 1 ? members[0] : `${members.length} guests seated`}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Total & Chevron */}
                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <span className="text-[16px] font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatCurrency(order.total)}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 dark:text-slate-500 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                      strokeWidth={2.5}
                    />
                  </div>
                </button>

                {/* ── Expanded Detail Breakdown ─────────────────────────────── */}
                {isExpanded && (
                  <div className="relative border-t border-slate-100 dark:border-slate-800 pl-5 pr-4 pt-4 pb-4 space-y-4 bg-slate-50/50 dark:bg-slate-900/50">
                    {/* Guests List */}
                    {members.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 mb-2">
                          <Users className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" strokeWidth={2} />
                          <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500">
                            Seated Guests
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

                    {/* Items Breakdown */}
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <PackageCheck className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" strokeWidth={2} />
                        <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500">
                          Items Served & Billed ({itemCount})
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
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 shadow-sm"
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 dark:bg-emerald-500 flex-shrink-0" />
                                <span className="text-[12px] font-black text-slate-700 dark:text-slate-300 flex-shrink-0 tabular-nums">
                                  {item.quantity}×
                                </span>
                                <span className="text-[12px] font-bold text-slate-800 dark:text-slate-200 flex-1 leading-snug min-w-0">
                                  {item.name}
                                  {item.notes && (
                                    <span className="ml-1.5 text-[11px] text-slate-400 dark:text-slate-500 italic font-normal">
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
                          <Receipt className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" strokeWidth={2} />
                          <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500">
                            Payment Breakdown
                          </span>
                        </div>
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden bg-white dark:bg-slate-800/80 shadow-sm">
                          {payments.map((p, i) => (
                            <div key={i} className="flex items-center justify-between px-3.5 py-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 flex-shrink-0">
                                  <MethodIcon method={p.method} />
                                </span>
                                <span className="text-[12px] font-bold text-slate-800 dark:text-slate-200 truncate">
                                  {p.nickname}
                                </span>
                                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400 flex-shrink-0">
                                  {METHOD_LABEL[p.method] ?? p.method}
                                </span>
                              </div>
                              <span className="text-[12px] font-black text-slate-900 dark:text-white tabular-nums flex-shrink-0">
                                {formatCurrency(p.amount)}
                              </span>
                            </div>
                          ))}
                          <div className="flex items-center justify-between px-3.5 py-2.5 bg-emerald-50/80 dark:bg-emerald-950/40">
                            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                              Total Settled
                            </span>
                            <span className="text-[14px] font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {formatCurrency(order.total)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {order.orderId && (
                      <div className="flex items-center gap-1.5 pt-1">
                        <Hash className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 flex-shrink-0" strokeWidth={2} />
                        <span className="text-[11px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
                          Session Ref #{order.orderId}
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
