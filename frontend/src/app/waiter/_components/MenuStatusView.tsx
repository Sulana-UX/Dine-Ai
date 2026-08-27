"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { Clock, Search, X } from "lucide-react";
import { io, type Socket } from "socket.io-client";
import { getWsUrl } from "@/lib/socket-url";
import type { MenuItem, MenuCategory } from "@/types";

const PUBLIC_URL = "/api/v1/menu/public";

const CATEGORY_LABELS: Record<MenuCategory, string> = {
  APPETIZERS:  "Appetizers",
  MAIN_COURSE: "Main Course",
  FAST_FOOD:   "Fast Food",
  DESSERTS:    "Desserts",
  DRINKS:      "Drinks",
};

const CATEGORY_ORDER: MenuCategory[] = [
  "APPETIZERS",
  "MAIN_COURSE",
  "FAST_FOOD",
  "DESSERTS",
  "DRINKS",
];

interface MenuUpdatedPayload {
  action: "CREATED" | "UPDATED" | "DELETED" | "AVAILABILITY_CHANGED";
  item:   MenuItem;
}

async function fetchMenu(): Promise<MenuItem[]> {
  const res = await fetch(PUBLIC_URL, { cache: "no-store" });
  if (!res.ok) throw new Error(`${res.status}`);
  const data = await res.json() as MenuItem[];
  return data.filter((i) => !i.isDeleted);
}

export function MenuStatusView() {
  const [items, setItems]     = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [query, setQuery]     = useState("");
  const [live, setLive]       = useState(false);

  const socketRef  = useRef<Socket | null>(null);
  const searchRef  = useRef<HTMLInputElement>(null);

  // ── Initial fetch ────────────────────────────────────────────────────────
  useEffect(() => {
    fetchMenu()
      .then(setItems)
      .catch(() => setError("Could not load menu"))
      .finally(() => setLoading(false));
  }, []);

  // ── Socket.IO — /menu namespace ──────────────────────────────────────────
  useEffect(() => {
    const wsUrl = getWsUrl();
    const socket = io(`${wsUrl}/menu`, {
      transports:   ["polling", "websocket"],
      reconnection: true,
    });
    socketRef.current = socket;

    socket.on("connect", () => setLive(true));
    socket.on("disconnect", () => setLive(false));

    socket.on("menu_updated", ({ action, item }: MenuUpdatedPayload) => {
      setItems((prev) => {
        switch (action) {
          case "CREATED":
            return item.isDeleted ? prev : [...prev.filter((i) => i.id !== item.id), item];

          case "UPDATED":
          case "AVAILABILITY_CHANGED":
            if (item.isDeleted) return prev.filter((i) => i.id !== item.id);
            return prev.map((i) => (i.id === item.id ? item : i));

          case "DELETED":
            return prev.filter((i) => i.id !== item.id);

          default:
            return prev;
        }
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  // ── Filtered + grouped items ─────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => i.name.toLowerCase().includes(q));
  }, [items, query]);

  const categories = useMemo(
    () => CATEGORY_ORDER.filter((cat) => filtered.some((i) => i.category === cat)),
    [filtered],
  );

  const availableCount   = items.filter((i) => i.isAvailable).length;
  const unavailableCount = items.filter((i) => !i.isAvailable).length;

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">

      {/* Search bar */}
      <div className="relative">
        <Search
          className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none"
          strokeWidth={2.5}
        />
        <input
          ref={searchRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search menu items…"
          className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[13px] font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400 dark:focus:border-emerald-500 transition-all"
        />
        {query && (
          <button
            onClick={() => { setQuery(""); searchRef.current?.focus(); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={2.5} />
          </button>
        )}
      </div>

      {/* Stats row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            {availableCount} available
          </span>
          {unavailableCount > 0 && (
            <span className="text-[10px] font-bold text-red-500 dark:text-red-400">
              {unavailableCount} unavailable
            </span>
          )}
        </div>
        <span
          className={`flex items-center gap-1 text-[10px] font-semibold ${
            live
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-slate-400 dark:text-slate-500"
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${live ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"}`} />
          {live ? "Live" : "Connecting…"}
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="px-4 py-3 rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/40 text-[12px] font-semibold text-red-500 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      )}

      {/* No search results */}
      {!loading && query && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 gap-2 text-center">
          <p className="text-[13px] font-semibold text-slate-400 dark:text-slate-500">
            No items match &ldquo;{query}&rdquo;
          </p>
          <button
            onClick={() => setQuery("")}
            className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400"
          >
            Clear search
          </button>
        </div>
      )}

      {/* Category groups */}
      {!loading && !error && categories.map((cat) => {
        const catItems = filtered.filter((i) => i.category === cat);
        const catAvail = catItems.filter((i) => i.isAvailable).length;

        return (
          <div key={cat}>
            <div className="flex items-center gap-2 mb-2">
              <p className="text-[10px] font-black tracking-[0.18em] uppercase text-slate-400 dark:text-slate-500">
                {CATEGORY_LABELS[cat]}
              </p>
              <span className="text-[9px] font-bold text-slate-300 dark:text-slate-600">
                {catAvail}/{catItems.length}
              </span>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700 shadow-sm">
              {/* Column headers */}
              <div className="grid grid-cols-[1fr_auto_auto] gap-x-3 px-4 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-700">
                <span className="text-[9px] font-black tracking-[0.15em] uppercase text-slate-400 dark:text-slate-500">
                  Item
                </span>
                <span className="text-[9px] font-black tracking-[0.15em] uppercase text-slate-400 dark:text-slate-500 text-right">
                  Price
                </span>
                <span className="text-[9px] font-black tracking-[0.15em] uppercase text-slate-400 dark:text-slate-500 text-center w-[88px]">
                  Status
                </span>
              </div>

              {/* Rows */}
              <div className="bg-white dark:bg-slate-800 divide-y divide-slate-50 dark:divide-slate-700/60">
                {catItems.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-[1fr_auto_auto] gap-x-3 items-center px-4 py-3"
                  >
                    {/* Name + prep */}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`h-1.5 w-1.5 rounded-full flex-shrink-0 transition-colors duration-300 ${
                          item.isAvailable ? "bg-emerald-500" : "bg-red-400"
                        }`}
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-[13px] font-semibold truncate transition-colors duration-300 ${
                            item.isAvailable
                              ? "text-slate-800 dark:text-slate-100"
                              : "text-slate-400 dark:text-slate-500 line-through"
                          }`}
                        >
                          {item.name}
                        </p>
                        {item.estimatedPrepTime > 0 && (
                          <span className="flex items-center gap-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                            <Clock className="w-2.5 h-2.5" strokeWidth={2} />
                            {item.estimatedPrepTime} min
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Price */}
                    <span className="text-[13px] font-bold tabular-nums text-slate-700 dark:text-slate-300 text-right">
                      Rs. {item.price.toFixed(2)}
                    </span>

                    {/* Status badge */}
                    <div className="w-[88px] flex justify-center">
                      <span
                        className={`text-[9px] font-black px-2 py-1 rounded-full tracking-wide transition-colors duration-300 ${
                          item.isAvailable
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                            : "bg-red-50 text-red-500 dark:bg-red-900/20 dark:text-red-400"
                        }`}
                      >
                        {item.isAvailable ? "AVAILABLE" : "UNAVAILABLE"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })}

      {/* Empty state — no items at all */}
      {!loading && !error && items.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center gap-2">
          <p className="text-[14px] font-semibold text-slate-400 dark:text-slate-500">No menu items found</p>
          <p className="text-[11px] text-slate-300 dark:text-slate-600">Add items in the admin panel</p>
        </div>
      )}
    </div>
  );
}
