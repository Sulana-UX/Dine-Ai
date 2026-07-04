"use client";
import { Loader2, WifiOff } from "lucide-react";

export function PollingBadge({ status, onRefresh }: { status: string; onRefresh: () => void }) {
  if (status === "loading") return (
    <span className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
      <Loader2 className="w-3 h-3 animate-spin" strokeWidth={2.5} />Loading…
    </span>
  );
  if (status === "error") return (
    <button onClick={onRefresh} className="flex items-center gap-1.5 text-[10px] font-semibold text-red-500 dark:text-red-400">
      <WifiOff className="w-3 h-3" strokeWidth={2.5} />Retry
    </button>
  );
  return (
    <span className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
      </span>
      Live
    </span>
  );
}
