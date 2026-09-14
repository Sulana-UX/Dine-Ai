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
    {
      key: "CALLS",
      label: "Calls",
      value: stats.CALLS ?? 0,
      icon: PhoneCall,
      ring: "border-red-500/30 dark:border-red-500/25",
      iconBg: "bg-gradient-to-br from-red-500 to-rose-600",
      iconFg: "text-white",
      glow: "shadow-[0_4px_16px_rgba(239,68,68,0.30)]",
      pulse: true,
    },
    {
      key: "READY",
      label: "Ready",
      value: stats.READY ?? 0,
      icon: BellRing,
      ring: "border-blue-500/30 dark:border-blue-500/25",
      iconBg: "bg-gradient-to-br from-blue-500 to-indigo-600",
      iconFg: "text-white",
      glow: "shadow-[0_4px_16px_rgba(59,130,246,0.30)]",
      pulse: true,
    },
    {
      key: "PREPARING",
      label: "Preparing",
      value: stats.PREPARING ?? 0,
      icon: Flame,
      ring: "border-orange-500/30 dark:border-orange-500/25",
      iconBg: "bg-gradient-to-br from-orange-500 to-amber-600",
      iconFg: "text-white",
      glow: "shadow-[0_4px_16px_rgba(249,115,22,0.25)]",
      pulse: false,
    },
    {
      key: "ORDERED",
      label: "Ordered",
      value: stats.ORDERED ?? 0,
      icon: ClipboardList,
      ring: "border-amber-500/30 dark:border-amber-500/25",
      iconBg: "bg-gradient-to-br from-amber-500 to-yellow-600",
      iconFg: "text-slate-950",
      glow: "shadow-[0_4px_16px_rgba(245,158,11,0.25)]",
      pulse: false,
    },
    {
      key: "SEATED",
      label: "Seated",
      value: stats.SEATED ?? 0,
      icon: Armchair,
      ring: "border-yellow-500/30 dark:border-yellow-500/25",
      iconBg: "bg-gradient-to-br from-yellow-400 to-amber-500",
      iconFg: "text-slate-950",
      glow: "shadow-[0_4px_16px_rgba(234,179,8,0.20)]",
      pulse: false,
    },
    {
      key: "AVAILABLE",
      label: "Available",
      value: stats.AVAILABLE ?? 0,
      icon: DoorOpen,
      ring: "border-emerald-500/30 dark:border-emerald-500/25",
      iconBg: "bg-gradient-to-br from-emerald-500 to-teal-600",
      iconFg: "text-white",
      glow: "shadow-[0_4px_16px_rgba(16,185,129,0.25)]",
      pulse: false,
    },
    {
      key: "PAID",
      label: "Paid",
      value: stats.PAID ?? 0,
      icon: Receipt,
      ring: "border-slate-300 dark:border-slate-700/60",
      iconBg: "bg-gradient-to-br from-slate-600 to-slate-800",
      iconFg: "text-white",
      glow: "shadow-[0_4px_16px_rgba(100,116,139,0.20)]",
      pulse: false,
    },
  ];

  return (
    <div className="flex items-stretch gap-2.5 overflow-x-auto pb-2 no-scrollbar -mx-1 px-1 font-poppins">
      {tiles.map(({ key, label, value, icon: Icon, ring, iconBg, iconFg, glow, pulse }) => (
        <div
          key={key}
          className={`
            relative flex flex-col items-center justify-center gap-1.5 py-3.5 px-4 min-w-[92px] flex-shrink-0
            rounded-2xl border ${ring}
            bg-white/80 dark:bg-slate-900/80 backdrop-blur-md
            shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_24px_-4px_rgba(0,0,0,0.50)]
            transition-all duration-200 hover:scale-[1.02]
          `}
        >
          <div
            className={`relative w-8 h-8 rounded-xl flex items-center justify-center ${iconBg} ${iconFg} ${glow} ${
              pulse && value > 0 ? "animate-pulse" : ""
            }`}
          >
            <Icon className="w-4 h-4" strokeWidth={2.25} />
          </div>
          <span className="text-[1.35rem] font-black tabular-nums leading-none text-slate-900 dark:text-white tracking-tight">
            {value}
          </span>
          <span className="text-[9px] font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
