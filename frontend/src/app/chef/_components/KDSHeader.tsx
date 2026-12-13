"use client";

import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, Volume2, VolumeX } from "lucide-react";
import type { ChefProfile } from "./kds.types";

interface KDSHeaderProps {
  chef:           ChefProfile;
  onMenuClick:    () => void;
  activeCount:    number;
    lateCount:      number;
  muted:          boolean;
  onToggleMute:   () => void;
  isConnected:    boolean;
  clock:          string;
}

export default function KDSHeader({
    chef, onMenuClick, activeCount, lateCount,
  muted, onToggleMute, isConnected, clock,
}: KDSHeaderProps) {
  const sectionLabel = chef.section === "ALL" ? "All Stations" : `${chef.section} Kitchen`;

  return (
    <header
      className="fixed top-0 left-0 right-0 z-30 h-16 bg-white/95 backdrop-blur-xl border-b border-slate-200/80 font-poppins relative"
      style={{
        boxShadow: "0 2px 20px -4px rgba(15,23,42,0.05), 0 1px 2px rgba(0,0,0,0.02)",
      }}
    >
      {/* Subtle signature orange gradient bottom accent */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#f97316] to-transparent opacity-80" />

      <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-4">

        {/* ── Left: Menu trigger + Brand Identity ────────────────────────── */}
        <div className="flex items-center gap-3 min-w-0">
          <motion.button
            onClick={onMenuClick}
            whileTap={{ scale: 0.90 }}
            aria-label="Open kitchen menu"
            className="w-10 h-10 rounded-xl flex items-center justify-center bg-slate-50 hover:bg-slate-100 border border-slate-200/70 text-slate-700 hover:text-slate-900 transition-colors shadow-sm flex-shrink-0"
          >
            <div className="flex flex-col items-start gap-[4.5px]">
              <span className="w-[18px] h-[2px] rounded-full bg-slate-800 block" />
              <span className="w-[12px] h-[2px] rounded-full bg-slate-800 block" />
              <span className="w-[18px] h-[2px] rounded-full bg-slate-800 block" />
            </div>
          </motion.button>

          <div className="flex items-center gap-2.5">
            <Image
              src="/aura-logo.png"
              alt="Aura"
              width={140}
              height={52}
              className="h-[38px] sm:h-[42px] w-auto object-contain select-none transition-transform hover:scale-105"
              priority
            />

            <div className="w-px h-6 bg-slate-200 mx-0.5 hidden xs:block" />

            <div className="hidden sm:flex flex-col justify-center">
              <div className="flex items-center gap-1.5">
                <span
                  className="select-none leading-none font-bold italic tracking-wide text-slate-900"
                  style={{
                    fontFamily: "var(--font-cormorant), 'Cormorant Garamond', Georgia, serif",
                    fontSize:   "19px",
                  }}
                >
                  Aura
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-orange-500/20 text-[#ea580c] text-[9px] font-black uppercase tracking-wider">
                  Kitchen KDS
                </span>
              </div>
              <span className="text-[9.5px] font-semibold text-slate-400 tracking-[0.12em] uppercase mt-0.5">
                {sectionLabel}
              </span>
            </div>
          </div>
        </div>

        {/* ── Center: Unified Live Status & Clock Capsule ───────────────── */}
        <div className="flex items-center justify-center">
          <div className="flex items-center gap-2 sm:gap-3 px-3.5 py-1.5 rounded-full bg-slate-50 border border-slate-200/80 shadow-sm">
            {/* Live beacon indicator */}
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2 flex-shrink-0">
                {isConnected && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    isConnected ? "bg-emerald-500" : "bg-red-500"
                  }`}
                />
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 hidden md:inline">
                {isConnected ? "Live" : "Offline"}
              </span>
            </div>

            <div className="w-px h-3.5 bg-slate-200" />

            {/* Clock */}
            <p className="text-[13px] sm:text-[14px] font-extrabold text-slate-800 tabular-nums tracking-tight select-none">
              {clock}
            </p>

            {/* Active count badge inside capsule */}
            {activeCount > 0 && (
              <>
                <div className="w-px h-3.5 bg-slate-200" />
                <div className="flex items-center gap-1.5 text-[#ea580c]">
                  <Activity className="w-3.5 h-3.5 animate-pulse" strokeWidth={2.5} />
                  <span className="text-[12px] font-black tabular-nums">
                    {activeCount} <span className="hidden lg:inline text-[10px] font-bold text-slate-400 uppercase tracking-wide">Orders</span>
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
        
            {/* Late orders badge */}
            {lateCount > 0 && (
              <>
                <div className="w-px h-3.5 bg-slate-200" />
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-[11px] font-black tabular-nums">
                    {lateCount} <span className="text-[10px] font-bold uppercase tracking-wide">Late</span>
                  </span>
                </div>
              </>
            )}

        {/* ── Right: Audio Control + Chef Capsule ───────────────────────── */}
        <div className="flex items-center gap-2.5 flex-shrink-0">
          {/* Mute audio button */}
          <motion.button
            onClick={onToggleMute}
            whileTap={{ scale: 0.90 }}
            title={muted ? "Unmute sound alert" : "Mute sound alert"}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors border ${
              muted
                ? "bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100"
                : "bg-orange-50 border-orange-200/70 text-[#ea580c] hover:bg-orange-100 shadow-sm"
            }`}
          >
            {muted ? (
              <VolumeX className="w-4 h-4" strokeWidth={2} />
            ) : (
              <Volume2 className="w-4 h-4" strokeWidth={2.2} />
            )}
          </motion.button>

          {/* Chef Profile capsule */}
          <motion.button
            onClick={onMenuClick}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2.5 p-1 pr-3 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors shadow-sm"
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 select-none shadow-sm ring-2 ring-[#f97316]/25"
              style={{
                background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
              }}
            >
              <span className="text-white text-[11px] font-black">{chef.initials}</span>
            </div>
            <div className="hidden md:flex flex-col items-start leading-none text-left">
              <span className="text-[12px] font-extrabold text-slate-800 truncate max-w-[110px]">
                {chef.name.replace("Chef ", "")}
              </span>
              <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                {chef.section}
              </span>
            </div>
          </motion.button>
        </div>

      </div>
    </header>
  );
}
