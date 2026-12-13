"use client";

import { motion } from "framer-motion";
import { Clock, AlertTriangle, Check, ChefHat, Layers, Zap } from "lucide-react";
import type { BatchedCard } from "./kds.types";

// ── Helpers ────────────────────────────────────────────────────────────────────

export function ageMin(placedAt: Date, now: number) {
  return (now - placedAt.getTime()) / 60_000;
}

export function fmtAge(min: number) {
  if (min < 1) return "< 1 min";
  return `${Math.floor(min)} min`;
}

interface Urgency {
  border:   string;
  timeBg:   string;
  barColor: string;
  pulse:    boolean;
}

export function getUrgency(min: number): Urgency {
  if (min < 8)  return { border: "#E2E8F0", timeBg: "bg-slate-100 text-slate-600",   barColor: "transparent", pulse: false };
  if (min < 12) return { border: "#FCD34D", timeBg: "bg-amber-100 text-amber-700",   barColor: "#FCD34D",     pulse: false };
  if (min < 18) return { border: "#F97316", timeBg: "bg-orange-100 text-orange-700", barColor: "#F97316",     pulse: true  };
  return               { border: "#EF4444", timeBg: "bg-red-100 text-red-700",       barColor: "#EF4444",     pulse: true  };
}

// ── Allergy detection ──────────────────────────────────────────────────────────

const ALLERGY_WORDS = [
  "allerg", "nut", "peanut", "gluten", "dairy", "lactose",
  "shellfish", "prawn", "shrimp", "crab", "egg", "soy", "sesame", "fish",
];

export function isAllergyNote(notes: string) {
  const text = notes.toLowerCase();
  return ALLERGY_WORDS.some((w) => text.includes(w));
}

// ── OrderCard ──────────────────────────────────────────────────────────────────

export default function OrderCard({
  batch, now, onBump, onAccept,
}: {
  batch:    BatchedCard;
  now:      number;
  onBump:   () => void;
  onAccept: () => void;
}) {
  const age     = ageMin(batch.placedAt, now);
  const urgency = getUrgency(age);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1,  y: 0,  scale: 1   }}
      exit={{   opacity: 0,          scale: 0.93, transition: { duration: 0.18 } }}
      className="relative rounded-2xl select-none"
    >
      {/* ── Card ───────────────────────────────────────────────────────────── */}
      <div
        style={{
          border:     `2px solid ${urgency.border}`,
          transition: "border-color 4s ease",
        }}
        className="relative bg-white rounded-2xl overflow-hidden flex flex-col"
      >
        {/* Express priority bar — overrides urgency bar */}
        {batch.isExpress ? (
          <motion.div
            className="h-[3px] w-full flex-shrink-0"
            style={{ background: "linear-gradient(90deg, #f59e0b, #fbbf24, #f59e0b)" }}
            animate={{ opacity: [1, 0.5, 1] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
          />
        ) : urgency.barColor !== "transparent" && (
          <motion.div
            className="h-[3px] w-full flex-shrink-0"
            style={{ backgroundColor: urgency.barColor }}
            animate={urgency.pulse ? { opacity: [1, 0.3, 1] } : { opacity: 1 }}
            transition={urgency.pulse ? { duration: 1.5, repeat: Infinity, ease: "easeInOut" } : {}}
          />
        )}

        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-3 pb-2.5"
             style={{ borderBottom: "1px solid #F1F5F9" }}>
          {/* Table badges */}
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            {batch.tables.map((t) => (
              <span key={t} className="flex-shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-black text-white bg-slate-900">
                T{t}
              </span>
            ))}
            {batch.tables.length > 1 && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wide"
                    style={{ background: "#EFF6FF", color: "#1D4ED8", border: "1px solid #BFDBFE" }}>
                <Layers className="w-3 h-3" strokeWidth={2.5} />
                Batched
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {batch.isExpress && (
              <motion.span
                className="flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wide"
                style={{ background: "#FEF3C7", color: "#92400E", border: "1px solid #FCD34D" }}
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              >
                <Zap className="w-3 h-3" strokeWidth={2.5} />
                Express
              </motion.span>
            )}
            {batch.allPending && !batch.isExpress && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wide"
                    style={{ background: "#FEF3C7", color: "#92400E", border: "1px solid #FDE68A" }}>
                <ChefHat className="w-3 h-3" strokeWidth={2.5} />
                New
              </span>
            )}
            <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold ${urgency.timeBg}`}>
              <Clock className="w-3 h-3" strokeWidth={2.5} />
              {fmtAge(age)}
            </div>
          </div>
        </div>

        {/* Item row */}
        <div className="px-4 py-3 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[15px] font-bold text-slate-800 leading-snug">{batch.menuItemName}</span>
            <span className="flex-shrink-0 text-[14px] font-black text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-lg min-w-[36px] text-center tabular-nums">
              ×{batch.totalQty}
            </span>
          </div>
          {batch.notes && (isAllergyNote(batch.notes) ? (
            <div className="flex items-start gap-2 px-3 py-2 rounded-xl mt-2"
                 style={{ background: "#FEF2F2", border: "2px solid #EF4444" }}>
              <AlertTriangle className="w-4 h-4 flex-shrink-0 text-red-600 mt-px" strokeWidth={2.5} />
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-black uppercase tracking-[0.15em] text-red-600">
                  Allergy
                </span>
                <span className="text-[12px] font-bold text-red-900 leading-snug">{batch.notes}</span>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2 px-3 py-2 rounded-xl mt-2"
                 style={{ background: "#FFFBEB", border: "1px solid #FDE68A" }}>
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 text-amber-500 mt-px" strokeWidth={2.5} />
              <span className="text-[11px] font-semibold text-amber-900 leading-snug">{batch.notes}</span>
            </div>
          ))}
        </div>

        {/* Bottom action strip */}
        <div className="px-3 pb-3 pt-1 flex-shrink-0">
          {batch.allPending ? (
            <button
              onClick={(e) => { e.stopPropagation(); onAccept(); }}
              className="w-full h-11 rounded-xl flex items-center justify-center gap-2 text-white active:opacity-80 transition-opacity"
              style={{ background: "linear-gradient(135deg, #1e293b, #334155)" }}
            >
              <ChefHat className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span className="text-[11px] font-black uppercase tracking-[0.12em]">
                Tap to Start Cooking
              </span>
            </button>
          ) : (
            <button
              onClick={(e) => { e.stopPropagation(); onBump(); }}
              className="w-full h-11 rounded-xl flex items-center justify-center gap-2 text-white active:opacity-75 transition-opacity"
              style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
            >
              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span className="text-[11px] font-black uppercase tracking-[0.12em]">
                Mark Ready & Bump
              </span>
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
