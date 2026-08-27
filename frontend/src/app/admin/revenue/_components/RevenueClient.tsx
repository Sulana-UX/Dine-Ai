"use client";

import { useState, useEffect, useCallback } from "react";
import { TrendingUp, Receipt, CreditCard, Wallet, ShoppingBag, Search, X } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// ─── Types ────────────────────────────────────────────────────────────────────

interface WeeklyPoint {
  date: string;
  revenue: number;
}

interface OrderItem {
  quantity: number;
  isPaid: boolean;
  MenuItem: { name: string; price: number };
}

interface BillOrder {
  id: number;
  TableSession: { tableNumber: string } | null;
  OrderItem: OrderItem[];
}

interface Bill {
  id: number;
  amount: string | number;
  paymentMethod: string;
  splitType: string;
  guestNickname: string | null;
  createdAt: string;
  Order: BillOrder | null;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getToken(): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : null;
}

function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatAmount(v: string | number): string {
  return `Rs. ${Number(v).toFixed(2)}`;
}

const METHOD_LABEL: Record<string, string> = {
  CARD:    "Card",
  WALLET:  "Wallet",
  COUNTER: "Counter",
};

const METHOD_STYLE: Record<string, string> = {
  CARD:    "bg-blue-100 text-blue-700",
  WALLET:  "bg-violet-100 text-violet-700",
  COUNTER: "bg-emerald-100 text-emerald-700",
};

function MethodIcon({ method }: { method: string }) {
  if (method === "CARD")    return <CreditCard className="w-3 h-3" strokeWidth={2} />;
  if (method === "WALLET")  return <Wallet className="w-3 h-3" strokeWidth={2} />;
  return <ShoppingBag className="w-3 h-3" strokeWidth={2} />;
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mt-6">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3 animate-pulse">
          <div className="flex justify-between">
            <div className="h-4 w-16 bg-slate-100 rounded-lg" />
            <div className="h-4 w-20 bg-slate-100 rounded-lg" />
          </div>
          <div className="h-7 w-28 bg-slate-100 rounded-lg" />
          <div className="space-y-2">
            <div className="h-3 w-full bg-slate-50 rounded" />
            <div className="h-3 w-3/4 bg-slate-50 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4">
      <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 mb-1">{label}</p>
      <p className="text-2xl font-black text-slate-800 leading-none">{value}</p>
      {sub && <p className="text-[11px] text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}

// ─── Bill card ────────────────────────────────────────────────────────────────

function BillCard({ bill }: { bill: Bill }) {
  const tableNumber = bill.Order?.TableSession?.tableNumber ?? "—";
  const orderId = bill.Order?.id != null ? `ORD-${bill.Order.id}` : null;
  const items = bill.Order?.OrderItem ?? [];
  const method = bill.paymentMethod ?? "COUNTER";

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col gap-3">
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[9px] font-bold tracking-[0.28em] uppercase text-slate-400 leading-none">Table</p>
          <p className="text-[2rem] font-black text-slate-800 leading-none mt-0.5">{tableNumber}</p>
          {orderId && (
            <p className="text-[9px] font-bold tracking-[0.18em] uppercase text-slate-400 mt-1">{orderId}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className={`flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full ${METHOD_STYLE[method] ?? "bg-slate-100 text-slate-600"}`}>
            <MethodIcon method={method} />
            {METHOD_LABEL[method] ?? method}
          </span>
          <span className="text-[10px] text-slate-400">{formatTime(bill.createdAt)}</span>
        </div>
      </div>

      {/* Amount */}
      <p className="text-[1.4rem] font-black text-[#f97316] leading-none">
        {formatAmount(bill.amount)}
      </p>

      {/* Guest */}
      {bill.guestNickname && (
        <p className="text-[11px] text-slate-500">
          <span className="font-medium">Guest:</span> {bill.guestNickname}
        </p>
      )}

      {/* Items */}
      {items.length > 0 && (
        <div className="border-t border-slate-50 pt-3 space-y-1.5">
          {items.map((item, i) => (
            <div key={i} className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-600">
                <span className="font-semibold">{item.quantity}×</span> {item.MenuItem.name}
              </span>
              <span className="text-[11px] text-slate-400 flex-shrink-0">
                Rs. {(Number(item.MenuItem.price) * item.quantity).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function RevenueClient() {
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [weeklyData, setWeeklyData] = useState<WeeklyPoint[]>([]);
  const [search, setSearch] = useState("");

  const fetchRevenue = useCallback(async (date: string) => {
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = {};
      const token = getToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch(`/api/v1/payments/revenue?date=${date}`, { headers });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = await res.json() as Bill[];
      setBills(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load revenue data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = getToken();
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    fetch("/api/v1/payments/weekly-revenue", { headers })
      .then((r) => r.json())
      .then((d) => setWeeklyData(d as WeeklyPoint[]))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    setTimeout(() => void fetchRevenue(selectedDate), 0);
  }, [selectedDate, fetchRevenue]);

  const totalRevenue = bills.reduce((sum, b) => sum + Number(b.amount), 0);
  const totalBills = bills.length;
  const avgBill = totalBills > 0 ? totalRevenue / totalBills : 0;

  const q = search.trim().toLowerCase();
  const visibleBills = q
    ? bills.filter((b) => {
        const table = (b.Order?.TableSession?.tableNumber ?? "").toLowerCase();
        const order = b.Order?.id != null ? `ord-${b.Order.id}` : "";
        const guest = (b.guestNickname ?? "").toLowerCase();
        const method = (b.paymentMethod ?? "").toLowerCase();
        return table.includes(q) || order.includes(q) || guest.includes(q) || method.includes(q);
      })
    : bills;

  return (
    <div className="p-6 lg:p-8 space-y-7 max-w-[1400px] mx-auto font-poppins">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-slate-400 dark:text-slate-500 mb-1">
            Finance
          </p>
          <h1 className="text-[1.75rem] font-black text-slate-800 dark:text-slate-100 tracking-tight leading-tight flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-[#f97316]" strokeWidth={2.5} />
            Revenue &amp; Bills
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5">
            View completed payments and revenue for any date.
          </p>
        </div>

        {/* Date picker */}
        <div className="flex flex-col gap-1">
          <label htmlFor="revenue-date" className="text-[10px] font-bold tracking-[0.15em] uppercase text-slate-400">
            Select Date
          </label>
          <input
            id="revenue-date"
            type="date"
            value={selectedDate}
            max={todayStr()}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-4 py-2 text-sm text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl shadow-sm outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/10 transition-all"
          />
        </div>
      </div>

      {/* ── Summary cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Revenue"
          value={`Rs. ${totalRevenue.toFixed(2)}`}
          sub={`${totalBills} ${totalBills === 1 ? "bill" : "bills"} on this date`}
        />
        <StatCard
          label="Total Bills"
          value={String(totalBills)}
          sub="Completed payments"
        />
        <StatCard
          label="Average Bill"
          value={totalBills > 0 ? `Rs. ${avgBill.toFixed(2)}` : "—"}
          sub="Per transaction"
        />
      </div>

      {/* ── Search bar ─────────────────────────────────────────────────── */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" strokeWidth={2} />
        <input
          type="text"
          placeholder="Search by table, order ID, guest, or payment method…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-10 py-2.5 text-sm text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl shadow-sm outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/10 transition-all"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-3.5 h-3.5" strokeWidth={2.5} />
          </button>
        )}
      </div>

      {/* ── Weekly revenue chart ───────────────────────────────────────── */}
      {weeklyData.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 pt-5 pb-3">
          <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 mb-4">
            Last 7 Days — Revenue Trend
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={weeklyData} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="date"
                tickFormatter={(v) =>
                  new Date(String(v)).toLocaleDateString("en-US", { weekday: "short", month: "numeric", day: "numeric" })
                }
                tick={{ fontSize: 10, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `Rs.${Number(v)}`}
                tick={{ fontSize: 10, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                width={64}
              />
              <Tooltip
                formatter={(value) => [`Rs. ${Number(value).toFixed(2)}`, "Revenue"]}
                labelFormatter={(label) =>
                  new Date(String(label)).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
                }
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  fontSize: "12px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                }}
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#f97316"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#f97316", strokeWidth: 0 }}
                activeDot={{ r: 6, fill: "#f97316", strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── Content area ───────────────────────────────────────────────── */}
      {loading ? (
        <Skeleton />
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-red-400">
          <Receipt className="w-10 h-10 opacity-40" strokeWidth={1.5} />
          <p className="text-[13px] font-medium">{error}</p>
        </div>
      ) : visibleBills.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-400 dark:text-slate-500">
          <Receipt className="w-10 h-10 opacity-40" strokeWidth={1.5} />
          <p className="text-[14px] font-semibold text-slate-500">
            {q ? "No bills match your search" : "No bills found"}
          </p>
          <p className="text-[12px]">
            {q ? `Try a different search term.` : `No completed payments for ${selectedDate}.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleBills.map((bill) => (
            <BillCard key={bill.id} bill={bill} />
          ))}
        </div>
      )}
    </div>
  );
}
