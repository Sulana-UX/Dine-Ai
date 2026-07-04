"use client";
import type { ElementType } from "react";

export function EmptyState({ icon: Icon, message }: { icon: ElementType; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400 dark:text-slate-600">
      <Icon className="w-8 h-8" strokeWidth={1.5} />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}
