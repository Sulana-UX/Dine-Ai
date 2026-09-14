"use client";

import { useMemo, useState } from "react";
import { Banknote, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import type { BillRequest } from "../_hooks/useWaiterSocket";

interface Props {
  request:        BillRequest;
  queueCount?:    number;
  hasActiveCalls?: boolean;
  onAcknowledge:  () => void;
  onConfirm:      (paymentId: number, amountTendered: number) => Promise<void>;
  onDismiss:      () => void;
}

export function BillRequestModal({ request, queueCount, hasActiveCalls, onAcknowledge, onConfirm, onDismiss }: Props) {
  const [acknowledged, setAcknowledged] = useState(false);
  const [minimized,    setMinimized]    = useState(false);
  const [tendered,     setTendered]     = useState("");
  const [confirming,   setConfirming]   = useState(false);
  const [done,         setDone]         = useState(false);
  const [error,        setError]        = useState("");

  const amountDue = Number(request.amount);
  const change = useMemo(() => {
    const t = parseFloat(tendered);
    return Number.isFinite(t) ? Math.max(0, t - amountDue) : null;
  }, [tendered, amountDue]);

  function handleAcknowledge() {
    onAcknowledge();
    setAcknowledged(true);
    setMinimized(true);
  }

  async function handleConfirm() {
    const t = parseFloat(tendered);
    if (!Number.isFinite(t) || t < amountDue) {
      setError(`Enter at least Rs. ${amountDue.toFixed(2)}`);
      return;
    }
    setError("");
    setConfirming(true);
    try {
      await onConfirm(request.paymentId, t);
      setDone(true);
      setMinimized(false);
      setTimeout(onDismiss, 1400);
    } catch {
      setError("Couldn't record payment. Please try again.");
    } finally {
      setConfirming(false);
    }
  }

  /* ── Minimized chip ─────────────────────────────────────────────────────── */
  if (minimized) {
    return (
      <div
        className={`fixed ${hasActiveCalls ? "bottom-40" : "bottom-24"} left-0 right-0 z-[998] flex justify-center px-4 pointer-events-none transition-all duration-300`}
      >
        <div
          className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl backdrop-blur-xl border border-amber-500/40"
          style={{
            background: "linear-gradient(135deg, rgba(26,15,0,0.95) 0%, rgba(13,10,0,0.98) 100%)",
            boxShadow: "0 12px 36px rgba(0,0,0,0.6), 0 0 20px rgba(251,191,36,0.18)",
          }}
        >
          {/* Icon */}
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: "linear-gradient(135deg, #92400e, #d97706)" }}
          >
            <Banknote className="w-4 h-4 text-white" strokeWidth={1.8} />
          </div>

          {/* Info — tap to expand */}
          <button
            onClick={() => setMinimized(false)}
            className="flex flex-col items-start leading-tight text-left"
          >
            <span className="text-[12px] font-black flex items-center gap-1.5" style={{ color: "rgba(251,191,36,0.90)" }}>
              Table {request.tableNumber} · {acknowledged ? "Heading over" : "Counter Payment"}
              {queueCount && queueCount > 1 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500/25 text-[10px] text-amber-200">
                  +{queueCount - 1} more
                </span>
              )}
            </span>
            <span className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
              Rs. {amountDue.toFixed(2)} — tap to {acknowledged ? "collect payment" : "expand"}
            </span>
          </button>

          {/* Expand button */}
          <button
            onClick={() => setMinimized(false)}
            className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-full"
            style={{ background: "rgba(255,255,255,0.06)" }}
            aria-label="Expand bill request"
          >
            <ChevronUp className="w-4 h-4" style={{ color: "rgba(255,255,255,0.40)" }} />
          </button>
        </div>
      </div>
    );
  }

  /* ── Full modal ─────────────────────────────────────────────────────────── */
  return (
    <div
      className="fixed inset-0 z-[998] flex flex-col items-center justify-between"
      style={{ background: "linear-gradient(180deg, #0d0a00 0%, #1a0f00 60%, #0d0500 100%)" }}
    >
      {/* Top bar */}
      <div className="w-full flex flex-col items-center pt-16 px-6">
        <div className="w-full flex justify-between items-center mb-2">
          {queueCount && queueCount > 1 ? (
            <span className="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[11px] font-bold">
              Queue: 1 of {queueCount}
            </span>
          ) : <div />}
          <button
            onClick={() => setMinimized(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-colors"
            style={{ color: "rgba(255,255,255,0.35)", background: "rgba(255,255,255,0.06)" }}
          >
            <ChevronDown className="w-3.5 h-3.5" />
            Minimize
          </button>
        </div>
        <p
          className="text-[11px] font-bold tracking-[0.3em] uppercase mb-2"
          style={{ color: "rgba(251,191,36,0.70)" }}
        >
          Counter Payment
        </p>
        <p className="text-[13px] font-medium" style={{ color: "rgba(255,255,255,0.40)" }}>
          {acknowledged
            ? "Waiting for you to collect the cash"
            : "Customer requests to pay in cash"}
        </p>
      </div>

      {/* Center */}
      <div className="flex flex-col items-center gap-6">
        <div className="relative flex items-center justify-center">
          <span
            className="absolute w-40 h-40 rounded-full animate-ping"
            style={{ backgroundColor: "rgba(251,191,36,0.08)", animationDuration: "1.8s" }}
          />
          <span
            className="absolute w-32 h-32 rounded-full animate-ping"
            style={{ backgroundColor: "rgba(251,191,36,0.12)", animationDuration: "1.8s", animationDelay: "0.5s" }}
          />
          <div
            className="relative w-24 h-24 rounded-full flex items-center justify-center"
            style={{
              background: done
                ? "linear-gradient(135deg, #065f46, #059669)"
                : "linear-gradient(135deg, #92400e, #d97706)",
              boxShadow: done
                ? "0 0 48px rgba(52,211,153,0.35), 0 0 80px rgba(52,211,153,0.12)"
                : "0 0 48px rgba(251,191,36,0.35), 0 0 80px rgba(251,191,36,0.12)",
              transition: "background 0.4s, box-shadow 0.4s",
            }}
          >
            {done
              ? <CheckCircle2 className="w-10 h-10 text-white" strokeWidth={1.8} />
              : <Banknote className="w-10 h-10 text-white" strokeWidth={1.8} />
            }
          </div>
        </div>

        <div className="text-center">
          <h2
            className="text-[38px] font-black tracking-tight leading-none mb-1"
            style={{ color: "rgba(255,255,255,0.95)" }}
          >
            Table {request.tableNumber}
          </h2>
          <p className="text-[15px] font-semibold mb-1" style={{ color: "rgba(251,191,36,0.85)" }}>
            Collect Rs. {amountDue.toFixed(2)}
          </p>
          <p className="text-[12px]" style={{ color: "rgba(255,255,255,0.30)" }}>
            Order #{request.orderId}
          </p>
        </div>

        {/* Cash entry + change — only once the waiter has acknowledged */}
        {acknowledged && !done && (
          <div className="w-full px-10 flex flex-col items-center gap-2">
            <label
              className="text-[10px] font-bold tracking-[0.2em] uppercase"
              style={{ color: "rgba(255,255,255,0.35)" }}
            >
              Amount Received
            </label>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={tendered}
              onChange={(e) => { setTendered(e.target.value); setError(""); }}
              placeholder="0.00"
              className="w-full text-center text-[22px] font-black py-2.5 rounded-xl outline-none"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(251,191,36,0.25)",
                color: "rgba(255,255,255,0.95)",
              }}
            />
            {change !== null && (
              <p className="text-[13px] font-semibold" style={{ color: "rgba(52,211,153,0.85)" }}>
                Change due: Rs. {change.toFixed(2)}
              </p>
            )}
            {error && (
              <p className="text-[12px] font-medium" style={{ color: "rgba(248,113,113,0.85)" }}>
                {error}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Bottom actions */}
      <div className="flex flex-col items-center gap-4 pb-20 w-full px-10">
        {!acknowledged ? (
          <button
            onClick={handleAcknowledge}
            className="w-full py-4 rounded-2xl font-black text-[15px] text-black transition-all active:scale-95"
            style={{
              background: "linear-gradient(135deg, #fbbf24, #f59e0b)",
              boxShadow: "0 8px 32px rgba(251,191,36,0.35)",
            }}
          >
            On My Way — Notify Customer
          </button>
        ) : (
          <button
            onClick={handleConfirm}
            disabled={confirming || done}
            className="w-full py-4 rounded-2xl font-black text-[15px] text-black transition-all active:scale-95 disabled:opacity-60"
            style={{
              background: done
                ? "linear-gradient(135deg, #059669, #34d399)"
                : "linear-gradient(135deg, #fbbf24, #f59e0b)",
              boxShadow: "0 8px 32px rgba(251,191,36,0.35)",
            }}
          >
            {done ? "Payment Recorded ✓" : confirming ? "Recording…" : "Payment Received"}
          </button>
        )}

        {!done && (
          <button
            onClick={onDismiss}
            className="text-[13px] font-medium"
            style={{ color: "rgba(255,255,255,0.30)" }}
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
