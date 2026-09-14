"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Phone,
  PhoneCall,
  Banknote,
  UtensilsCrossed,
  CheckCircle2,
  CheckCheck,
  Clock,
  User,
  Sparkles,
  ArrowRight,
  RefreshCw,
  X,
  AlertCircle,
  Coins,
} from "lucide-react";
import type { CallRequest, BillRequest } from "../_hooks/useWaiterSocket";
import type { TableData, OrderItem } from "@/types";

export type RequestFilter = "all" | "calls" | "bills" | "ready";

interface Props {
  calls:            CallRequest[];
  bills:            BillRequest[];
  tables:           TableData[];
  now:              number;
  onAnswerCall:     (tableNumber: string) => void;
  onAnswerAllCalls: () => void;
  onDismissCall:    (tableNumber: string) => void;
  onConfirmPayment: (paymentId: number, amountTendered: number) => Promise<void>;
  onAcknowledgeBill:(tableNumber: string, paymentId: number) => void;
  onDismissBill:    (paymentId: number) => void;
  onMarkItemServed: (itemId: number) => Promise<void>;
  onMarkServed:     (tableId: string) => Promise<void>;
  onRefresh?:       () => void;
}

function formatElapsed(timestamp: number, now: number): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const m = Math.floor(diffSec / 60);
  const s = diffSec % 60;
  return `${m}m ${s}s ago`;
}

export function RequestsView({
  calls,
  bills,
  tables,
  now,
  onAnswerCall,
  onAnswerAllCalls,
  onDismissCall,
  onConfirmPayment,
  onAcknowledgeBill,
  onDismissBill,
  onMarkItemServed,
  onMarkServed,
  onRefresh,
}: Props) {
  const [filter, setFilter] = useState<RequestFilter>("all");
  const [liveNow, setLiveNow] = useState(Date.now);

  // Bill payment local state map (paymentId -> tendered input string)
  const [tenderedMap, setTenderedMap] = useState<Record<number, string>>({});
  const [payingMap, setPayingMap] = useState<Record<number, boolean>>({});
  const [acknowledgedBills, setAcknowledgedBills] = useState<Record<number, boolean>>({});
  const [servingItemIds, setServingItemIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const timer = setInterval(() => setLiveNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Collect ready items from tables
  const readyItemsByTable = useMemo(() => {
    const list: { table: TableData; readyItems: OrderItem[] }[] = [];
    for (const t of tables) {
      const ready = t.orderItems.filter((it) => it.status === "READY");
      if (ready.length > 0) {
        list.push({ table: t, readyItems: ready });
      }
    }
    return list;
  }, [tables]);

  const readyItemsCount = useMemo(() => {
    return readyItemsByTable.reduce((acc, curr) => acc + curr.readyItems.length, 0);
  }, [readyItemsByTable]);

  const totalCount = calls.length + bills.length + readyItemsCount;

  // Handle Bill Confirm
  async function handleConfirmBill(bill: BillRequest) {
    const tendered = parseFloat(tenderedMap[bill.paymentId] || bill.amount);
    const amountDue = parseFloat(bill.amount);
    if (!Number.isFinite(tendered) || tendered < amountDue) {
      return;
    }

    setPayingMap((prev) => ({ ...prev, [bill.paymentId]: true }));
    try {
      await onConfirmPayment(bill.paymentId, tendered);
      onDismissBill(bill.paymentId);
    } finally {
      setPayingMap((prev) => ({ ...prev, [bill.paymentId]: false }));
    }
  }

  function handleAckBill(bill: BillRequest) {
    onAcknowledgeBill(bill.tableNumber, bill.paymentId);
    setAcknowledgedBills((prev) => ({ ...prev, [bill.paymentId]: true }));
  }

  async function handleServeDish(itemId?: number) {
    if (!itemId) return;
    setServingItemIds((prev) => ({ ...prev, [itemId]: true }));
    try {
      await onMarkItemServed(itemId);
    } finally {
      setServingItemIds((prev) => ({ ...prev, [itemId]: false }));
    }
  }

  return (
    <div className="flex flex-col gap-5 pb-28 max-w-3xl mx-auto w-full font-poppins">
      {/* ── Top Header Banner & Filter Pills ─────────────────────────────── */}
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[22px] sm:text-[24px] font-black text-slate-900 dark:text-white tracking-tight leading-none">
              Requests & Calls
            </h1>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
              Live guest assistance, bill requests, and kitchen pickups
            </p>
          </div>

          {onRefresh && (
            <button
              onClick={onRefresh}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors shadow-sm"
              title="Refresh requests"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* ── Quick Multi-Call Action (if multiple calls exist) ─────────────── */}
        {calls.length > 1 && (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-teal-500/15 to-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-3 w-3 flex-shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
              </span>
              <div>
                <p className="text-[13px] font-bold text-emerald-800 dark:text-emerald-300 leading-tight">
                  {calls.length} Tables Calling for Assistance
                </p>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400/80">
                  Notify all calling tables you are on the way
                </p>
              </div>
            </div>

            <button
              onClick={onAnswerAllCalls}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-[12px] shadow-md transition-all flex items-center gap-1.5 flex-shrink-0"
            >
              <CheckCheck className="w-4 h-4" />
              Answer All
            </button>
          </div>
        )}

        {/* ── Filter Segmented Tabs ────────────────────────────────────────── */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80 backdrop-blur-md overflow-x-auto no-scrollbar border border-slate-300/50 dark:border-slate-700/60 shadow-inner">
          {/* All */}
          <button
            onClick={() => setFilter("all")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
              filter === "all"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <span>All Requests</span>
            {totalCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-black">
                {totalCount}
              </span>
            )}
          </button>

          {/* Calls */}
          <button
            onClick={() => setFilter("calls")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
              filter === "calls"
                ? "bg-emerald-500 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Calls</span>
            {calls.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-white text-emerald-600 text-[10px] font-black">
                {calls.length}
              </span>
            )}
          </button>

          {/* Bills */}
          <button
            onClick={() => setFilter("bills")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
              filter === "bills"
                ? "bg-amber-500 text-slate-950 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Banknote className="w-3.5 h-3.5" />
            <span>Bill Requests</span>
            {bills.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-slate-950 text-amber-400 text-[10px] font-black">
                {bills.length}
              </span>
            )}
          </button>

          {/* Ready to Serve */}
          <button
            onClick={() => setFilter("ready")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12px] font-bold transition-all whitespace-nowrap ${
              filter === "ready"
                ? "bg-blue-500 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span>Kitchen Ready</span>
            {readyItemsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-white text-blue-600 text-[10px] font-black">
                {readyItemsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── Empty State ──────────────────────────────────────────────────── */}
      {totalCount === 0 && (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
          <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-8 h-8 text-emerald-500" strokeWidth={1.8} />
          </div>
          <h3 className="text-[17px] font-bold text-slate-900 dark:text-white">
            All Clear & Attended!
          </h3>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 max-w-xs mt-1">
            No pending customer calls, bill requests, or unserved dishes right now.
          </p>
        </div>
      )}

      {/* ── Content Sections ─────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4">

        {/* ── 1. CUSTOMER CALLS SECTION ───────────────────────────────────── */}
        {(filter === "all" || filter === "calls") && calls.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-black tracking-[0.15em] uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <PhoneCall className="w-3.5 h-3.5" />
                Customer Calls ({calls.length})
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {calls.map((call) => (
                <div
                  key={call.id || `call-${call.tableNumber}`}
                  className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-500/30 dark:border-emerald-500/25 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all hover:border-emerald-500/50 relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-emerald-500" />

                  <div className="flex items-center gap-3.5 pl-1">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
                      <Phone className="w-6 h-6 text-emerald-600 dark:text-emerald-400 animate-pulse" strokeWidth={2} />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[20px] font-black text-slate-900 dark:text-white leading-none">
                          Table {call.tableNumber}
                        </span>
                        {call.nickname && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold border border-emerald-300/40 dark:border-emerald-700/40">
                            <User className="w-3 h-3" />
                            {call.nickname}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[12px] font-medium text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <Clock className="w-3.5 h-3.5" />
                          {formatElapsed(call.timestamp, liveNow)}
                        </span>
                        <span>· Requested assistance</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                    <button
                      onClick={() => onDismissCall(call.tableNumber)}
                      className="px-3 py-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-[12px] font-semibold transition-colors"
                    >
                      Dismiss
                    </button>
                    <button
                      onClick={() => onAnswerCall(call.tableNumber)}
                      className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 active:scale-95 text-slate-950 font-black text-[13px] transition-all shadow-md flex items-center justify-center gap-2"
                    >
                      <Phone className="w-4 h-4" strokeWidth={2.5} />
                      On My Way
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── 2. BILL / CASH REQUESTS SECTION ─────────────────────────────── */}
        {(filter === "all" || filter === "bills") && bills.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-black tracking-[0.15em] uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <Banknote className="w-3.5 h-3.5" />
                Bill & Counter Payments ({bills.length})
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {bills.map((bill) => {
                const amountDue = parseFloat(bill.amount);
                const currentTendered = tenderedMap[bill.paymentId] ?? "";
                const parsedTendered = parseFloat(currentTendered);
                const change = Number.isFinite(parsedTendered) ? Math.max(0, parsedTendered - amountDue) : null;
                const isAck = acknowledgedBills[bill.paymentId];
                const isPaying = payingMap[bill.paymentId];

                return (
                  <div
                    key={`bill-${bill.paymentId}`}
                    className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-amber-500/30 dark:border-amber-500/25 shadow-md flex flex-col gap-4 transition-all relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-amber-500" />

                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pl-1">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/30 flex items-center justify-center flex-shrink-0">
                          <Banknote className="w-6 h-6 text-amber-600 dark:text-amber-400" strokeWidth={2} />
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[20px] font-black text-slate-900 dark:text-white leading-none">
                              Table {bill.tableNumber}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-bold border border-amber-300/40 dark:border-amber-700/40">
                              Order #{bill.orderId}
                            </span>
                          </div>
                          <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 mt-1">
                            Pay in cash requested by guest
                          </p>
                        </div>
                      </div>

                      <div className="text-left sm:text-right pl-1 sm:pl-0">
                        <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500">
                          Total Amount Due
                        </p>
                        <p className="text-[22px] font-black text-amber-600 dark:text-amber-400 leading-none mt-0.5">
                          Rs. {amountDue.toFixed(2)}
                        </p>
                      </div>
                    </div>

                    {/* Inline Cash Tendered & Change Form */}
                    <div className="p-3.5 rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 justify-between">
                      <div className="flex items-center gap-2.5 flex-1">
                        <Coins className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                        <div className="flex flex-col">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Amount Received (Rs.)
                          </span>
                          <input
                            type="number"
                            inputMode="decimal"
                            min={amountDue}
                            step="0.01"
                            value={currentTendered}
                            onChange={(e) =>
                              setTenderedMap((prev) => ({ ...prev, [bill.paymentId]: e.target.value }))
                            }
                            placeholder={amountDue.toFixed(2)}
                            className="w-full sm:w-36 font-black text-[16px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-900 dark:text-white outline-none focus:border-amber-500"
                          />
                        </div>
                        {change !== null && change > 0 && (
                          <div className="flex flex-col pl-2 border-l border-amber-500/30">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                              Change Due
                            </span>
                            <span className="text-[15px] font-black text-emerald-600 dark:text-emerald-400">
                              Rs. {change.toFixed(2)}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Bill Card Action Buttons */}
                      <div className="flex items-center gap-2 justify-end">
                        {!isAck && (
                          <button
                            onClick={() => handleAckBill(bill)}
                            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[12px] transition-colors"
                          >
                            On My Way
                          </button>
                        )}
                        <button
                          onClick={() => handleConfirmBill(bill)}
                          disabled={isPaying}
                          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 active:scale-95 text-slate-950 font-black text-[12px] transition-all shadow-md flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {isPaying ? "Recording..." : "Confirm Payment"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── 3. READY TO SERVE (KITCHEN PICKUP) SECTION ──────────────────── */}
        {(filter === "all" || filter === "ready") && readyItemsByTable.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-black tracking-[0.15em] uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                <UtensilsCrossed className="w-3.5 h-3.5" />
                Dishes Ready for Pickup ({readyItemsCount})
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {readyItemsByTable.map(({ table, readyItems }) => (
                <div
                  key={`ready-table-${table.id}`}
                  className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-blue-500/30 dark:border-blue-500/25 shadow-md flex flex-col gap-3 transition-all relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-blue-500" />

                  <div className="flex items-center justify-between pl-1">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-500/15 dark:bg-blue-500/20 border border-blue-500/30 flex items-center justify-center flex-shrink-0">
                        <UtensilsCrossed className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <span className="text-[18px] font-black text-slate-900 dark:text-white leading-none">
                          Table {table.tableNumber}
                        </span>
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {readyItems.length} item{readyItems.length !== 1 ? "s" : ""} waiting for service
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => onMarkServed(table.id)}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 font-bold text-[11px] border border-blue-500/20 transition-colors"
                    >
                      Serve All Table Items
                    </button>
                  </div>

                  {/* Item List */}
                  <div className="flex flex-col gap-2 pl-1">
                    {readyItems.map((item) => (
                      <div
                        key={`ready-item-${item.id ?? item.name}`}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-blue-500/20 text-blue-600 dark:text-blue-300 text-[12px] font-black flex items-center justify-center">
                            {item.quantity}x
                          </span>
                          <span className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
                            {item.name}
                          </span>
                          {item.guestNickname && (
                            <span className="text-[10px] text-slate-400 dark:text-slate-500">
                              ({item.guestNickname})
                            </span>
                          )}
                        </div>

                        {item.id && (
                          <button
                            onClick={() => handleServeDish(item.id)}
                            disabled={servingItemIds[item.id]}
                            className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] shadow-sm transition-all active:scale-95 disabled:opacity-50"
                          >
                            {servingItemIds[item.id] ? "Serving..." : "Served ✓"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
