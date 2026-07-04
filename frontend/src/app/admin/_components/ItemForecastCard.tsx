"use client";

import { useEffect, useState, useCallback } from "react";
import { ShoppingBag, RefreshCw, AlertCircle, Sparkles } from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────────

interface PredictedItem {
  menu_item_id:    number;
  menu_item_name:  string;
  category:        string;
  predicted_qty:   number;
  confidence:      "high" | "medium" | "low";
}

interface ItemForecastResult {
  target_date: string;
  predictions: PredictedItem[];
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function getAuthHeaders(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const match = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  const token = match ? decodeURIComponent(match[1]) : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const CATEGORY_LABELS: Record<string, string> = {
  MAIN_COURSE: "Main",
  FAST_FOOD:   "Fast Food",
  APPETIZERS:  "Starter",
  DESSERTS:    "Dessert",
  DRINKS:      "Drink",
};

const CATEGORY_COLORS: Record<string, string> = {
  MAIN_COURSE: "bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400",
  FAST_FOOD:   "bg-yellow-50 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400",
  APPETIZERS:  "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400",
  DESSERTS:    "bg-pink-50 text-pink-700 dark:bg-pink-900/20 dark:text-pink-400",
  DRINKS:      "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
};

const CONFIDENCE_DOT: Record<string, string> = {
  high:   "bg-emerald-400",
  medium: "bg-amber-400",
  low:    "bg-slate-300 dark:bg-slate-500",
};

function fmtDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

// ── Skeleton ───────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="animate-pulse space-y-3 px-5 py-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-700 flex-shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-36 bg-slate-100 dark:bg-slate-700 rounded-full" />
            <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full" style={{ width: `${60 - i * 8}%` }} />
          </div>
          <div className="w-10 h-5 bg-slate-100 dark:bg-slate-700 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

// ── Card ───────────────────────────────────────────────────────────────────────

export default function ItemForecastCard() {
  const [result, setResult]       = useState<ItemForecastResult | null>(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (force = false) => {
    force ? setRefreshing(true) : setLoading(true);
    setError(null);
    try {
      const url    = force ? "/api/v1/forecast/items/refresh" : "/api/v1/forecast/items";
      const method = force ? "POST" : "GET";
      const res    = await fetch(url, { method, headers: getAuthHeaders() });
      if (!res.ok) throw new Error(`${res.status}`);
      setResult(await res.json() as ItemForecastResult);
    } catch {
      setError("Could not load item forecast");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const predictions = result?.predictions ?? [];
  const maxQty      = predictions[0]?.predicted_qty ?? 1;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">

      {/* Header */}
      <div className="flex items-start justify-between px-5 pt-5 pb-0">
        <div>
          <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 mb-1">
            AI Prediction
          </p>
          <h2 className="text-[16px] font-black text-slate-800 dark:text-slate-100 tracking-tight">
            Tomorrow&apos;s Best Sellers
          </h2>
          {result && (
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
              Predicted for {fmtDate(result.target_date)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          {!loading && result && (
            <div className="px-2.5 py-1 bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800/30 rounded-xl">
              <span className="text-[9px] font-black text-purple-600 dark:text-purple-400 tracking-[0.12em] uppercase flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5" strokeWidth={2} />
                ML Model
              </span>
            </div>
          )}
          <button
            onClick={() => void load(true)}
            disabled={loading || refreshing}
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors disabled:opacity-40"
            title="Refresh prediction"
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
        <Skeleton />
      ) : error ? (
        <div className="flex flex-col items-center py-10 gap-2.5 px-5">
          <AlertCircle className="w-8 h-8 text-slate-200 dark:text-slate-600" strokeWidth={1.5} />
          <p className="text-[12px] text-slate-400 font-medium">{error}</p>
          <button
            onClick={() => void load()}
            className="text-[11px] font-semibold text-purple-500 hover:text-purple-700 transition-colors"
          >
            Try again
          </button>
        </div>
      ) : predictions.length === 0 ? (
        <div className="flex flex-col items-center py-10 gap-2">
          <ShoppingBag className="w-8 h-8 text-slate-200 dark:text-slate-600" strokeWidth={1.5} />
          <p className="text-[12px] text-slate-400 font-medium">Not enough sales data yet</p>
          <p className="text-[11px] text-slate-300 dark:text-slate-500 text-center px-6">
            Predictions will appear after the first orders are completed
          </p>
        </div>
      ) : (
        <div className="px-5 pt-4 pb-5 space-y-2.5">
          {predictions.map((item, i) => {
            const pct = maxQty > 0 ? (item.predicted_qty / maxQty) * 100 : 0;
            const catLabel = CATEGORY_LABELS[item.category] ?? item.category;
            const catColor = CATEGORY_COLORS[item.category] ?? "bg-slate-100 text-slate-600";
            const dotColor = CONFIDENCE_DOT[item.confidence] ?? CONFIDENCE_DOT.low;

            return (
              <div key={item.menu_item_id} className="flex items-center gap-3 group">
                {/* Rank */}
                <span className={`w-5 text-center text-[11px] font-black flex-shrink-0 ${
                  i === 0 ? "text-[#f97316]" : i === 1 ? "text-slate-500" : "text-slate-300 dark:text-slate-600"
                }`}>
                  {i + 1}
                </span>

                {/* Name + bar */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[12px] font-semibold text-slate-700 dark:text-slate-200 truncate leading-tight">
                      {item.menu_item_name}
                    </span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md flex-shrink-0 ${catColor}`}>
                      {catLabel}
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        i === 0 ? "bg-[#f97316]" : "bg-purple-400 dark:bg-purple-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Predicted qty + confidence */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} title={`${item.confidence} confidence`} />
                  <span className="text-[13px] font-black text-slate-700 dark:text-slate-200 tabular-nums">
                    {item.predicted_qty}
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">
                    sold
                  </span>
                </div>
              </div>
            );
          })}

          {/* Legend */}
          <div className="flex items-center gap-4 pt-2 border-t border-slate-100 dark:border-slate-700">
            {(["high", "medium", "low"] as const).map((c) => (
              <div key={c} className="flex items-center gap-1">
                <div className={`w-1.5 h-1.5 rounded-full ${CONFIDENCE_DOT[c]}`} />
                <span className="text-[9px] text-slate-400 dark:text-slate-500 capitalize">{c} confidence</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
