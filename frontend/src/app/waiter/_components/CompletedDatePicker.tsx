"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  value:    string;              // "YYYY-MM-DD"
  onChange: (date: string) => void;
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function labelFor(key: string): string {
  const today = toDateKey(new Date());
  const yesterday = toDateKey(new Date(Date.now() - 86_400_000));
  if (key === today) return "Today";
  if (key === yesterday) return "Yesterday";
  return parseDateKey(key).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric",
    ...(key.slice(0, 4) !== today.slice(0, 4) ? { year: "numeric" } : {}),
  });
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

export function CompletedDatePicker({ value, onChange }: Props) {
  const [open, setOpen]           = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    const d = parseDateKey(value);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onOutsideClick(e: MouseEvent) {
      if (popRef.current && !popRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, [open]);

  function openPicker() {
    const d = parseDateKey(value);
    setViewMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    setOpen(true);
  }

  const todayKey  = toDateKey(new Date());
  const firstDay  = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
  const daysInMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate();
  const leadingBlanks = firstDay.getDay();
  const isCurrentOrFutureMonth =
    viewMonth.getFullYear() > new Date().getFullYear() ||
    (viewMonth.getFullYear() === new Date().getFullYear() && viewMonth.getMonth() >= new Date().getMonth());

  const cells: (number | null)[] = [
    ...Array(leadingBlanks).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="relative" ref={popRef}>
      <button
        onClick={() => (open ? setOpen(false) : openPicker())}
        className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-gradient-to-b from-white to-slate-50 dark:from-slate-800 dark:to-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700/60 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_6px_14px_-8px_rgba(15,23,42,0.15)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.25),0_6px_14px_-8px_rgba(0,0,0,0.45)] transition-colors"
      >
        <CalendarDays className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" strokeWidth={2} />
        <span className="text-[12px] font-bold text-slate-700 dark:text-slate-200">
          {labelFor(value)}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-xl z-50 p-3">
          <div className="flex items-center justify-between mb-2 px-1">
            <button
              onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" strokeWidth={2.5} />
            </button>
            <span className="text-[12px] font-black text-slate-700 dark:text-slate-200">
              {viewMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </span>
            <button
              disabled={isCurrentOrFutureMonth}
              onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" strokeWidth={2.5} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-y-1 mb-1">
            {WEEKDAYS.map((w, i) => (
              <span key={i} className="text-[9px] font-bold text-center text-slate-300 dark:text-slate-600 uppercase">
                {w}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1">
            {cells.map((day, i) => {
              if (day === null) return <span key={i} />;
              const key = toDateKey(new Date(viewMonth.getFullYear(), viewMonth.getMonth(), day));
              const isFuture   = key > todayKey;
              const isSelected = key === value;
              const isToday    = key === todayKey;

              return (
                <button
                  key={i}
                  disabled={isFuture}
                  onClick={() => { onChange(key); setOpen(false); }}
                  className={`
                    w-8 h-8 mx-auto rounded-lg text-[11px] font-bold transition-colors
                    ${isSelected
                      ? "bg-[#f97316] text-white"
                      : isFuture
                        ? "text-slate-200 dark:text-slate-700 cursor-not-allowed"
                        : isToday
                          ? "text-[#f97316] hover:bg-orange-50 dark:hover:bg-orange-950/30"
                          : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"}
                  `}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
