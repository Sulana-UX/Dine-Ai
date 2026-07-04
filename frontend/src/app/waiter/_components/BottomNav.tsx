"use client";
import type { ElementType } from "react";

export type ActiveView = "table-overview" | "completed" | "my-orders" | "menu-status" | "profile";

export interface NavItem {
  key:     ActiveView;
  label:   string;
  icon:    ElementType;
  badge?:  number;
  center?: boolean;
}

export function BottomNav({ active, onChange, items }: {
  active:   ActiveView;
  onChange: (v: ActiveView) => void;
  items:    NavItem[];
}) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700"
      style={{ boxShadow: "0 -1px 12px rgba(0,0,0,0.06)" }}
    >
      <div className="flex items-end justify-around px-2 pb-safe">
        {items.map(({ key, label, icon: Icon, badge, center }) => {
          const isActive = active === key;

          if (center) {
            return (
              <div key={key} className="flex flex-col items-center" style={{ marginTop: "-20px" }}>
                <button
                  onClick={() => onChange(key)}
                  className={`w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-200 ${
                    isActive
                      ? "bg-slate-900 dark:bg-slate-100 scale-105 shadow-slate-900/30"
                      : "bg-slate-700 dark:bg-slate-300 hover:bg-slate-900 dark:hover:bg-white"
                  }`}
                >
                  <Icon
                    className={`w-6 h-6 ${isActive ? "text-white dark:text-slate-900" : "text-slate-300 dark:text-slate-700"}`}
                    strokeWidth={isActive ? 2.5 : 2}
                  />
                </button>
                <span className={`mt-1 mb-2 text-[10px] font-bold tracking-wide ${isActive ? "text-slate-900 dark:text-slate-100" : "text-slate-400 dark:text-slate-500"}`}>
                  {label}
                </span>
              </div>
            );
          }

          return (
            <button
              key={key}
              onClick={() => onChange(key)}
              className="flex flex-col items-center gap-0.5 pt-2.5 pb-3 px-3 relative"
            >
              <div className="relative">
                <Icon
                  className={`w-5 h-5 transition-colors duration-200 ${isActive ? "text-slate-900 dark:text-slate-100" : "text-slate-400 dark:text-slate-500"}`}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                {badge !== undefined && badge > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-red-500 text-white text-[8px] font-black flex items-center justify-center leading-none">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </div>
              <span className={`text-[10px] font-bold tracking-wide transition-colors duration-200 ${isActive ? "text-slate-900 dark:text-slate-100" : "text-slate-400 dark:text-slate-500"}`}>
                {label}
              </span>
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-slate-900 dark:bg-slate-100" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
