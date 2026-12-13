"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Flame, Snowflake, Cake, Moon, Sun } from "lucide-react";
import type { BatchedCard, Station } from "./kds.types";
import OrderCard, { ageMin } from "./OrderCard";

// ── Station config ─────────────────────────────────────────────────────────────

interface StationCfg {
  label:        string;
  icon:         React.ElementType;
  accent:       string;
  lightBg:      string;
  headerBorder: string;
}

const STATION_CFG: Record<Station, StationCfg> = {
  HOT: {
    label:        "Hot Kitchen",
    icon:         Flame,
    accent:       "#DC2626",
    lightBg:      "#FEF2F2",
    headerBorder: "#FECACA",
  },
  COLD: {
    label:        "Cold Kitchen",
    icon:         Snowflake,
    accent:       "#0284C7",
    lightBg:      "#F0F9FF",
    headerBorder: "#BAE6FD",
  },
  PASTRY: {
    label:        "Pastry & Desserts",
    icon:         Cake,
    accent:       "#7C3AED",
    lightBg:      "#F5F3FF",
    headerBorder: "#DDD6FE",
  },
};

// ── Load badge ─────────────────────────────────────────────────────────────────

function getLoad(count: number) {
  if (count === 0) return { label: "Clear",     dot: "bg-slate-300",   cls: "bg-slate-50   text-slate-500"   };
  if (count <= 2)  return { label: "Low",       dot: "bg-emerald-500", cls: "bg-emerald-50 text-emerald-700" };
  if (count <= 4)  return { label: "Balanced",  dot: "bg-blue-500",    cls: "bg-blue-50    text-blue-700"    };
  if (count <= 6)  return { label: "High Load", dot: "bg-amber-500",   cls: "bg-amber-50   text-amber-700"   };
  return                   { label: "Critical", dot: "bg-red-500",     cls: "bg-red-50     text-red-700"     };
}

// ── Queue-time badge ───────────────────────────────────────────────────────────

function avgWait(batches: BatchedCard[], now: number) {
  if (batches.length === 0) return null;
  const sum = batches.reduce((a, b) => a + ageMin(b.placedAt, now), 0);
  return Math.round(sum / batches.length);
}

// ── StationColumn ──────────────────────────────────────────────────────────────

export default function StationColumn({
  station,
  batches,
  now,
  isOnBreak,
  onBump,
  onAccept,
}: {
  station:   Station;
  batches:   BatchedCard[];
  now:       number;
  isOnBreak: boolean;
  onBump:    (batchKey: string) => void;
  onAccept:  (batchKey: string) => void;
}) {
  const cfg    = STATION_CFG[station];
  const Icon   = cfg.icon;
  const active = batches
  .filter(b => !b.done)
  .sort((a, b) => {
  
    if (a.isExpress !== b.isExpress) return a.isExpress ? -1 : 1;
   
    return a.placedAt.getTime() - b.placedAt.getTime();
  });
  const load   = getLoad(active.length);
  const avg    = avgWait(active, now);

  return (
    <div className="flex flex-col h-full min-h-0 relative">

      {/* Column header */}
      <div
        className="flex-shrink-0 rounded-2xl p-4 mb-3"
        style={{ background: cfg.lightBg, border: `1.5px solid ${cfg.headerBorder}` }}
      >
        {/* Station name */}
        <div className="flex items-center gap-2.5 mb-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: cfg.accent + "18", border: `1px solid ${cfg.accent}30` }}
          >
            <Icon className="w-[18px] h-[18px]" style={{ color: cfg.accent }} strokeWidth={2} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-black text-slate-900 leading-none">{cfg.label}</p>
          </div>
        </div>

        {/* Load + queue time */}
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold ${load.cls}`}>
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${load.dot}`} />
            {load.label}
          </div>
          <span className="text-[11px] text-slate-400 font-medium">
            {active.length} order{active.length !== 1 ? "s" : ""}
          </span>
          {avg !== null && (
            <span className="ml-auto text-[11px] font-bold text-slate-500 bg-white/80 px-2 py-0.5 rounded-lg border border-slate-100">
              ~{avg} min avg
            </span>
          )}
        </div>
      </div>

      {/* Scrollable card area */}
      <div
        className="flex-1 overflow-y-auto min-h-0 space-y-3 pr-0.5"
        style={{ scrollbarWidth: "thin", scrollbarColor: "#CBD5E1 transparent" }}
      >
        <AnimatePresence mode="popLayout">
          {active.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-14 gap-3 text-center"
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: cfg.lightBg, border: `1.5px solid ${cfg.headerBorder}` }}
              >
                <Icon className="w-7 h-7" style={{ color: cfg.accent + "50" }} strokeWidth={1.5} />
              </div>
              <p className="text-[13px] font-semibold text-slate-400">All clear</p>
            </motion.div>
          ) : (
            active.map(batch => (
              <OrderCard
                key={batch.batchKey}
                batch={batch}
                now={now}
                onBump={() => onBump(batch.batchKey)}
                onAccept={() => onAccept(batch.batchKey)}
              />
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Break overlay */}
      <AnimatePresence>
        {isOnBreak && (
          <motion.div
            key="break-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{   opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="absolute inset-0 z-20 rounded-2xl flex flex-col items-center justify-center gap-3"
            style={{
              background:           "rgba(248,250,252,0.92)",
              backdropFilter:       "blur(8px)",
              WebkitBackdropFilter: "blur(8px)",
              border:               "2px solid #E2E8F0",
            }}
          >
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center">
              <Moon className="w-8 h-8 text-slate-400" strokeWidth={1.5} />
            </div>
            <div className="text-center">
              <p className="text-[14px] font-black text-slate-600 uppercase tracking-[0.2em]">On Break</p>
              <p className="text-[11px] text-slate-400 font-medium mt-1">{cfg.label}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
