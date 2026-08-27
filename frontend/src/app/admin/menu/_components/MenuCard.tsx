"use client";

import { useState } from "react";
import {
  Pencil, Trash2, Sparkles, Clock, Loader2, ImageIcon,
} from "lucide-react";
import type { MenuItem, MenuCategory } from "@/types";

// ─── Category visual config ───────────────────────────────────────────────────

const CATEGORY: Record<MenuCategory, { label: string; badge: string }> = {
  MAIN_COURSE: { label: "Main Course", badge: "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400"  },
  FAST_FOOD:   { label: "Fast Food",   badge: "bg-amber-100 dark:bg-amber-900/30  text-amber-700 dark:text-amber-400"     },
  APPETIZERS:  { label: "Appetizers",  badge: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400" },
  DESSERTS:    { label: "Desserts",    badge: "bg-pink-100 dark:bg-pink-900/30    text-pink-700 dark:text-pink-400"        },
  DRINKS:      { label: "Drinks",      badge: "bg-blue-100 dark:bg-blue-900/30    text-blue-700 dark:text-blue-400"        },
};

// ─── Toggle switch ────────────────────────────────────────────────────────────

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      title={checked ? "Mark unavailable" : "Mark available"}
      className={`relative h-6 w-11 flex-shrink-0 cursor-pointer rounded-full transition-colors duration-200 focus:outline-none ${
        checked ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

export interface MenuCardProps {
  item:       MenuItem;
  index:      number;
  mounted:    boolean;
  onEdit:     (item: MenuItem) => void;
  onDelete:   (id: number) => void;
  onToggle:   (id: number, current: boolean) => void;
  onAiRefine: (id: number) => Promise<void>;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function MenuCard({
  item, index, mounted,
  onEdit, onDelete, onToggle, onAiRefine,
}: MenuCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isRefining,    setIsRefining]    = useState(false);

  const cat = CATEGORY[item.category] ?? { label: item.category, badge: "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300" };

  async function handleAiRefine() {
    setIsRefining(true);
    try {
      await onAiRefine(item.id);
    } finally {
      setIsRefining(false);
    }
  }

  const allTags = [
    ...item.aiTags,
    ...item.timeSlots,
    ...item.weatherTags,
  ].slice(0, 5);

  return (
    <div
      className={`
        bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm
        hover:shadow-md hover:-translate-y-0.5
        flex flex-col overflow-hidden font-poppins
        transition-all duration-200
        ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"}
      `}
      style={{ transitionDelay: `${index * 55}ms` }}
    >
      {/* ── Image ─────────────────────────────────────────────────────────── */}
      <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-700 flex-shrink-0 overflow-hidden">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.imageUrl}
            alt={item.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <ImageIcon className="w-10 h-10 text-slate-300 dark:text-slate-500" strokeWidth={1.5} />
          </div>
        )}

        {/* Unavailable dimmer */}
        {!item.isAvailable && (
          <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center">
            <span className="text-[10px] font-black tracking-[0.2em] uppercase text-white bg-slate-900/70 px-3 py-1 rounded-full">
              Unavailable
            </span>
          </div>
        )}

        {/* AI-refining overlay */}
        {isRefining && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-6 h-6 text-white animate-spin" strokeWidth={2} />
            <span className="text-[11px] font-bold text-white">Refining AI tags…</span>
          </div>
        )}
      </div>

      {/* ── Body ──────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col p-4 gap-2.5">

        {/* Category + toggle row */}
        <div className="flex items-center justify-between gap-2">
          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${cat.badge}`}>
            {cat.label}
          </span>
          <ToggleSwitch
            checked={item.isAvailable}
            onChange={() => onToggle(item.id, item.isAvailable)}
          />
        </div>

        {/* Name + price */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[14px] font-bold text-slate-800 dark:text-slate-100 leading-snug line-clamp-1 flex-1">
            {item.name}
          </h3>
          <span className="text-[14px] font-black text-slate-800 dark:text-slate-100 flex-shrink-0">
            Rs. {item.price.toFixed(2)}
          </span>
        </div>

        {/* Description */}
        {item.description && (
          <p className="text-[12px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 flex-1">
            {item.description}
          </p>
        )}

        {/* Prep time */}
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 font-medium">
          <Clock className="w-3.5 h-3.5" strokeWidth={2} />
          ~{item.estimatedPrepTime} min
        </div>

        {/* Tags */}
        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {allTags.map((tag) => (
              <span
                key={tag}
                className="text-[10px] font-semibold px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ── Action footer ─────────────────────────────────────────────────── */}
      <div className="px-4 pb-4 pt-1 flex gap-2 border-t border-slate-50 dark:border-slate-700">
        {confirmDelete ? (
          <>
            <button
              onClick={() => { onDelete(item.id); setConfirmDelete(false); }}
              className="flex-1 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-[11px] font-bold transition-colors"
            >
              Confirm Delete
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="flex-1 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-[11px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => onEdit(item)}
              className="flex flex-1 items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-[11px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 dark:hover:border-slate-500 transition-all duration-150"
            >
              <Pencil className="w-3.5 h-3.5" strokeWidth={2} />
              Edit
            </button>
            <button
              onClick={handleAiRefine}
              disabled={isRefining}
              className="flex flex-1 items-center justify-center gap-1.5 py-2 rounded-xl border border-orange-200 dark:border-orange-800/40 text-[#f97316] text-[11px] font-semibold hover:bg-orange-50 dark:hover:bg-orange-900/20 disabled:opacity-50 transition-all duration-150"
            >
              <Sparkles className="w-3.5 h-3.5" strokeWidth={2} />
              AI Refine
            </button>
            <button
              onClick={() => setConfirmDelete(true)}
              className="flex flex-1 items-center justify-center gap-1.5 py-2 rounded-xl border border-red-100 dark:border-red-900/40 text-red-500 dark:text-red-400 text-[11px] font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-150"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
              Delete
            </button>
          </>
        )}
      </div>
    </div>
  );
}
