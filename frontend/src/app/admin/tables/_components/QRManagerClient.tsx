"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, QrCode, Loader2, TableProperties } from "lucide-react";
import { tablesService, type RestaurantTable } from "../_services/tables.service";
import QRCard from "./QRCard";

const HOTEL_NAME = "Aura Luxury Dining";

export default function QRManagerClient() {
  const [tables,     setTables]     = useState<RestaurantTable[]>([]);
  const [isLoading,  setIsLoading]  = useState(true);
  const [error,      setError]      = useState<string | null>(null);
  const [newNumber,  setNewNumber]  = useState("");
  const [adding,     setAdding]     = useState(false);
  const [addError,   setAddError]   = useState("");

  const load = useCallback(async () => {
    try {
      const data = await tablesService.getAll();
      setTables(data);
      setError(null);
    } catch {
      setError("Failed to load tables.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleAdd() {
    const num = newNumber.trim();
    if (!num) { setAddError("Enter a table number."); return; }
    setAdding(true);
    setAddError("");
    try {
      const table = await tablesService.create(num);
      setTables((prev) => [...prev, table].sort((a, b) =>
        a.tableNumber.localeCompare(b.tableNumber, undefined, { numeric: true })
      ));
      setNewNumber("");
    } catch (err: unknown) {
      setAddError(err instanceof Error ? err.message : "Failed to add table.");
    } finally {
      setAdding(false);
    }
  }

  async function handleUpdate(id: number, qrCodeUrl: string) {
    const updated = await tablesService.updateQr(id, qrCodeUrl);
    setTables((prev) => prev.map((t) => (t.id === id ? updated : t)));
  }

  async function handleDelete(id: number) {
    setTables((prev) => prev.filter((t) => t.id !== id));
    try {
      await tablesService.deactivate(id);
    } catch {
      load();
    }
  }

  return (
    <div className="p-6 lg:p-8 space-y-7 max-w-[1400px] mx-auto font-poppins">

      {/* ── Page heading ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-slate-400 dark:text-slate-500 mb-1">
            Table &amp; QR
          </p>
          <h1 className="text-[1.75rem] font-black text-slate-800 dark:text-slate-100 tracking-tight leading-tight">
            QR Code Manager
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5">
            {tables.length} table{tables.length !== 1 ? "s" : ""} · generate &amp; download luxury QR cards
          </p>
        </div>

        {/* Hotel badge — always dark-styled by design */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 dark:bg-slate-700 rounded-xl self-start sm:self-auto flex-shrink-0">
          <div className="w-5 h-5 rounded-md bg-[#f97316] flex items-center justify-center flex-shrink-0">
            <QrCode className="w-3 h-3 text-white" strokeWidth={2.5} />
          </div>
          <span className="text-[12px] font-bold text-white tracking-wide">{HOTEL_NAME}</span>
        </div>
      </div>

      {/* ── Stat pills ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          { label: "Total Tables", value: tables.length,                                       color: "text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700" },
          { label: "QR Generated", value: tables.filter((t) => t.qrCodeUrl !== null).length,  color: "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/40" },
          { label: "Pending QR",   value: tables.filter((t) => t.qrCodeUrl === null).length,  color: "text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800/40" },
        ].map(({ label, value, color }) => (
          <div key={label} className={`flex items-center justify-between px-4 py-3 rounded-xl border ${color}`}>
            <span className="text-[11px] font-semibold leading-tight">{label}</span>
            <span className="text-xl font-black leading-none">{value}</span>
          </div>
        ))}
      </div>

      {/* ── Add table ─────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-5">
        <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-slate-400 dark:text-slate-500 mb-3">
          Add New Table
        </p>
        <div className="flex gap-2.5">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Table number — e.g. 1, 2A, VIP-1…"
              value={newNumber}
              onChange={(e) => { setNewNumber(e.target.value); setAddError(""); }}
              onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); }}
              className="w-full px-3.5 py-2.5 text-[13px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none placeholder:text-slate-300 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all duration-200"
            />
            {addError && <p className="text-[11px] text-red-500 dark:text-red-400 mt-1">{addError}</p>}
          </div>
          <button
            onClick={handleAdd}
            disabled={adding}
            className="
              flex items-center gap-2 px-5 py-2.5 rounded-xl flex-shrink-0
              bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-60
              text-white text-[13px] font-bold
              shadow-[0_4px_20px_rgba(249,115,22,0.32)]
              hover:shadow-[0_6px_26px_rgba(249,115,22,0.42)]
              transition-all duration-200
            "
          >
            {adding
              ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
              : <Plus className="w-4 h-4" strokeWidth={2.5} />
            }
            Add Table
          </button>
        </div>
      </div>

      {/* ── Grid ──────────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-400 dark:text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin" strokeWidth={1.5} />
          <p className="text-[13px] font-medium">Loading tables…</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <p className="text-[13px] text-red-500 dark:text-red-400 font-medium">{error}</p>
          <button
            onClick={() => { setIsLoading(true); setError(null); load(); }}
            className="text-[12px] text-[#f97316] font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : tables.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-slate-400 dark:text-slate-500">
          <TableProperties className="w-12 h-12" strokeWidth={1} />
          <div className="text-center">
            <p className="text-[14px] font-semibold text-slate-600 dark:text-slate-300">No tables yet</p>
            <p className="text-[12px] mt-1">Add your first table above to generate a QR code.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {tables.map((table) => (
            <QRCard
              key={table.id}
              table={table}
              hotelName={HOTEL_NAME}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
