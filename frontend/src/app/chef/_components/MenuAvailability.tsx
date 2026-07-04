"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { Search, Loader2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// ── Types ──────────────────────────────────────────────────────────────────────

interface MenuItem {
  id:          number;
  name:        string;
  category:    string;
  isAvailable: boolean;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function getAuthHeaders(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const match = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  const token = match ? decodeURIComponent(match[1]) : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ── Toggle ─────────────────────────────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  disabled,
}: {
  checked:  boolean;
  onChange: () => void;
  disabled: boolean;
}) {
  return (
    <button
      onClick={onChange}
      disabled={disabled}
      aria-checked={checked}
      role="switch"
      className={`relative inline-flex h-7 w-12 flex-shrink-0 rounded-full border-2 transition-colors duration-200 focus:outline-none ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      } ${
        checked
          ? "bg-emerald-500 border-emerald-500"
          : "bg-slate-200 border-slate-200"
      }`}
    >
      <span
        className="pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm ring-0 mt-px"
        style={{
          transform:  checked ? "translateX(22px)" : "translateX(1px)",
          transition: "transform 0.18s cubic-bezier(0.4,0,0.2,1)",
        }}
      />
    </button>
  );
}

// ── MenuAvailability ───────────────────────────────────────────────────────────

export default function MenuAvailability() {
  const [items,   setItems]   = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [search,  setSearch]  = useState("");
  const [pending, setPending] = useState<Set<number>>(new Set());

  useEffect(() => {
    fetch("/api/v1/menu", { headers: getAuthHeaders() })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: MenuItem[]) => setItems(data))
      .catch(() => setError("Failed to load menu items."))
      .finally(() => setLoading(false));
  }, []);

  const toggleAvailability = useCallback(async (item: MenuItem) => {
    if (pending.has(item.id)) return;

    const next = !item.isAvailable;
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isAvailable: next } : i)));
    setPending((prev) => new Set([...prev, item.id]));

    try {
      const res = await fetch(`/api/v1/menu/${item.id}/availability`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body:    JSON.stringify({ isAvailable: next }),
      });
      if (!res.ok) throw new Error();
    } catch {
      // Revert on failure
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isAvailable: item.isAvailable } : i)));
    } finally {
      setPending((prev) => { const s = new Set(prev); s.delete(item.id); return s; });
    }
  }, [pending]);

  // ── Derived ──────────────────────────────────────────────────────────────────

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return q ? items.filter((i) => i.name.toLowerCase().includes(q)) : items;
  }, [items, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    for (const item of filtered) {
      const group = map.get(item.category) ?? [];
      group.push(item);
      map.set(item.category, group);
    }
    return map;
  }, [filtered]);

  const unavailableCount = useMemo(
    () => items.filter((i) => !i.isAvailable).length,
    [items],
  );

  // ── Render ───────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-slate-400 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 text-center">
        <AlertCircle className="w-8 h-8 text-red-400" strokeWidth={1.5} />
        <p className="text-[13px] font-semibold text-slate-500">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-[12px] font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">

      {/* ── Sticky top bar ────────────────────────────────────────────────── */}
      <div
        className="flex-shrink-0 bg-white border-b border-slate-100 px-4 py-3 space-y-3"
        style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}
      >
        {/* Stats row */}
        <div className="flex items-center gap-3">
          <span className="text-[13px] font-black text-slate-800">
            {items.length} items
          </span>
          {unavailableCount > 0 && (
            <motion.span
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-red-50 text-red-600 border border-red-100"
            >
              {unavailableCount} unavailable
            </motion.span>
          )}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" strokeWidth={2.5} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items…"
            className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-300 transition-all"
          />
          <AnimatePresence>
            {search && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{   opacity: 0, scale: 0.8 }}
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-slate-300 flex items-center justify-center text-white text-[10px] font-black hover:bg-slate-400 transition-colors"
              >
                ×
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Scrollable list ───────────────────────────────────────────────── */}
      <div
        className="flex-1 overflow-y-auto px-4 py-4 space-y-5"
        style={{ scrollbarWidth: "thin", scrollbarColor: "#CBD5E1 transparent" }}
      >
        {grouped.size === 0 && (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
            <p className="text-[13px] font-semibold text-slate-400">
              {search ? `No items match "${search}"` : "No menu items found"}
            </p>
          </div>
        )}

        {[...grouped.entries()].map(([category, categoryItems]) => (
          <div key={category}>
            {/* Category header */}
            <div className="flex items-center gap-2 mb-2 px-1">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
                {category}
              </p>
              <div className="flex-1 h-px bg-slate-100" />
              <span className="text-[10px] font-bold text-slate-400">
                {categoryItems.filter((i) => i.isAvailable).length}/{categoryItems.length}
              </span>
            </div>

            {/* Items */}
            <div className="space-y-1.5">
              {categoryItems.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border transition-colors duration-150 ${
                    item.isAvailable
                      ? "bg-white border-slate-100"
                      : "bg-slate-50 border-slate-100"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Availability dot */}
                    <div
                      className={`w-2 h-2 rounded-full flex-shrink-0 transition-colors duration-200 ${
                        item.isAvailable ? "bg-emerald-500" : "bg-red-400"
                      }`}
                    />
                    <p
                      className={`text-[13px] font-semibold leading-snug truncate transition-colors duration-200 ${
                        item.isAvailable ? "text-slate-800" : "text-slate-400"
                      }`}
                    >
                      {item.name}
                    </p>
                    {!item.isAvailable && (
                      <span className="flex-shrink-0 text-[10px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full bg-red-50 text-red-500 border border-red-100">
                        Off
                      </span>
                    )}
                  </div>

                  {pending.has(item.id) ? (
                    <Loader2 className="w-4 h-4 text-slate-400 animate-spin flex-shrink-0" />
                  ) : (
                    <Toggle
                      checked={item.isAvailable}
                      onChange={() => void toggleAvailability(item)}
                      disabled={pending.has(item.id)}
                    />
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
