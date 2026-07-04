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
  const sectionLabel = chef.section === "ALL" ? "Head Chef" : `${chef.section} Chef`;

  return (
    <header
      className="fixed top-0 left-0 right-0 z-30 h-14"
      style={{
        background:           "rgba(255,255,255,0.96)",
        backdropFilter:       "saturate(180%) blur(20px)",
        WebkitBackdropFilter: "saturate(180%) blur(20px)",
        boxShadow:            "0 0.5px 0 rgba(0,0,0,0.10), 0 1px 6px rgba(0,0,0,0.04)",
        fontFamily:           "-apple-system, 'SF Pro Display', 'Inter', system-ui, sans-serif",
      }}
    >
      <div className="h-full px-4 flex items-center justify-between gap-3">

        {/* ── Left: Hamburger + logo ─────────────────────────────────────── */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <motion.button
            onClick={onMenuClick}
            whileTap={{ scale: 0.88 }}
            aria-label="Open menu"
            className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-slate-100 active:bg-slate-200 transition-colors"
          >
            <div className="flex flex-col items-start gap-[5px]">
              <span className="w-[18px] h-[1.5px] rounded-full bg-slate-800 block" />
              <span className="w-[12px] h-[1.5px] rounded-full bg-slate-800 block" />
              <span className="w-[18px] h-[1.5px] rounded-full bg-slate-800 block" />
            </div>
          </motion.button>

          <Image
            src="/aura-logo.png"
            alt="Aura"
            width={140}
            height={52}
            className="h-[52px] w-auto object-contain select-none"
            priority
          />

          <div className="w-px h-6 bg-slate-200 mx-1" />

          <p
            className="select-none leading-[1.15] hidden sm:block"
            style={{
              fontFamily:    "var(--font-cormorant), 'Cormorant Garamond', Georgia, serif",
              fontSize:      "18px",
              fontWeight:    600,
              fontStyle:     "italic",
              letterSpacing: "0.06em",
              color:         "#1e293b",
            }}
          >
            Aura<br />Luxury Dining
          </p>
        </div>

        {/* ── Center: Live clock ──────────────────────────────────────────── */}
        <div className="flex-1 flex justify-center">
          <p className="text-[17px] font-black text-slate-800 tabular-nums tracking-tight select-none">
            {clock}
          </p>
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
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 select-none"
              >
                <Activity className="w-3.5 h-3.5 text-slate-500" strokeWidth={2} />
                <span className="text-[11px] font-bold text-slate-700 tabular-nums">{activeCount}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mute */}
          <motion.button
            onClick={onToggleMute}
            whileTap={{ scale: 0.90 }}
            title={muted ? "Unmute notifications" : "Mute notifications"}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-slate-100 transition-colors"
          >
            {muted
              ? <VolumeX className="w-4 h-4 text-slate-400" strokeWidth={2} />
              : <Volume2  className="w-4 h-4 text-slate-500" strokeWidth={2} />
            }
          </motion.button>

          {/* Connection pulse */}
          <motion.div
            className={`w-2 h-2 rounded-full flex-shrink-0 ${isConnected ? "bg-emerald-500" : "bg-red-500"}`}
            animate={isConnected ? { opacity: [1, 0.3, 1] } : { opacity: 1 }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          />

          {/* Chef avatar + name */}
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 select-none"
              style={{
                background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
                boxShadow:  "0 2px 8px rgba(249,115,22,0.30)",
              }}
            >
              <span className="text-white text-[11px] font-black">{chef.initials}</span>
            </div>
            <div className="hidden sm:block leading-none">
              <p className="text-[12px] font-black text-slate-800">
                {chef.name.replace("Chef ", "")}
              </p>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">{sectionLabel}</p>
            </div>
          </div>

        </div>
      </div>
    </header>
  );
}
