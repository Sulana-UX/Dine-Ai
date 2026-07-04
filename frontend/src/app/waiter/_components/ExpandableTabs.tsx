"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useOnClickOutside } from "usehooks-ts";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export interface TabItem {
  key:   string;
  title: string;
  icon:  LucideIcon;
  badge?: number;
}

interface ExpandableTabsProps {
  tabs:         TabItem[];
  activeKey:    string;
  onChange:     (key: string) => void;
  activeColor?: string;
  className?:   string;
}

const btnVariants = {
  animate: (active: boolean) => ({
    gap:          active ? "0.5rem" : 0,
    paddingLeft:  active ? "1rem"   : "0.6rem",
    paddingRight: active ? "1rem"   : "0.6rem",
  }),
};

const labelVariants = {
  initial: { width: 0,      opacity: 0 },
  animate: { width: "auto", opacity: 1 },
  exit:    { width: 0,      opacity: 0 },
};

const spring = { delay: 0.05, type: "spring", bounce: 0, duration: 0.55 } as const;

export function ExpandableTabs({
  tabs,
  activeKey,
  onChange,
  activeColor = "text-slate-900 dark:text-white",
  className,
}: ExpandableTabsProps) {
  const ref = React.useRef<HTMLDivElement>(null);

  useOnClickOutside(ref as React.RefObject<HTMLElement>, () => {
    // keep the active selection — only collapse visual expansion on outside click
  });

  return (
    <div
      ref={ref}
      className={cn(
        "flex items-center gap-1.5 flex-wrap",
        "rounded-2xl border border-slate-200 dark:border-slate-700",
        "bg-white dark:bg-slate-800",
        "px-1.5 py-1.5 shadow-sm",
        className,
      )}
    >
      {tabs.map((tab) => {
        const active = tab.key === activeKey;
        const Icon   = tab.icon;

        return (
          <motion.button
            key={tab.key}
            variants={btnVariants}
            initial={false}
            animate="animate"
            custom={active}
            transition={spring}
            onClick={() => onChange(tab.key)}
            className={cn(
              "relative flex items-center rounded-xl py-2 text-[13px] font-semibold",
              "transition-colors duration-200 outline-none",
              active
                ? cn("bg-slate-100 dark:bg-slate-700", activeColor)
                : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/60 hover:text-slate-700 dark:hover:text-slate-200",
            )}
          >
            <div className="relative flex-shrink-0">
              <Icon size={18} strokeWidth={active ? 2.5 : 2} />
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-red-500 text-white text-[8px] font-black flex items-center justify-center leading-none">
                  {tab.badge}
                </span>
              )}
            </div>

            <AnimatePresence initial={false}>
              {active && (
                <motion.span
                  variants={labelVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={spring}
                  className="overflow-hidden whitespace-nowrap"
                >
                  {tab.title}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}
