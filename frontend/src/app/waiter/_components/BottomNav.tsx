"use client";

import { motion } from "framer-motion";
import type { ElementType } from "react";

export type ActiveView =
  | "table-overview"
  | "requests"
  | "completed"
  | "my-orders"
  | "menu-status"
  | "profile";

export interface NavItem {
  key: ActiveView;
  label: string;
  icon: ElementType;
  badge?: number;
  center?: boolean;
}

export function BottomNav({
  active,
  onChange,
  items,
}: {
  active: ActiveView;
  onChange: (v: ActiveView) => void;
  items: NavItem[];
}) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 px-3 pb-3 sm:pb-5 pt-2 pointer-events-none font-poppins">
      <nav className="pointer-events-auto max-w-md mx-auto relative rounded-[24px] bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_12px_40px_-8px_rgba(15,23,42,0.18),0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_16px_48px_-8px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.06)] p-1.5 flex items-center justify-between gap-1">
        {items.map(({ key, label, icon: Icon, badge, center }) => {
          const isActive = active === key;

          if (center) {
            return (
              <motion.button
                key={key}
                whileTap={{ scale: 0.92 }}
                onClick={() => onChange(key)}
                className={`relative flex-1 py-2 px-1.5 rounded-[18px] flex flex-col items-center justify-center transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-tr from-[#f97316] to-[#ea580c] text-white shadow-[0_6px_20px_-2px_rgba(249,115,22,0.45)] ring-2 ring-orange-400/30"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100/60 dark:hover:bg-slate-800/60"
                }`}
              >
                <div className="relative flex items-center justify-center">
                  <Icon
                    className={`w-5 h-5 transition-transform duration-200 ${isActive ? "scale-110" : ""}`}
                    strokeWidth={isActive ? 2.5 : 2}
                  />
                  {badge !== undefined && badge > 0 && (
                    <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-red-500 text-white text-[8px] font-black flex items-center justify-center leading-none ring-2 ring-white dark:ring-slate-900">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[10px] font-bold tracking-tight mt-1 leading-none ${
                    isActive ? "text-white" : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {label}
                </span>
              </motion.button>
            );
          }

          return (
            <motion.button
              key={key}
              whileTap={{ scale: 0.92 }}
              onClick={() => onChange(key)}
              className="relative flex-1 py-2 px-1.5 rounded-[18px] flex flex-col items-center justify-center transition-colors duration-200 z-10"
            >
              {isActive && (
                <motion.div
                  layoutId="active-waiter-nav-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-[18px] bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 shadow-sm z-0"
                />
              )}

              <div className="relative z-10 flex items-center justify-center">
                <Icon
                  className={`w-5 h-5 transition-all duration-200 ${
                    isActive
                      ? "text-slate-900 dark:text-slate-100 scale-105"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                {badge !== undefined && badge > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-red-500 text-white text-[8px] font-black flex items-center justify-center leading-none ring-2 ring-white dark:ring-slate-900">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </div>

              <span
                className={`relative z-10 text-[10px] tracking-tight mt-1 leading-none transition-colors duration-200 ${
                  isActive
                    ? "font-bold text-slate-900 dark:text-slate-100"
                    : "font-medium text-slate-400 dark:text-slate-500"
                }`}
              >
                {label}
              </span>
            </motion.button>
          );
        })}
      </nav>
    </div>
  );
}
