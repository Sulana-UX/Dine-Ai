"use client";

import { useState, useEffect, useMemo } from "react";
import {
  MessageSquareText, Star, Search, X, ChefHat, Hash, User as UserIcon,
  LayoutGrid, MessageSquareOff,
} from "lucide-react";
import { feedbackService, type FeedbackEntry } from "../_services/feedback.service";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1)  return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs  < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm px-5 py-4">
      <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 mb-1">{label}</p>
      <p className="text-2xl font-black text-slate-800 dark:text-slate-100 leading-none">{value}</p>
      {sub && <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

// ─── Star row ─────────────────────────────────────────────────────────────────

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className="w-3.5 h-3.5"
          strokeWidth={1.5}
          style={{
            color: n <= rating ? "#fbbf24" : "#cbd5e1",
            fill:  n <= rating ? "#fbbf24" : "transparent",
          }}
        />
      ))}
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-5 space-y-3 animate-pulse">
          <div className="flex justify-between">
            <div className="h-4 w-24 bg-slate-100 dark:bg-slate-700 rounded-lg" />
            <div className="h-4 w-16 bg-slate-100 dark:bg-slate-700 rounded-lg" />
          </div>
          <div className="h-3 w-full bg-slate-50 dark:bg-slate-700/60 rounded" />
          <div className="h-3 w-2/3 bg-slate-50 dark:bg-slate-700/60 rounded" />
          <div className="h-6 w-full bg-slate-50 dark:bg-slate-700/60 rounded-lg mt-2" />
        </div>
      ))}
    </div>
  );
}

// ─── Feedback card ────────────────────────────────────────────────────────────

function FeedbackCard({ entry }: { entry: FeedbackEntry }) {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-5 flex flex-col gap-3">
      {/* Header row: stars + time */}
      <div className="flex items-start justify-between gap-2">
        <StarRow rating={entry.rating} />
        <span className="text-[10px] text-slate-400 dark:text-slate-500 flex-shrink-0 tabular-nums">
          {timeAgo(entry.createdAt)}
        </span>
      </div>

      {/* Comment */}
      {entry.comment ? (
        <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
          &ldquo;{entry.comment}&rdquo;
        </p>
      ) : (
        <p className="text-[12px] text-slate-400 dark:text-slate-500 italic">No comment left.</p>
      )}

      {/* Dish ratings chips if present */}
      {entry.itemRatings && entry.itemRatings.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {entry.itemRatings.map((item, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-700/40 shadow-xs"
            >
              <span className="font-semibold">{item.name || `Item #${item.menuItemId}`}</span>
              <span className="flex items-center text-amber-600 dark:text-amber-400 font-bold">
                ★ {item.rating}
              </span>
            </span>
          ))}
        </div>
      )}

      {/* Attribution chips */}
      <div className="flex flex-wrap items-center gap-1.5 mt-auto border-t border-slate-50 dark:border-slate-700/60 pt-3">
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300">
          <UserIcon className="w-3 h-3" strokeWidth={2} />
          {entry.customerName}
        </span>
        {entry.orderId != null && (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300">
            <Hash className="w-3 h-3" strokeWidth={2} />
            ORD-{entry.orderId}
          </span>
        )}
        {entry.tableNumber && (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300">
            <LayoutGrid className="w-3 h-3" strokeWidth={2} />
            Table {entry.tableNumber}
          </span>
        )}
        {entry.chefNames.length > 0 ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-400">
            <ChefHat className="w-3 h-3" strokeWidth={2} />
            {entry.chefNames.join(", ")}
          </span>
        ) : entry.orderId != null ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-700/60 text-slate-400 dark:text-slate-500">
            <ChefHat className="w-3 h-3" strokeWidth={2} />
            Chef unknown
          </span>
        ) : null}
      </div>
    </div>
  );
}

// ─── Empty / error states ──────────────────────────────────────────────────────

function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400 dark:text-slate-500">
      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
        <MessageSquareOff className="w-5 h-5" strokeWidth={1.5} />
      </div>
      <p className="text-[13px] font-medium">
        {hasFilters ? "No feedback matches your search." : "No feedback has been submitted yet."}
      </p>
    </div>
  );
}

// ─── FeedbackClient ─────────────────────────────────────────────────────────────

const RATING_OPTIONS: (number | null)[] = [null, 5, 4, 3, 2, 1];

export default function FeedbackClient() {
  const [entries, setEntries] = useState<FeedbackEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [search,  setSearch]  = useState("");
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);

  useEffect(() => {
    feedbackService.getAll()
      .then(setEntries)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load feedback."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (ratingFilter !== null && e.rating !== ratingFilter) return false;
      if (!q) return true;
      return (
        e.customerName.toLowerCase().includes(q) ||
        e.comment.toLowerCase().includes(q) ||
        e.chefNames.some((n) => n.toLowerCase().includes(q)) ||
        (e.orderId != null && String(e.orderId).includes(q)) ||
        (e.tableNumber ?? "").toLowerCase().includes(q)
      );
    });
  }, [entries, search, ratingFilter]);

  const totalCount     = entries.length;
  const avgRating      = totalCount > 0 ? entries.reduce((s, e) => s + e.rating, 0) / totalCount : 0;
  const fiveStarCount   = entries.filter((e) => e.rating === 5).length;
  const withComments    = entries.filter((e) => e.comment.trim().length > 0).length;

  return (
    <div className="p-6 lg:p-8 space-y-7 max-w-[1400px] mx-auto font-poppins">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div>
        <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-slate-400 dark:text-slate-500 mb-1">
          Guest Experience
        </p>
        <h1 className="text-[1.75rem] font-black text-slate-800 dark:text-slate-100 tracking-tight leading-tight flex items-center gap-2">
          <MessageSquareText className="w-6 h-6 text-[#f97316]" strokeWidth={2.5} />
          Feedback
        </h1>
        <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5">
          Ratings and comments left by guests after payment, with the chef who prepared each order.
        </p>
      </div>

      {/* ── Summary cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Total Reviews"  value={String(totalCount)} />
        <StatCard
          label="Average Rating"
          value={totalCount > 0 ? avgRating.toFixed(1) : "—"}
          sub={totalCount > 0 ? "out of 5" : undefined}
        />
        <StatCard
          label="5-Star Reviews"
          value={String(fiveStarCount)}
          sub={totalCount > 0 ? `${Math.round((fiveStarCount / totalCount) * 100)}% of total` : undefined}
        />
        <StatCard label="With Comments" value={String(withComments)} />
      </div>

      {/* ── Search + rating filter ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" strokeWidth={2} />
          <input
            type="text"
            placeholder="Search by customer, chef, order ID, table, or comment…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 text-sm text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl shadow-sm outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/10 transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-1 shadow-sm overflow-x-auto">
          {RATING_OPTIONS.map((r) => (
            <button
              key={r ?? "all"}
              onClick={() => setRatingFilter(r)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                ratingFilter === r
                  ? "bg-[#f97316]/10 text-[#f97316]"
                  : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
            >
              {r === null ? "All" : `${r}★`}
            </button>
          ))}
        </div>
      </div>

      {/* ── List ────────────────────────────────────────────────────────── */}
      {loading ? (
        <Skeleton />
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-20 gap-2 text-red-500 dark:text-red-400">
          <p className="text-[13px] font-medium">{error}</p>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState hasFilters={search.trim().length > 0 || ratingFilter !== null} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((entry) => (
            <FeedbackCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}
