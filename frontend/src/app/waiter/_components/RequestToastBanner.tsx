"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Phone, Banknote, ArrowRight, X, PhoneCall } from "lucide-react";
import type { CallRequest, BillRequest } from "../_hooks/useWaiterSocket";

interface Props {
  latestCall?: CallRequest | null;
  latestBill?: BillRequest | null;
  totalPending: number;
  onOpenRequests: () => void;
  onAnswerCall: (tableNumber: string) => void;
  onDismiss: () => void;
}

export function RequestToastBanner({
  latestCall,
  latestBill,
  totalPending,
  onOpenRequests,
  onAnswerCall,
  onDismiss,
}: Props) {
  if (!latestCall && !latestBill) return null;

  const isCall = !!latestCall;

  return (
    <AnimatePresence>
      <div className="fixed top-16 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none font-poppins">
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className="pointer-events-auto flex items-center gap-3 p-3 sm:px-4 sm:py-3 rounded-2xl shadow-2xl backdrop-blur-2xl border max-w-md w-full justify-between"
          style={{
            background: isCall
              ? "linear-gradient(135deg, rgba(6,78,59,0.95) 0%, rgba(2,44,34,0.98) 100%)"
              : "linear-gradient(135deg, rgba(26,15,0,0.95) 0%, rgba(13,10,0,0.98) 100%)",
            borderColor: isCall ? "rgba(16,185,129,0.4)" : "rgba(245,158,11,0.4)",
            boxShadow: isCall
              ? "0 12px 36px rgba(0,0,0,0.5), 0 0 20px rgba(16,185,129,0.2)"
              : "0 12px 36px rgba(0,0,0,0.5), 0 0 20px rgba(245,158,11,0.2)",
          }}
        >
          {/* Icon Beacon */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md ${
                isCall ? "bg-emerald-500 text-white" : "bg-amber-500 text-slate-950"
              }`}
            >
              {isCall ? (
                <PhoneCall className="w-5 h-5 animate-pulse" strokeWidth={2} />
              ) : (
                <Banknote className="w-5 h-5" strokeWidth={2} />
              )}
            </div>

            <button
              onClick={onOpenRequests}
              className="flex flex-col text-left leading-tight min-w-0 truncate"
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[13px] font-black truncate ${
                    isCall ? "text-emerald-300" : "text-amber-300"
                  }`}
                >
                  Table {isCall ? latestCall?.tableNumber : latestBill?.tableNumber}
                </span>
                {totalPending > 1 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-white text-[9px] font-extrabold">
                    +{totalPending - 1} more
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium text-white/70 truncate mt-0.5">
                {isCall
                  ? `${latestCall?.nickname ? `${latestCall.nickname} ` : ""}calling for waiter`
                  : `Bill requested: Rs. ${Number(latestBill?.amount || 0).toFixed(2)}`}
              </span>
            </button>
          </div>

          {/* Action cluster */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {isCall && latestCall && (
              <button
                onClick={() => onAnswerCall(latestCall.tableNumber)}
                className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 active:scale-95 text-slate-950 font-black text-[11px] transition-all shadow-md"
              >
                On My Way
              </button>
            )}

            <button
              onClick={onOpenRequests}
              className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-[11px] transition-colors flex items-center gap-1"
            >
              <span>View</span>
              <ArrowRight className="w-3 h-3" />
            </button>

            <button
              onClick={onDismiss}
              className="p-1 rounded-lg text-white/40 hover:text-white/80 transition-colors"
              aria-label="Dismiss toast"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
