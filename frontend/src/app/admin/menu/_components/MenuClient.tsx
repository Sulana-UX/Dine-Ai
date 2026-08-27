"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Search, SlidersHorizontal, UtensilsCrossed, Loader2 } from "lucide-react";
import type { MenuItem, MenuItemFormData, MenuCategory } from "@/types";
import { menuService } from "../_services/menu.service";
import MenuCard from "./MenuCard";
import AddMenuItemForm from "./AddMenuItemForm";

// ─── Filter tabs ──────────────────────────────────────────────────────────────

type Filter = MenuCategory | "ALL";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "ALL",         label: "All Items"  },
  { value: "MAIN_COURSE", label: "Main Course"},
  { value: "FAST_FOOD",   label: "Fast Food"  },
  { value: "APPETIZERS",  label: "Appetizers" },
  { value: "DESSERTS",    label: "Desserts"   },
  { value: "DRINKS",      label: "Drinks"     },
];

// ─── Stats pill ───────────────────────────────────────────────────────────────

function StatPill({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div className={`flex items-center justify-between px-4 py-3 rounded-xl border ${color}`}>
      <span className="text-[11px] font-semibold leading-tight">{label}</span>
      <span className="text-xl font-black leading-none">{count}</span>
    </div>
  );
}

// ─── Main client component ────────────────────────────────────────────────────

export default function MenuClient() {
  const [items,      setItems]      = useState<MenuItem[]>([]);
  const [isLoading,  setIsLoading]  = useState(true);
  const [error,      setError]      = useState<string | null>(null);
  const [search,     setSearch]     = useState("");
  const [filter,     setFilter]     = useState<Filter>("ALL");
  const [showUnavail,setShowUnavail]= useState(true);
  const [formOpen,   setFormOpen]   = useState(false);
  const [editItem,   setEditItem]   = useState<MenuItem | null>(null);
  const [formKey,    setFormKey]    = useState(0);
  const [mounted,    setMounted]    = useState(false);

  // ── Load items on mount ────────────────────────────────────────────────────
  const load = useCallback(async () => {
    try {
      const data = await menuService.getAll();
      setItems(data);
      setError(null);
    } catch {
      setError("Failed to load menu items.");
    } finally {
      setIsLoading(false);
      setTimeout(() => setMounted(true), 50);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function handleRetry() {
    setIsLoading(true);
    setError(null);
    load();
  }

  // ── Filter + search (client-side) ─────────────────────────────────────────
  const visible = items.filter((item) => {
    if (item.isDeleted) return false;
    if (!showUnavail && !item.isAvailable) return false;
    if (filter !== "ALL" && item.category !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.aiTags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // ── Stat counts ───────────────────────────────────────────────────────────
  const active = items.filter((i) => !i.isDeleted && i.isAvailable).length;
  const unavail = items.filter((i) => !i.isDeleted && !i.isAvailable).length;

  // ── CRUD handlers ─────────────────────────────────────────────────────────

  async function handleSave(data: MenuItemFormData, id?: number) {
    if (id) {
      const updated = await menuService.update(id, data);
      setItems((prev) => prev.map((i) => (i.id === id ? updated : i)));
    } else {
      const created = await menuService.create(data);
      setItems((prev) => [created, ...prev]);
    }
  }

  function handleEdit(item: MenuItem) {
    setEditItem(item);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  }

  async function handleDelete(id: number) {
    // Optimistic: remove from UI immediately
    setItems((prev) => prev.filter((i) => i.id !== id));
    await menuService.remove(id);
  }

  async function handleToggle(id: number, current: boolean) {
    // Optimistic update
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, isAvailable: !current } : i)),
    );
    await menuService.toggleAvailability(id, current);
  }

  async function handleAiRefine(id: number) {
    const tags = await menuService.refineItemTags(id);
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? { ...i, aiTags: tags.aiTags, timeSlots: tags.timeSlots, weatherTags: tags.weatherTags }
          : i,
      ),
    );
  }

  function openAddForm() {
    setEditItem(null);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="p-6 lg:p-8 space-y-7 max-w-[1400px] mx-auto font-poppins">

      {/* ── Page heading ───────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-slate-400 dark:text-slate-500 mb-1">Smart Menu</p>
          <h1 className="text-[1.75rem] font-black text-slate-800 dark:text-slate-100 tracking-tight leading-tight">
            Menu Management
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5">
            {items.filter((i) => !i.isDeleted).length} items · AI-powered tagging
          </p>
        </div>
        <button
          onClick={openAddForm}
          className="
            flex items-center gap-2 px-5 py-2.5 rounded-xl flex-shrink-0
            bg-[#f97316] hover:bg-[#ea580c] text-white text-[13px] font-bold
            shadow-[0_4px_20px_rgba(249,115,22,0.32)]
            hover:shadow-[0_6px_26px_rgba(249,115,22,0.42)]
            transition-all duration-200
          "
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          Add Item
        </button>
      </div>

      {/* ── Stats ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatPill label="Total Items"  count={items.filter((i) => !i.isDeleted).length} color="text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700" />
        <StatPill label="Available"    count={active}   color="text-emerald-700 bg-emerald-50 border-emerald-200" />
        <StatPill label="Unavailable"  count={unavail}  color="text-red-600 bg-red-50 border-red-200" />
      </div>

      {/* ── Search + filters ─────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
            <Search className="w-3.5 h-3.5 text-slate-400" strokeWidth={2} />
          </span>
          <input
            type="search"
            placeholder="Search items, tags…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="
              w-full pl-10 pr-4 py-2.5 text-[13px] text-slate-700 dark:text-slate-200
              bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none
              placeholder:text-slate-400 dark:placeholder:text-slate-500
              focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10
              dark:focus:bg-slate-700
              transition-all duration-200
            "
          />
        </div>

        {/* Show unavailable toggle */}
        <button
          onClick={() => setShowUnavail((v) => !v)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-[12px] font-semibold transition-all duration-150 ${
            showUnavail
              ? "bg-slate-800 text-white border-slate-800"
              : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={2} />
          {showUnavail ? "All items" : "Available only"}
        </button>
      </div>

      {/* ── Category filter chips ─────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map(({ value, label }) => {
          const isActive = filter === value;
          const count    = value === "ALL"
            ? items.filter((i) => !i.isDeleted).length
            : items.filter((i) => !i.isDeleted && i.category === value).length;
          return (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all duration-150 ${
                isActive
                  ? "bg-[#f97316] text-white border-[#f97316]"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700"
              }`}
            >
              {label}
              <span className={`text-[9px] font-black px-1.5 py-px rounded-full ${
                isActive ? "bg-white/25" : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Grid ─────────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin" strokeWidth={1.5} />
          <p className="text-[13px] font-medium">Loading menu items…</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <p className="text-[13px] text-red-500 font-medium">{error}</p>
          <button onClick={handleRetry} className="text-[12px] text-[#f97316] font-semibold underline">
            Retry
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-slate-400">
          <UtensilsCrossed className="w-12 h-12" strokeWidth={1} />
          <div className="text-center">
            <p className="text-[14px] font-semibold text-slate-600 dark:text-slate-300">No items found</p>
            <p className="text-[12px] mt-1">
              {search ? "Try a different search term." : "Add your first menu item to get started."}
            </p>
          </div>
          {!search && (
            <button
              onClick={openAddForm}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#f97316] text-white text-[12px] font-bold hover:bg-[#ea580c] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
              Add First Item
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visible.map((item, i) => (
            <MenuCard
              key={item.id}
              item={item}
              index={i}
              mounted={mounted}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onToggle={handleToggle}
              onAiRefine={handleAiRefine}
            />
          ))}
        </div>
      )}

      {/* ── Add / Edit slide-over ─────────────────────────────────────────── */}
      <AddMenuItemForm
        key={formKey}
        open={formOpen}
        editItem={editItem}
        onClose={() => { setFormOpen(false); setEditItem(null); }}
        onSave={handleSave}
      />
    </div>
  );
}
