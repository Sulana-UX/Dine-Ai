// ─── Shared utility functions ─────────────────────────────────────────────────

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format an ISO timestamp as a human-readable duration from `now` (epoch ms). */
export function formatElapsed(iso: string, now: number): string {
  const totalSec = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1_000));
  if (totalSec < 60)             return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  if (mins < 60)                 return `${mins} min`;
  const hrs  = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

/** Format a number as a locale currency string. */
export function formatCurrency(
  amount: number,
  currency = "LKR",
  locale   = "en-LK",
): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
}
