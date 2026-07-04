
"use client";

export function StatRow({ stats }: { stats: Record<string, number> }) {
  const tiles = [
    { label: "Calls",     value: stats.CALLS,     color: "text-red-500 dark:text-red-400",        pulse: true  },
    { label: "Ready",     value: stats.READY,     color: "text-blue-500 dark:text-blue-400",       pulse: true  },
    { label: "Preparing", value: stats.PREPARING, color: "text-orange-500 dark:text-orange-400",   pulse: false },
    { label: "Ordered",   value: stats.ORDERED,   color: "text-amber-500 dark:text-amber-400",     pulse: false },
    { label: "Seated",    value: stats.SEATED,    color: "text-yellow-500 dark:text-yellow-400",   pulse: false },
    { label: "Available", value: stats.AVAILABLE, color: "text-emerald-600 dark:text-emerald-400", pulse: false },
    { label: "Paid",      value: stats.PAID,      color: "text-slate-400 dark:text-slate-500",     pulse: false },
  ];
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
      {tiles.map(({ label, value, color, pulse }) => (
        <div key={label} className="flex flex-col items-center justify-center py-3 px-3 rounded-2xl min-w-[70px] bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm flex-shrink-0">
          <span className={`text-[1.5rem] font-black tabular-nums leading-none ${color} ${pulse && value > 0 ? "animate-pulse" : ""}`}>
            {value}
          </span>
          <span className="mt-1 text-[9px] font-bold tracking-[0.1em] uppercase text-slate-400 dark:text-slate-500">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
