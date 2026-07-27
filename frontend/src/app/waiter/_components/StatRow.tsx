
"use client";

import type { ElementType } from "react";
import { PhoneCall, BellRing, Flame, ClipboardList, Armchair, DoorOpen, Receipt } from "lucide-react";

interface Tile {
  key:    string;
  label:  string;
  value:  number;
  icon:   ElementType;
  ring:   string;
  iconBg: string;
  iconFg: string;
  glow:   string;
  pulse:  boolean;
}

export function StatRow({ stats }: { stats: Record<string, number> }) {
  const tiles: Tile[] = [
    { key: "CALLS",     label: "Calls",     value: stats.CALLS,     icon: PhoneCall,     ring: "border-red-200/70 dark:border-red-800/40",         iconBg: "bg-gradient-to-br from-red-400 to-red-600",         iconFg: "text-white", glow: "shadow-[0_4px_14px_rgba(239,68,68,0.28)]",     pulse: true  },
    { key: "READY",     label: "Ready",     value: stats.READY,     icon: BellRing,      ring: "border-blue-200/70 dark:border-blue-800/40",       iconBg: "bg-gradient-to-br from-blue-400 to-blue-600",       iconFg: "text-white", glow: "shadow-[0_4px_14px_rgba(59,130,246,0.28)]",    pulse: true  },
    { key: "PREPARING", label: "Preparing", value: stats.PREPARING, icon: Flame,         ring: "border-orange-200/70 dark:border-orange-800/40",   iconBg: "bg-gradient-to-br from-orange-400 to-orange-600",   iconFg: "text-white", glow: "shadow-[0_4px_14px_rgba(249,115,22,0.24)]",    pulse: false },
    { key: "ORDERED",   label: "Ordered",   value: stats.ORDERED,   icon: ClipboardList, ring: "border-amber-200/70 dark:border-amber-800/40",     iconBg: "bg-gradient-to-br from-amber-400 to-amber-600",     iconFg: "text-white", glow: "shadow-[0_4px_14px_rgba(245,158,11,0.22)]",    pulse: false },
    { key: "SEATED",    label: "Seated",    value: stats.SEATED,    icon: Armchair,      ring: "border-yellow-200/70 dark:border-yellow-800/40",   iconBg: "bg-gradient-to-br from-yellow-400 to-yellow-500",   iconFg: "text-white", glow: "shadow-[0_4px_14px_rgba(234,179,8,0.20)]",     pulse: false },
    { key: "AVAILABLE", label: "Available", value: stats.AVAILABLE, icon: DoorOpen,      ring: "border-emerald-200/70 dark:border-emerald-800/40", iconBg: "bg-gradient-to-br from-emerald-400 to-emerald-600", iconFg: "text-white", glow: "shadow-[0_4px_14px_rgba(16,185,129,0.22)]",    pulse: false },
    { key: "PAID",      label: "Paid",      value: stats.PAID,      icon: Receipt,       ring: "border-slate-200/70 dark:border-slate-700/60",     iconBg: "bg-gradient-to-br from-slate-400 to-slate-500",     iconFg: "text-white", glow: "shadow-[0_4px_14px_rgba(100,116,139,0.16)]",   pulse: false },
  ];

  return (
    <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 -mx-0.5 px-0.5" style={{ scrollbarWidth: "none" }}>
      {tiles.map(({ key, label, value, icon: Icon, ring, iconBg, iconFg, glow, pulse }) => (
        <div
          key={key}
          className={`
            relative flex flex-col items-center justify-center gap-1.5 py-3.5 px-4 min-w-[86px] flex-shrink-0
            rounded-2xl border ${ring}
            bg-gradient-to-b from-white to-slate-50/80 dark:from-slate-800 dark:to-slate-800/60
            shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_20px_-8px_rgba(15,23,42,0.10)]
            dark:shadow-[0_1px_2px_rgba(0,0,0,0.20),0_8px_20px_-8px_rgba(0,0,0,0.45)]
          `}
        >
          <div className={`relative w-8 h-8 rounded-xl flex items-center justify-center ${iconBg} ${iconFg} ${glow} ${pulse && value > 0 ? "animate-pulse" : ""}`}>
            <Icon className="w-4 h-4" strokeWidth={2.25} />
          </div>
          <span
            className="text-[1.35rem] font-bold tabular-nums leading-none text-slate-800 dark:text-slate-100"
            style={{ fontFamily: "var(--font-cormorant),'Cormorant Garamond',Georgia,serif" }}
          >
            {value}
          </span>
          <span className="text-[8.5px] font-bold tracking-[0.14em] uppercase text-slate-400 dark:text-slate-500">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
