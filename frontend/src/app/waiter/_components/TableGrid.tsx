"use client";
import { LayoutGrid } from "lucide-react";
import type { TableData } from "@/types";
import WaiterTableCard from "./WaiterTableCard";
import { EmptyState } from "./EmptyState";

export function TableGrid({ tables, now, onMarkServed, onAckWaiter, onRequestBill, onMarkItemServed, emptyMessage }: {
  tables:            TableData[];
  now:               number;
  onMarkServed:      (id: string) => void;
  onAckWaiter:       (id: string) => void;
  onRequestBill:     (id: string) => void;
  onMarkItemServed:  (itemId: number) => Promise<void>;
  emptyMessage:      string;
}) {
  if (tables.length === 0) return <EmptyState icon={LayoutGrid} message={emptyMessage} />;
  return (
    <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
      {tables.map((table) => (
        <WaiterTableCard
          key={table.id}
          table={table}
          now={now}
          onMarkServed={onMarkServed}
          onAckWaiter={onAckWaiter}
          onRequestBill={onRequestBill}
          onMarkItemServed={onMarkItemServed}
        />
      ))}
    </div>
  );
}
