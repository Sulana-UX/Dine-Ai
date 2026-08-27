"use client";

import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, Volume2, VolumeX } from "lucide-react";
import type { ChefProfile } from "./kds.types";

interface KDSHeaderProps {
  chef:           ChefProfile;
  onMenuClick:    () => void;
  activeCount:    number;
  muted:          boolean;
  onToggleMute:   () => void;
  isConnected:    boolean;
  clock:          string;
}

export default function KDSHeader({
  chef, onMenuClick, activeCount,
  muted, onToggleMute, isConnected, clock,
}: KDSHeaderProps) {
  const sectionLabel = chef.section === "ALL" ? "Head Chef" : `${chef.section} Station`;

  return (
    <header
      className="fixed top-0 left-0 right-0 z-30 h-14 bg-white/90 backdrop-blur-xl border-b border-slate-200/60 font-poppins relative"
      style={{
        boxShadow: "0 2px 20px -4px rgba(15,23,42,0.06), 0 1px 2px rgba(0,0,0,0.03)",
      }}
    >
      {/* Subtle warm orange ambient bottom line */}
      <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f97316]/30 to-transparent" />

      <div className="h-full px-4 flex items-center justify-between gap-3">

        {/* ── Left: Hamburger + logo ─────────────────────────────────────── */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <motion.button
            onClick={onMenuClick}
            whileTap={{ scale: 0.88 }}
            aria-label="Open menu"
            className="w-10 h-10 rounded-2xl flex items-center justify-center bg-slate-100/80 hover:bg-slate-200/80 active:bg-slate-200 transition-colors border border-slate-200/50"
          >
            <div className="flex flex-col items-start gap-[5px]">
              <span className="w-[18px] h-[2px] rounded-full bg-slate-800 block" />
              <span className="w-[12px] h-[2px] rounded-full bg-slate-800 block" />
              <span className="w-[18px] h-[2px] rounded-full bg-slate-800 block" />
            </div>
          </motion.button>

          <Image
            src="/aura-logo.png"
            alt="Aura"
            width={140}
            height={52}
            className="h-[42px] sm:h-[46px] w-auto object-contain select-none transition-transform hover:scale-105"
            priority
          />

          <div className="w-px h-6 bg-slate-200/80 mx-1 hidden xs:block" />

          <div className="hidden sm:flex flex-col justify-center">
            <div className="flex items-center gap-1.5">
              <span
                className="select-none leading-none font-bold italic tracking-wide text-slate-900"
                style={{
                  fontFamily: "var(--font-cormorant), 'Cormorant Garamond', Georgia, serif",
                  fontSize:   "18px",
                }}
              >
                Aura
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-orange-500/20 text-[#ea580c] text-[8.5px] font-black uppercase tracking-wider">
                Kitchen
              </span>
            </div>
            <span className="text-[9.5px] font-semibold text-slate-400 tracking-[0.12em] uppercase">
              KDS Display
            </span>
          </div>
        </div>

        {/* ── Center: Live clock ──────────────────────────────────────────── */}
        <div className="flex-1 flex justify-center">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100/90 border border-slate-200/60 shadow-sm">
            <span className="relative flex h-2 w-2 flex-shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <p className="text-[14px] sm:text-[15px] font-extrabold text-slate-800 tabular-nums tracking-tight select-none">
              {clock}
            </p>
          </div>
        </div>

        {/* ── Right: Badges + avatar ─────────────────────────────────────── */}
        <div className="flex items-center gap-2 flex-shrink-0">

          {/* Active orders */}
          <AnimatePresence>
            {activeCount > 0 && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{   scale: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 28 }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200/70 select-none shadow-sm"
              >
                <Activity className="w-3.5 h-3.5 text-orange-600 animate-pulse" strokeWidth={2.5} />
                <span className="text-[11px] font-black tabular-nums">{activeCount}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mute */}
          <motion.button
            onClick={onToggleMute}
            whileTap={{ scale: 0.90 }}
            title={muted ? "Unmute notifications" : "Mute notifications"}
            className="w-9 h-9 rounded-2xl flex items-center justify-center bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200/50 transition-colors"
          >
            {muted
              ? <VolumeX className="w-4 h-4 text-slate-400" strokeWidth={2} />
              : <Volume2  className="w-4 h-4 text-slate-600" strokeWidth={2} />
            }
          </motion.button>

          {/* Connection pulse */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-slate-100/80 border border-slate-200/50">
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${isConnected ? "bg-emerald-500" : "bg-red-500"}`}
            />
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 hidden md:inline">
              {isConnected ? "Live" : "Offline"}
            </span>
          </div>

          {/* Chef avatar + name */}
          <div className="flex items-center gap-2 pl-1">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 select-none ring-2 ring-[#f97316]/30 shadow-sm"
              style={{
                background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
              }}
            >
              <span className="text-white text-[11px] font-black">{chef.initials}</span>
            </div>
            <div className="hidden sm:block leading-none">
              <p className="text-[12px] font-extrabold text-slate-800 truncate max-w-[100px]">
                {chef.name.replace("Chef ", "")}
              </p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{sectionLabel}</p>
            </div>
          </div>

        </div>
      </div>
    </header>
  );
}
