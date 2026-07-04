"use client";
import { CheckCircle2 } from "lucide-react";
import type { TableData } from "@/types";
import { TableGrid } from "./TableGrid";

interface Props {
  alertTables:      TableData[];
  now:              number;
  onMarkServed:     (id: string) => void;
  onAckWaiter:      (id: string) => void;
  onRequestBill:    (id: string) => void;
  onMarkItemServed: (itemId: number) => Promise<void>;
}

export function AlertsView({ alertTables, now, onMarkServed, onAckWaiter, onRequestBill, onMarkItemServed }: Props) {
  if (alertTables.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 dark:text-emerald-400" strokeWidth={1.5} />
        </div>
        <p className="text-[15px] font-bold text-slate-700 dark:text-slate-300">All clear!</p>
        <p className="text-[13px] text-slate-400 dark:text-slate-500 text-center max-w-xs">
          No tables need attention right now
        </p>
      </div>
    );
  }

  return (
    <>
      {alertTables.some((t) => t.waiterCall) && (
        <div className="mb-5">
          <p className="text-[10px] font-black tracking-[0.18em] uppercase text-red-400 dark:text-red-500 mb-3">
            Waiter Calls
          </p>
          <TableGrid
            tables={alertTables.filter((t) => t.waiterCall)}
            now={now}
            onMarkServed={onMarkServed}
            onAckWaiter={onAckWaiter}
            onRequestBill={onRequestBill}
            onMarkItemServed={onMarkItemServed}
            emptyMessage=""
          />
        </div>
      )}
      {alertTables.some((t) => !t.waiterCall && t.status === "READY") && (
        <div>
          <p className="text-[10px] font-black tracking-[0.18em] uppercase text-blue-400 dark:text-blue-500 mb-3">
            Ready to Serve
          </p>
          <TableGrid
            tables={alertTables.filter((t) => !t.waiterCall && t.status === "READY")}
            now={now}
            onMarkServed={onMarkServed}
            onAckWaiter={onAckWaiter}
            onRequestBill={onRequestBill}
            onMarkItemServed={onMarkItemServed}
            emptyMessage=""
          />
        </div>
      )}
    </>
  );
}
