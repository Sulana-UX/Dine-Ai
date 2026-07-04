"use client";

import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { TrendingUp, RefreshCw, Star, AlertCircle } from "lucide-react";
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

// ── Types ──────────────────────────────────────────────────────────────────────

interface DayPrediction {
  date:              string;
  predicted_revenue: number;
  lower_bound:       number;
  upper_bound:       number;
  is_holiday:        boolean;
  holiday_name:      string | null;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function getAuthHeaders(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const match = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  const token = match ? decodeURIComponent(match[1]) : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function fmtRevenue(n: number): string {
  if (n >= 1_000_000) return `Rs. ${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `Rs. ${(n / 1_000).toFixed(1)}k`;
  return `Rs. ${Math.round(n)}`;
}

function shortDay(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function shortWeekday(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((d.getTime() - today.getTime()) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return d.toLocaleDateString("en-US", { weekday: "short" });
}

// ── Skeleton ───────────────────────────────────────────────────────────────────

function ForecastSkeleton() {
  return (
    <div className="animate-pulse space-y-4 p-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <div className="h-2.5 w-20 bg-slate-100 dark:bg-slate-700 rounded-full" />
          <div className="h-5 w-36 bg-slate-200 dark:bg-slate-600 rounded-lg" />
        </div>
        <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700" />
      </div>
      <div className="h-[180px] bg-slate-50 dark:bg-slate-700/40 rounded-xl" />
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="space-y-1">
            <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full" />
            <div className="h-3 bg-slate-200 dark:bg-slate-600 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Custom tooltip ─────────────────────────────────────────────────────────────

function ForecastTooltip({
  active, payload, label,
}: {
  active?: boolean;
  payload?: { value: number; dataKey: string }[];
  label?:  string;
}) {
  if (!active || !payload?.length) return null;
  const predicted = payload.find((p) => p.dataKey === "predicted_revenue")?.value;
  const lower     = payload.find((p) => p.dataKey === "lower_bound")?.value;
  const upper     = payload.find((p) => p.dataKey === "band")?.value;

  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl shadow-lg px-3.5 py-2.5 min-w-[160px]">
      <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">{label}</p>
      <p className="text-[14px] font-black text-[#f97316]">{fmtRevenue(predicted ?? 0)}</p>
      {lower !== undefined && upper !== undefined && (
        <p className="text-[10px] text-slate-400 mt-0.5">
          {fmtRevenue(lower)} – {fmtRevenue((lower ?? 0) + (upper ?? 0))}
        </p>
      )}
    </div>
  );
}

// ── Chart (SSR-safe wrapper) ───────────────────────────────────────────────────

function ForecastChart({ data }: { data: DayPrediction[] }) {
  const chartData = data.map((d) => ({
    label:             shortWeekday(d.date),
    predicted_revenue: d.predicted_revenue,
    lower_bound:       d.lower_bound,
    band:              d.upper_bound - d.lower_bound,
    is_holiday:        d.is_holiday,
  }));

  const maxVal = Math.max(...data.map((d) => d.upper_bound));

  return (
    <ResponsiveContainer width="100%" height={160}>
      <ComposedChart data={chartData} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: 600 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          domain={[0, Math.ceil(maxVal / 10_000) * 10_000]}
          tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`}
          tick={{ fontSize: 9, fill: "#94a3b8" }}
          axisLine={false}
          tickLine={false}
          width={32}
        />
        <Tooltip content={<ForecastTooltip />} />

        {/* Confidence band: invisible floor area stacked with band fill */}
        <Area
          dataKey="lower_bound"
          stackId="band"
          fill="transparent"
          stroke="none"
          isAnimationActive={false}
        />
        <Area
          dataKey="band"
          stackId="band"
          fill="#f97316"
          fillOpacity={0.12}
          stroke="none"
          isAnimationActive={false}
        />

        {/* Prediction line */}
        <Line
          dataKey="predicted_revenue"
          stroke="#f97316"
          strokeWidth={2.5}
          dot={{ r: 3, fill: "#f97316", strokeWidth: 0 }}
          activeDot={{ r: 5, fill: "#f97316" }}
          animationDuration={600}
          animationEasing="ease-out"
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

// ── Card ───────────────────────────────────────────────────────────────────────

export default function SalesForecastCard() {
  const [data, setData]       = useState<DayPrediction[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (force = false) => {
    force ? setRefreshing(true) : setLoading(true);
    setError(null);
    try {
      const url = force ? "/api/v1/forecast/refresh" : "/api/v1/forecast";
      const res = await fetch(url, {
        method:  force ? "POST" : "GET",
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error(`${res.status}`);
      setData(await res.json() as DayPrediction[]);
    } catch {
      setError("Could not load forecast");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  // Find peak day and holiday count
  const peakDay   = data?.reduce((best, d) => d.predicted_revenue > (best?.predicted_revenue ?? 0) ? d : best, data[0]);
  const holidays  = data?.filter((d) => d.is_holiday) ?? [];

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">

      {/* Header */}
      <div className="flex items-start justify-between px-5 pt-5 pb-0">
        <div>
          <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 mb-1">
            AI Forecast
          </p>
          <h2 className="text-[16px] font-black text-slate-800 dark:text-slate-100 tracking-tight">
            7-Day Revenue Prediction
          </h2>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
            Weather & Sri Lanka holidays considered
          </p>
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          {!loading && data && (
            <div className="px-2.5 py-1 bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-800/30 rounded-xl">
              <span className="text-[9px] font-black text-orange-600 dark:text-orange-400 tracking-[0.12em] uppercase">
                ML Model
              </span>
            </div>
          )}
          <button
            onClick={() => void load(true)}
            disabled={loading || refreshing}
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors disabled:opacity-40"
            title="Refresh forecast"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ${refreshing ? "animate-spin" : ""}`}
              strokeWidth={2}
            />
          </button>
        </div>
      </div>

      {/* Body */}
      {loading ? (
        <ForecastSkeleton />
      ) : error ? (
        <div className="flex flex-col items-center py-10 gap-2.5 px-5">
          <AlertCircle className="w-8 h-8 text-slate-200 dark:text-slate-600" strokeWidth={1.5} />
          <p className="text-[12px] text-slate-400 font-medium">{error}</p>
          <button
            onClick={() => void load()}
            className="text-[11px] font-semibold text-[#f97316] hover:text-orange-700 transition-colors"
          >
            Try again
          </button>
        </div>
      ) : data && data.length > 0 ? (
        <div className="px-5 pt-4 pb-5 space-y-4">

          {/* Chart */}
          <ForecastChart data={data} />

          {/* Day pills */}
          <div className="grid grid-cols-7 gap-1">
            {data.map((d) => (
              <div
                key={d.date}
                className={`flex flex-col items-center gap-0.5 px-1 py-1.5 rounded-xl text-center transition-colors ${
                  d.is_holiday
                    ? "bg-amber-50 dark:bg-amber-900/20"
                    : "bg-slate-50 dark:bg-slate-700/40"
                }`}
              >
                {d.is_holiday && (
                  <Star className="w-2.5 h-2.5 text-amber-500 fill-amber-400" strokeWidth={1} />
                )}
                <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 leading-none">
                  {shortWeekday(d.date)}
                </span>
                <span className={`text-[10px] font-black leading-none ${
                  d.is_holiday ? "text-amber-600 dark:text-amber-400" : "text-slate-700 dark:text-slate-200"
                }`}>
                  {(d.predicted_revenue / 1_000).toFixed(0)}k
                </span>
              </div>
            ))}
          </div>

          {/* Summary strip */}
          <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#f97316]" strokeWidth={2} />
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Peak: <span className="text-slate-800 dark:text-slate-100 font-black">{shortDay(peakDay?.date ?? "")}</span>
                <span className="text-[#f97316] ml-1 font-black">{fmtRevenue(peakDay?.predicted_revenue ?? 0)}</span>
              </span>
            </div>
            {holidays.length > 0 && (
              <div className="flex items-center gap-1">
                <Star className="w-3 h-3 text-amber-500 fill-amber-400" strokeWidth={1} />
                <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                  {holidays.length} holiday{holidays.length > 1 ? "s" : ""}
                </span>
              </div>
            )}
          </div>

          {/* Holiday names */}
          {holidays.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {holidays.map((d) => (
                <span
                  key={d.date}
                  className="inline-flex items-center gap-1 text-[9px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/40 px-2 py-0.5 rounded-full"
                >
                  <Star className="w-2 h-2 fill-amber-400" strokeWidth={0} />
                  {d.holiday_name} · {shortDay(d.date)}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center py-10 gap-2">
          <TrendingUp className="w-8 h-8 text-slate-200 dark:text-slate-600" strokeWidth={1.5} />
          <p className="text-[12px] text-slate-400 font-medium">No forecast data</p>
        </div>
      )}
    </div>
  );
}
