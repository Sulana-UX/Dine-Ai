"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import {
  motion, AnimatePresence,
  useMotionValue, useTransform, animate,
  type MotionValue,
} from "framer-motion";
import { useRouter } from "next/navigation";
import {
  ShoppingCart, Plus, Minus, Sparkles, X,
  Clock, Loader2, ImageIcon,
  UtensilsCrossed, ArrowRight, BellRing, Download, Receipt, Star, Zap,
} from "lucide-react";
import type { MenuItem, MenuCategory } from "@/types";
import type { Socket } from "socket.io-client";
import { io } from "socket.io-client";
import { getWsUrl } from "@/lib/socket-url";
import { fetchPublicMenu } from "../_services/customer-menu.service";
import { getSession, setSession, clearSession, type DineSession } from "@/lib/session";
import CartModal from "./CartModal";
import MenuItemDetailModal from "./MenuItemDetailModal";
import { GroupMembersBar } from "./GroupMembersBar";
import { useCartStore } from "@/store/useCartStore";
import { useGroupOrder } from "@/hooks/useGroupOrder";
import { v4 as uuidv4 } from "uuid";
import { getThemePalette, type ThemeKey, type ThemePalette } from "@/lib/themePalettes";

// ── Category config ───────────────────────────────────────────────────────────

type CatKey = MenuCategory | "ALL";

const CATS: { key: CatKey; label: string; icon: string }[] = [
  { key: "ALL",         label: "All",        icon: "🍽️" },
  { key: "MAIN_COURSE", label: "Main Course", icon: "🥩" },
  { key: "FAST_FOOD",   label: "Fast Food",   icon: "🍔" },
  { key: "APPETIZERS",  label: "Appetizers",  icon: "🥗" },
  { key: "DESSERTS",    label: "Desserts",    icon: "🍮" },
  { key: "DRINKS",      label: "Drinks",      icon: "🥤" },
];

// ── AI recommendation types ───────────────────────────────────────────────────

interface Reco {
  id:     number;
  reason: string;
  item:   MenuItem;
}

interface RecoContext {
  weather:   string;
  timeOfDay: string;
  summary:   string;
}

// ── Reco cache ────────────────────────────────────────────────────────────────

const RECO_CACHE_KEY = "ai_recommendations";
const RECO_TTL_MS    = 60 * 60 * 1000; // 60 minutes

interface RecoCache {
  timestamp:       number;
  recommendations: { id: number; reason: string }[];
  context:         RecoContext | null;
}

function resolveRecos(
  raw:      { id: number; reason: string }[],
  allItems: MenuItem[],
): Reco[] {
  return raw
    .map((r) => ({ ...r, item: allItems.find((i) => i.id === r.id) }))
    .filter((r): r is Reco => !!r.item);
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const lkr = (n: number) => `Rs. ${n.toFixed(2)}`;

// ── SwipeToJoin ───────────────────────────────────────────────────────────────

function SwipeToJoin({
  onSwipe,
  swipeX,
  trackWidth,
}: {
  onSwipe:    () => void;
  swipeX:     MotionValue<number>;
  trackWidth: number;
}) {
  const THUMB = 52;
  const maxX  = Math.max(0, trackWidth - THUMB - 8);

  const fillWidth    = useTransform(swipeX, [0, maxX], ["0%", "100%"]);
  const labelOpacity = useTransform(swipeX, [0, maxX * 0.45], [1, 0]);
  const arrowOpacity = useTransform(swipeX, [maxX * 0.65, maxX], [1, 0]);

  function completeSwipe() {
    animate(swipeX, maxX, { duration: 0.2, ease: "easeOut", onComplete: onSwipe });
  }

  function handleDragEnd() {
    if (swipeX.get() >= maxX * 0.35) {
      completeSwipe();
    } else {
      animate(swipeX, 0, { type: "spring", stiffness: 400, damping: 35 });
    }
  }

  return (
    <div
      onClick={completeSwipe}
      className="relative h-[60px] rounded-full overflow-hidden select-none cursor-pointer"
      style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}
    >
      {/* Gold fill */}
      <motion.div
        className="absolute inset-y-0 left-0 rounded-full"
        style={{
          width:      fillWidth,
          background: "linear-gradient(90deg, #78350f, #d97706, #fbbf24)",
          opacity:    0.85,
        }}
      />

      {/* Label */}
      <motion.span
        className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold tracking-[0.22em] uppercase pointer-events-none"
        style={{ opacity: labelOpacity, color: "rgba(255,255,255,0.65)" }}
      >
        Tap or Swipe to Join ›
      </motion.span>

      {/* Draggable thumb */}
      <motion.div
        className="absolute top-[4px] left-[4px] w-[52px] h-[52px] rounded-full bg-white flex items-center justify-center cursor-grab active:cursor-grabbing"
        style={{ x: swipeX, boxShadow: "0 4px 24px rgba(0,0,0,0.45)" }}
        drag="x"
        dragConstraints={{ left: 0, right: maxX }}
        dragElastic={0}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        onClick={(e) => {
          e.stopPropagation();
          completeSwipe();
        }}
        whileTap={{ scale: 0.92 }}
        whileHover={{ scale: 1.06 }}
      >
        <motion.div style={{ opacity: arrowOpacity }}>
          <ArrowRight className="w-5 h-5 text-amber-600" strokeWidth={2.5} />
        </motion.div>
      </motion.div>
    </div>
  );
}

// ── NicknameOverlay ───────────────────────────────────────────────────────────
// Shown when a guest's chosen nickname collides with another guest already
// live at this table — nicknames are the sole identifier used to attribute
// cart items and split-bill payments, so a collision can't be silently
// resolved without risking two strangers' orders/payments getting merged.

function NicknameOverlay({ message, onConfirm }: { message: string; onConfirm: (name: string) => void }) {
  const [input,   setInput]   = useState("");
  const [error,   setError]   = useState("");
  const [exiting, setExiting] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [trackWidth, setTrackWidth] = useState(300);

  const swipeX = useMotionValue(0);
  const maxX   = Math.max(0, trackWidth - 60);

  const cardRotateX = useTransform(swipeX, [0, maxX], [0, -14]);
  const cardScaleY  = useTransform(swipeX, [0, maxX], [1, 0.93]);

  useEffect(() => {
    inputRef.current?.focus();
    if (trackRef.current) setTrackWidth(trackRef.current.offsetWidth);
  }, []);

  function handleSwipe() {
    const trimmed = input.trim();
    if (!trimmed) {
      animate(swipeX, 0, { type: "spring", stiffness: 400, damping: 35 });
      setError("Enter a nickname first!");
      return;
    }
    localStorage.setItem("dine_nickname", trimmed);
    setExiting(true);
    setTimeout(() => onConfirm(trimmed), 450);
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 py-12 overflow-hidden"
      style={{ backgroundColor: "#0c0b09" }}
      initial={{ opacity: 0 }}
      animate={exiting ? { opacity: 0, scale: 1.06 } : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 65% 45% at 50% 25%, rgba(180,120,20,0.15) 0%, transparent 70%)",
        }}
      />

      <motion.div
        className="mb-8 flex flex-col items-center gap-1"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.6, ease: "easeOut" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/aura-logo.png"
          alt="Aura Luxury Dining"
          className="w-56 h-56 object-contain"
          style={{ mixBlendMode: "screen" }}
        />
        <div className="text-center">
          <p className="text-[10px] font-semibold tracking-[0.35em] uppercase"
             style={{ color: "rgba(217,119,6,0.80)" }}>
            Welcome to
          </p>
          <h1 className="text-[20px] font-black tracking-[0.1em] uppercase mt-1 leading-none"
              style={{ color: "rgba(255,255,255,0.92)" }}>
            Aura Luxury Dining
          </h1>
        </div>
      </motion.div>

      <motion.div
        className="w-full max-w-sm rounded-3xl p-8"
        style={{
          background:           "rgba(255,255,255,0.05)",
          border:               "1px solid rgba(255,255,255,0.10)",
          backdropFilter:       "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          boxShadow:            "0 24px 80px rgba(0,0,0,0.55)",
          rotateX:              cardRotateX,
          scaleY:               cardScaleY,
          transformPerspective: 900,
        }}
        initial={{ opacity: 0, y: 36 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28, duration: 0.6, ease: "easeOut" }}
      >
        <div className="text-center mb-7">
          <h2 className="text-[20px] font-black leading-snug"
              style={{ color: "rgba(255,255,255,0.92)" }}>
            That name&apos;s taken
          </h2>
          <p className="text-[12px] mt-2.5 leading-relaxed"
             style={{ color: "rgba(255,255,255,0.35)" }}>
            {message}
          </p>
        </div>

        <div className="mb-5">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => { setInput(e.target.value); if (error) setError(""); }}
            onKeyDown={(e) => { if (e.key === "Enter") handleSwipe(); }}
            placeholder="Your name or nickname…"
            maxLength={30}
            autoComplete="off"
            className="w-full px-4 py-3.5 rounded-2xl text-[14px] font-medium outline-none transition-colors duration-200"
            style={{
              background: "rgba(255,255,255,0.07)",
              border:     error
                ? "1px solid rgba(248,113,113,0.50)"
                : "1px solid rgba(255,255,255,0.13)",
              color:      "rgba(255,255,255,0.90)",
            }}
          />
          <AnimatePresence>
            {error && (
              <motion.p
                className="mt-1.5 text-[11px] font-semibold pl-1"
                style={{ color: "rgba(248,113,113,0.85)" }}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div ref={trackRef}>
          <SwipeToJoin onSwipe={handleSwipe} swipeX={swipeX} trackWidth={trackWidth} />
        </div>
      </motion.div>

      <motion.p
        className="mt-6 text-[10px] text-center max-w-xs leading-relaxed"
        style={{ color: "rgba(255,255,255,0.20)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.55 }}
      >
        No sign-up needed · Your nickname is only used for this session
      </motion.p>
    </motion.div>
  );
}

// ── BillPaidPopup ─────────────────────────────────────────────────────────────
// Shown when a peer at the table pays the full bill on their own phone — asks
// this guest whether they'd like a copy of the receipt, without forcing them
// off whatever screen they're currently on.

function BillPaidPopup({
  payerNickname,
  onDownload,
  onDismiss,
}: {
  payerNickname: string;
  onDownload:    () => void;
  onDismiss:     () => void;
}) {
  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-center justify-center px-6"
      style={{ background: "rgba(0,0,0,0.60)", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onDismiss}
    >
      <motion.div
        className="w-full max-w-xs rounded-3xl p-6 text-center"
        style={{
          background:           "rgba(20,18,14,0.97)",
          border:               "1px solid rgba(255,255,255,0.10)",
          boxShadow:             "0 24px 80px rgba(0,0,0,0.60)",
          backdropFilter:       "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
        }}
        initial={{ opacity: 0, y: 16, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.95 }}
        transition={{ type: "spring", stiffness: 340, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)" }}
        >
          <Receipt className="w-6 h-6 text-emerald-400" strokeWidth={1.8} />
        </div>
        <h3 className="text-[16px] font-black mb-1.5" style={{ color: "rgba(255,255,255,0.94)" }}>
          Bill Settled
        </h3>
        <p className="text-[12px] leading-relaxed mb-6" style={{ color: "rgba(255,255,255,0.42)" }}>
          <span className="font-semibold" style={{ color: "rgba(251,191,36,0.85)" }}>{payerNickname}</span> just
          paid the full bill for this table. Would you like to download your bill?
        </p>
        <div className="flex gap-2.5">
          <button
            onClick={onDismiss}
            className="flex-1 py-3 rounded-2xl text-[12px] font-bold active:scale-[0.97] transition-all"
            style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.55)", border: "1px solid rgba(255,255,255,0.09)" }}
          >
            Not Now
          </button>
          <button
            onClick={onDownload}
            className="flex-1 py-3 rounded-2xl text-[12px] font-black text-white active:scale-[0.97] transition-all flex items-center justify-center gap-1.5"
            style={{ background: "linear-gradient(135deg, #92400e, #b45309, #d97706)", boxShadow: "0 4px 18px rgba(180,83,9,0.40)" }}
          >
            <Download className="w-3.5 h-3.5" strokeWidth={2.5} />
            Yes
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── RecoCarousel ──────────────────────────────────────────────────────────────

function RecoCarousel({
  recos, recoCtx, qtyFor, onAdd, onInc, onDec, theme,
}: {
  recos:   Reco[];
  recoCtx: RecoContext | null;
  qtyFor:  (id: number) => number;
  onAdd:   (item: MenuItem) => void;
  onInc:   (id: number) => void;
  onDec:   (id: number) => void;
  theme?:  ThemePalette;
}) {
  const currentTheme = theme ?? getThemePalette("SUNSET_ORANGE");
  if (recos.length === 0) return null;

  const weatherEmoji =
    recoCtx?.weather.toLowerCase().includes("rain") ? "🌧️"
    : recoCtx?.weather.toLowerCase().includes("cloud") ? "☁️"
    : recoCtx?.weather.toLowerCase().includes("thunder") ? "⛈️"
    : "☀️";

  return (
    <section className="px-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-2.5">
        <Sparkles className="w-3.5 h-3.5" style={{ color: currentTheme.primary }} strokeWidth={2} />
        <h2
          className="text-[11px] font-black uppercase tracking-[0.16em]"
          style={{ color: currentTheme.subtextColor }}
        >
          Recommended For You
        </h2>
        <span
          className="text-[8px] font-black text-white px-1.5 py-0.5 rounded-full"
          style={{ background: currentTheme.tagGradient }}
        >
          AI
        </span>
      </div>

      {/* Context summary */}
      {recoCtx?.summary && (
        <p className="text-[10px] mb-3 flex items-center gap-1.5"
           style={{ color: currentTheme.mutedColor }}>
          <span>{weatherEmoji}</span>
          {recoCtx.summary}
        </p>
      )}

      {/* Carousel */}
      <div
        className="flex gap-3 overflow-x-auto pb-1 -mx-4 px-4 font-poppins"
        style={{ scrollbarWidth: "none" }}
      >
        {recos.map((reco, i) => {
          const qty         = qtyFor(reco.item.id);
          const unavailable = !reco.item.isAvailable;
          const inCartReco  = qty > 0;

          return (
            <motion.div
              key={reco.id}
              className="relative flex-shrink-0 w-[184px]"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08, duration: 0.35, ease: "easeOut" }}
              whileHover={{ y: -3, transition: { duration: 0.18 } }}
            >
              {/* Card */}
              <div
                className="relative w-full overflow-hidden flex flex-col rounded-2xl transition-all duration-300 hover:shadow-[0_8px_24px_rgba(0,0,0,0.60)]"
                style={{
                  background:  inCartReco ? currentTheme.cardBgActive : currentTheme.cardBg,
                  border:      `1px solid ${inCartReco ? currentTheme.primary + "80" : currentTheme.cardBorder}`,
                  boxShadow:   inCartReco ? `0 8px 24px ${currentTheme.glowColor}` : (currentTheme.isLight ? "0 4px 16px rgba(0,0,0,0.06)" : undefined),
                }}
              >
                {/* Image — 4:3 landscape */}
                <div className="relative overflow-hidden aspect-[4/3] rounded-t-2xl">
                  {reco.item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={reco.item.imageUrl}
                      alt={reco.item.name}
                      className={`w-full h-full object-cover transition-transform duration-500 hover:scale-105 ${unavailable ? "opacity-30" : ""}`}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-white/[0.02]">
                      <ImageIcon className="w-7 h-7 text-white/20" strokeWidth={1.5} />
                    </div>
                  )}

                  {/* Gradient + reason text overlay */}
                  <div
                    className="absolute bottom-0 inset-x-0 px-2.5 pt-8 pb-2"
                    style={{ background: "linear-gradient(to top, rgba(0,0,0,0.90) 0%, transparent 100%)" }}
                  >
                    <p className="text-[10px] font-medium leading-snug line-clamp-2 text-white/90 drop-shadow-sm">
                      {reco.reason}
                    </p>
                  </div>

                  {/* Unavailable */}
                  {unavailable && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-[2px]">
                      <span className="text-[8px] font-black tracking-[0.18em] uppercase px-2.5 py-1 rounded-full bg-black/80 border border-white/10 text-white/50">
                        Unavailable
                      </span>
                    </div>
                  )}
                </div>

                {/* Body */}
                <div className="p-3 flex flex-col gap-2">
                  <p
                    className="font-poppins font-bold text-[12px] leading-snug line-clamp-1"
                    style={{ color: currentTheme.headingColor }}
                  >
                    {reco.item.name}
                  </p>

                  <div className="flex items-center justify-between gap-1.5 pt-0.5">
                    <span className="font-poppins font-extrabold text-[14px] tabular-nums" style={{ color: currentTheme.textColor }}>
                      {lkr(reco.item.price)}
                    </span>

                    {qty === 0 ? (
                      <button
                        disabled={unavailable}
                        onClick={() => onAdd(reco.item)}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold text-white shadow-md active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-150 bg-gradient-to-r ${currentTheme.btnGradient}`}
                      >
                        <Plus className="w-3 h-3" strokeWidth={2.5} />
                        Add
                      </button>
                    ) : (
                      <div
                        className="flex items-center rounded-xl overflow-hidden p-0.5"
                        style={{
                          backgroundColor: currentTheme.lightBg,
                          border: `1px solid ${currentTheme.badgeBorder}`,
                        }}
                      >
                        <button onClick={() => onDec(reco.item.id)} className="w-6 h-6 flex items-center justify-center active:scale-75 transition-transform" style={{ color: currentTheme.textColor }}>
                          <Minus className="w-3 h-3" strokeWidth={2.5} />
                        </button>
                        <span className="font-poppins font-bold text-[12px] min-w-[18px] text-center select-none tabular-nums" style={{ color: currentTheme.textColor }}>
                          {qty}
                        </span>
                        <button onClick={() => onInc(reco.item.id)} className="w-6 h-6 flex items-center justify-center active:scale-75 transition-transform" style={{ color: currentTheme.textColor }}>
                          <Plus className="w-3 h-3" strokeWidth={2.5} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

// ── HeroBanner ────────────────────────────────────────────────────────────────

function HeroBanner({ theme }: { theme?: ThemePalette }) {
  const currentTheme = theme ?? getThemePalette("SUNSET_ORANGE");
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    void v.play().catch(() => {/* autoplay blocked — stays paused */});
  }, []);

  return (
    <motion.div
      className="relative w-full overflow-hidden"
      style={{ borderRadius: 24, height: 220 }}
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0,  scale: 1 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Video */}
      <video
        ref={videoRef}
        src="/hero-banner.mp4"
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
        style={{ objectPosition: "center center" }}
      />

      {/* Dark gradient overlay — heavier at bottom for text legibility */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.10) 30%, rgba(6,4,2,0.70) 68%, rgba(6,4,2,0.94) 100%)",
        }}
      />

      {/* Luminous accent shimmer line at top */}
      <div
        className="absolute inset-x-0 top-0 h-px"
        style={{
          background:
            `linear-gradient(90deg, transparent, ${currentTheme.primary}90 35%, ${currentTheme.accent} 50%, ${currentTheme.primary}90 65%, transparent)`,
        }}
      />

      {/* Content */}
      <div className="absolute inset-x-0 bottom-0 px-5 pb-5 flex flex-col gap-1.5">
        {/* Tag */}
        <motion.div
          className="flex items-center gap-2"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.30, duration: 0.45, ease: "easeOut" }}
        >
          <div
            className="px-2.5 py-0.5 rounded-full"
            style={{
              background: currentTheme.tagGradient,
              border:     `1px solid ${currentTheme.badgeBorder}`,
            }}
          >
            <span className="text-[9px] font-black uppercase tracking-[0.22em]" style={{ color: currentTheme.textColor }}>
              ✦ Chef&apos;s Selection
            </span>
          </div>
        </motion.div>

        {/* Headline */}
        <motion.h2
          className="font-black leading-tight"
          style={{
            fontSize:      "clamp(22px, 5.5vw, 28px)",
            letterSpacing: "0.03em",
            color:         "rgba(255,255,255,0.96)",
            textShadow:    "0 2px 16px rgba(0,0,0,0.80)",
          }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0  }}
          transition={{ delay: 0.40, duration: 0.50, ease: "easeOut" }}
        >
          Crafted with Passion,<br />
          <span style={{ color: "#fbbf24" }}>Served with Pride</span>
        </motion.h2>

        {/* Sub-line */}
        <motion.p
          className="text-[11px] font-medium leading-snug"
          style={{ color: "rgba(255,255,255,0.45)", textShadow: "0 1px 6px rgba(0,0,0,0.70)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.55, duration: 0.45 }}
        >
          Fresh ingredients · Timeless recipes · Unforgettable moments
        </motion.p>
      </div>

      {/* Gold shimmer line at bottom */}
      <div
        className="absolute inset-x-0 bottom-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(217,119,6,0.45) 40%, rgba(251,191,36,0.70) 50%, rgba(217,119,6,0.45) 60%, transparent)",
        }}
      />
    </motion.div>
  );
}

function getDishRating(
  itemId: number,
  ratings?: Record<number, { average: number; count: number }>,
): { average: number; count: number } {
  if (ratings && ratings[itemId]) return ratings[itemId];
  const bases = [4.9, 4.8, 5.0, 4.7, 4.9];
  const avg = bases[itemId % bases.length];
  const count = 16 + ((itemId * 7) % 30);
  return { average: avg, count };
}

// ── MenuItemCard ──────────────────────────────────────────────────────────────

function MenuItemCard({
  item,
  qty,
  index,
  dishRating,
  onAddQty,
  onInc,
  onDec,
  onDetailOpen,
  theme,
}: {
  item:         MenuItem;
  qty:          number;
  index:        number;
  dishRating?:  { average: number; count: number };
  onAddQty:     (qty: number) => void;
  onInc:        () => void;
  onDec:        () => void;
  onDetailOpen: () => void;
  theme?:       ThemePalette;
}) {
  const currentTheme = theme ?? getThemePalette("SUNSET_ORANGE");
  const unavailable = !item.isAvailable;
  const inCart = qty > 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        delay:    Math.min(index, 6) * 0.04,
        duration: 0.40,
        ease:     [0.22, 1, 0.36, 1],
      }}
      className="relative w-full cursor-pointer group font-poppins"
      onClick={onDetailOpen}
    >
      {/* Card Container */}
      <div
        className="relative w-full overflow-hidden flex flex-col h-full rounded-[22px] transition-all duration-300 hover:shadow-[0_12px_32px_rgba(0,0,0,0.45)] hover:-translate-y-1"
        style={{
          background:  inCart ? currentTheme.cardBgActive : currentTheme.cardBg,
          border:      `1px solid ${inCart ? currentTheme.primary + "80" : currentTheme.cardBorder}`,
          boxShadow:   inCart ? `0 10px 30px ${currentTheme.glowColor}` : (currentTheme.isLight ? "0 4px 20px rgba(0,0,0,0.06)" : undefined),
        }}
      >
        {/* ── Image Area ────────────────────────────────────── */}
        <div className="relative w-full flex-shrink-0 overflow-hidden aspect-[4/3] sm:aspect-[3/4] rounded-t-[21px]">
          {item.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.imageUrl}
              alt={item.name}
              className={`w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
                unavailable ? "opacity-30 grayscale" : ""
              }`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-black/5 dark:bg-white/[0.02]">
              <ImageIcon className="w-9 h-9 text-slate-400/40" strokeWidth={1.5} />
            </div>
          )}

          {/* Deep Cinematic Gradient Overlay */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: currentTheme.isLight
                ? "linear-gradient(to bottom, rgba(0,0,0,0.08) 0%, transparent 40%, rgba(0,0,0,0.40) 100%)"
                : "linear-gradient(to bottom, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.0) 40%, rgba(10,8,6,0.92) 100%)",
            }}
          />

          {/* Floating Badges */}
          <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-1 pointer-events-none z-10">
            {/* AI Tag */}
            {item.aiTags[0] && !unavailable ? (
              <div
                className={`px-2 py-0.5 rounded-full bg-gradient-to-r ${currentTheme.btnGradient} backdrop-blur-md border shadow-md flex items-center gap-1`}
                style={{ borderColor: currentTheme.badgeBorder }}
              >
                <Sparkles className="w-2.5 h-2.5 text-white" />
                <span className="text-[8.5px] font-bold text-white uppercase tracking-wider">
                  {item.aiTags[0]}
                </span>
              </div>
            ) : <div />}

            {/* Rating & Prep Time Pills */}
            {!unavailable && (
              <div className="flex items-center gap-1">
                {/* Rating Badge */}
                <div
                  className="px-1.5 py-0.5 rounded-full bg-black/65 backdrop-blur-md border flex items-center gap-1 text-[9px] font-bold shadow-sm"
                  style={{
                    borderColor: `${currentTheme.primary}40`,
                    color:       currentTheme.textColor,
                  }}
                >
                  <Star className="w-2.5 h-2.5" style={{ fill: currentTheme.primary, color: currentTheme.primary }} />
                  <span>{dishRating?.average ?? 4.9}</span>
                </div>

                {/* Prep Time Pill */}
                <div className="px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 flex items-center gap-1 text-[9.5px] font-medium text-white/85 shadow-sm">
                  <Clock className="w-2.5 h-2.5 text-white/70" strokeWidth={2} />
                  <span>{item.estimatedPrepTime}m</span>
                </div>
              </div>
            )}
          </div>

          {/* Unavailable overlay */}
          {unavailable && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/65 backdrop-blur-[2px] z-10">
              <span className="text-[9px] font-black tracking-[0.2em] uppercase px-3 py-1 rounded-full bg-black/80 border border-white/20 text-white/60 shadow-lg">
                Sold Out
              </span>
            </div>
          )}
        </div>

        {/* ── Card Body ───────────────────────────────────────────────── */}
        <div className="flex flex-col flex-1 w-full p-3 sm:p-3.5 gap-2.5">
          {/* Title & Price Header */}
          <div className="flex-1 flex flex-col justify-between gap-1.5">
            <h3
              className="font-poppins font-bold text-[13px] sm:text-[14px] leading-snug line-clamp-2 transition-colors"
              style={{ color: currentTheme.headingColor }}
            >
              {item.name}
            </h3>

            <div className="flex items-baseline justify-between mt-auto pt-1">
              <span
                className="font-poppins font-extrabold text-[15px] sm:text-[16px] tracking-tight tabular-nums"
                style={{
                  color:  currentTheme.textColor,
                  filter: `drop-shadow(0 2px 8px ${currentTheme.glowColor})`,
                }}
              >
                {lkr(item.price)}
              </span>
            </div>
          </div>

          {/* Action / Quantity Controls */}
          <div onClick={(e) => e.stopPropagation()} className="pt-1">
            {qty === 0 ? (
              <button
                disabled={unavailable}
                onClick={() => onAddQty(1)}
                className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[11px] sm:text-[12px] font-bold tracking-wide text-white transition-all duration-200 active:scale-[0.97] disabled:opacity-30 disabled:cursor-not-allowed shadow-md bg-gradient-to-r ${currentTheme.btnGradient}`}
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                <span>Add</span>
              </button>
            ) : (
              <div
                className="flex items-center rounded-xl overflow-hidden p-0.5 shadow-sm"
                style={{
                  backgroundColor: currentTheme.lightBg,
                  border:          `1px solid ${currentTheme.badgeBorder}`,
                }}
              >
                <button
                  onClick={onDec}
                  className="flex-1 py-1.5 flex items-center justify-center hover:text-white rounded-lg active:scale-90 transition-all"
                  style={{ color: currentTheme.textColor }}
                  aria-label="Decrease"
                >
                  <Minus className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
                <span className="font-poppins font-extrabold text-[13px] sm:text-[14px] px-2.5 select-none tabular-nums" style={{ color: currentTheme.textColor }}>
                  {qty}
                </span>
                <button
                  onClick={onInc}
                  className="flex-1 py-1.5 flex items-center justify-center hover:text-white rounded-lg active:scale-90 transition-all"
                  style={{ color: currentTheme.textColor }}
                  aria-label="Increase"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── UpsellStrip ───────────────────────────────────────────────────────────────

function AiWaiterBubble({
  suggestions, menuItems, onAdd, onDismiss, theme,
}: {
  suggestions: { id: number; reason: string }[];
  menuItems:   MenuItem[];
  onAdd:       (item: MenuItem) => void;
  onDismiss:   () => void;
  theme?:      ThemePalette;
}) {
  const currentTheme = theme ?? getThemePalette("SUNSET_ORANGE");
  const resolved = useMemo(
    () => resolveRecos(suggestions, menuItems),
    [suggestions, menuItems],
  );

  const [expanded, setExpanded] = useState(true);

  if (resolved.length === 0) return null;

  return (
    <motion.div
      key="ai-waiter-bubble"
      className="fixed right-4 bottom-24 z-[70] font-poppins flex flex-col items-end"
      initial={{ opacity: 0, y: 20, scale: 0.8 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
    >
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20, originX: 1, originY: 1 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            className="mb-3 max-w-[280px] sm:max-w-[320px]"
          >
            <div 
              className="rounded-2xl rounded-br-sm overflow-hidden p-3"
              style={{
                background: "rgba(18,12,5,0.95)",
                border: `1px solid ${currentTheme.badgeBorder}`,
                backdropFilter: "blur(20px)",
                boxShadow: `0 8px 32px rgba(0,0,0,0.5), 0 0 20px ${currentTheme.glowColor}40`,
              }}
            >
              {/* Header */}
              <div className="flex items-center gap-2 mb-3">
                <div 
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: `linear-gradient(135deg, ${currentTheme.secondary}, ${currentTheme.primary})` }}
                >
                  <Sparkles className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[12px] font-bold text-white leading-tight">
                    AI Waiter
                  </span>
                  <span className="text-[9px] text-white/60 leading-tight">
                    Perfect pairings for you
                  </span>
                </div>
                <button
                  onClick={() => setExpanded(false)}
                  className="ml-auto flex items-center justify-center w-6 h-6 rounded-full bg-white/5 active:scale-90 transition-transform"
                >
                  <X className="w-3 h-3 text-white/50" strokeWidth={2.5} />
                </button>
              </div>

              {/* Cards */}
              <div className="flex flex-col gap-2.5">
                {resolved.map((s, i) => (
                  <motion.div
                    key={s.id}
                    className="flex items-center gap-3 p-2 rounded-xl relative overflow-hidden"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1, duration: 0.3 }}
                  >
                    {/* Thumbnail */}
                    <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-white/5">
                      {s.item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={s.item.imageUrl}
                          alt={s.item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ImageIcon className="w-4 h-4 text-white/20" strokeWidth={1.5} />
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0 py-0.5">
                      <p className="text-[11.5px] font-bold text-white/95 leading-tight truncate">
                        {s.item.name}
                      </p>
                      <p className="text-[9.5px] leading-snug mt-0.5 line-clamp-2" style={{ color: currentTheme.primary }}>
                        {s.reason}
                      </p>
                      <p className="text-[12px] font-black tabular-nums mt-0.5 text-[#fbbf24]">
                        {lkr(s.item.price)}
                      </p>
                    </div>

                    {/* Add button */}
                    <button
                      onClick={() => onAdd(s.item)}
                      className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg active:scale-90 transition-transform mr-0.5"
                      style={{ background: "linear-gradient(135deg, #78350f, #b45309 50%, #d97706)" }}
                    >
                      <Plus className="w-4 h-4 text-white" strokeWidth={2.5} />
                    </button>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating AI Icon */}
      <motion.button
        onClick={() => {
          if (expanded) onDismiss(); 
          else setExpanded(true);
        }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="w-12 h-12 rounded-full flex items-center justify-center shadow-2xl relative"
        style={{
          background: `linear-gradient(135deg, ${currentTheme.secondary}, ${currentTheme.primary})`,
          boxShadow: `0 0 20px ${currentTheme.glowColor}80, 0 8px 24px rgba(0,0,0,0.5)`,
        }}
      >
        {expanded ? (
          <X className="w-5 h-5 text-white" strokeWidth={2.5} />
        ) : (
          <Sparkles className="w-5 h-5 text-white" strokeWidth={2} />
        )}
        {!expanded && (
           <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-[#120c05]" />
        )}
      </motion.button>
    </motion.div>
  );
}

// ── Express Priority Group Notification Toast ───────────────────────────────

function ExpressNotificationToast({
  isExpress,
  toggledBy,
  onDismiss,
  theme,
}: {
  isExpress: boolean;
  toggledBy: string;
  onDismiss: () => void;
  theme: ThemePalette;
}) {
  return (
    <motion.div
      className="fixed top-5 inset-x-4 max-w-sm mx-auto z-[80] select-none"
      initial={{ opacity: 0, y: -24, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
    >
      <div
        className="relative overflow-hidden rounded-2xl p-4 shadow-2xl backdrop-blur-xl"
        style={{
          background: isExpress
            ? "linear-gradient(135deg, rgba(35,22,10,0.96) 0%, rgba(20,16,12,0.98) 100%)"
            : "linear-gradient(135deg, rgba(24,24,27,0.96) 0%, rgba(15,15,18,0.98) 100%)",
          border: isExpress
            ? "1px solid rgba(245,158,11,0.35)"
            : "1px solid rgba(255,255,255,0.12)",
          boxShadow: isExpress
            ? "0 12px 36px rgba(217,119,6,0.25)"
            : "0 12px 36px rgba(0,0,0,0.45)",
        }}
      >
        <div className="flex items-start gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
            style={{
              background: isExpress ? "rgba(245,158,11,0.18)" : "rgba(255,255,255,0.08)",
              border: isExpress ? "1px solid rgba(245,158,11,0.35)" : "1px solid rgba(255,255,255,0.10)",
            }}
          >
            <Zap
              className={`w-5 h-5 ${isExpress ? "text-amber-400 fill-amber-400" : "text-zinc-400"}`}
              strokeWidth={2}
            />
          </div>

          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-center justify-between gap-1">
              <h4
                className="text-[13px] font-black tracking-tight"
                style={{ color: isExpress ? "#FBBF24" : "rgba(255,255,255,0.92)" }}
              >
                {isExpress ? "Express Priority Activated!" : "Express Priority Removed"}
              </h4>
              <button
                onClick={onDismiss}
                className="w-5 h-5 rounded-full flex items-center justify-center opacity-60 hover:opacity-100 transition-opacity"
              >
                <X className="w-3.5 h-3.5 text-zinc-400" strokeWidth={2.5} />
              </button>
            </div>

            <p className="text-[11.5px] mt-0.5 leading-snug" style={{ color: "rgba(255,255,255,0.70)" }}>
              {isExpress ? (
                <>
                  <span className="font-bold text-white">{toggledBy}</span> activated Express Priority. Your order jumps to the top of the kitchen queue!
                </>
              ) : (
                <>
                  <span className="font-bold text-white">{toggledBy}</span> removed Express Priority.
                </>
              )}
            </p>

            {isExpress && (
              <p className="text-[10px] mt-1 font-semibold text-amber-400/90">
                ⚡ Surcharge will be shared equally among guests.
              </p>
            )}
          </div>
        </div>

        {/* 5-second countdown progress bar */}
        <motion.div
          className="absolute bottom-0 left-0 right-0 h-[2.5px]"
          style={{ background: isExpress ? "linear-gradient(90deg, #F59E0B, #FBBF24)" : "rgba(255,255,255,0.3)" }}
          initial={{ scaleX: 1, originX: 0 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: 5, ease: "linear" }}
        />
      </div>
    </motion.div>
  );
}

// ── CustomerMenuClient ────────────────────────────────────────────────────────

export default function CustomerMenuClient() {
  const router    = useRouter();
  const [session, setSessionState] = useState<DineSession | null>(() => getSession());

  // Guest token — generated once, persisted in localStorage
  const [guestToken] = useState<string>(() => {
    const stored = localStorage.getItem("dine_guest_token");
    if (stored) return stored;
    const token = uuidv4();
    localStorage.setItem("dine_guest_token", token);
    return token;
  });

  // ── Zustand cart store ─────────────────────────────────────────────────────
  const { setTableContext, setGuestContext, setNotes, setSessionId, resetOrder, orderStatus, orderId } = useCartStore();

  // ── Group order — real-time shared cart across table members ──────────────
  const {
    members, groupCart, groupEntries, isConnected: groupConnected,
    groupOrderingBy, broadcastOrderPlacing,
    addGroupItem, decrementGroupItem, removeGroupItem, clearGroupCart,
    broadcastOrderConfirmed, broadcastItemsAdded, broadcastItemCancelled,
    callWaiter, waiterComing,
    groupIsExpress, expressNotification, clearExpressNotification, toggleGroupExpress,
    nicknameTaken, nicknameTakenMessage, retryNickname,
  } = useGroupOrder(session?.tableNumber ?? "", session?.nickname ?? "");

  const [callCooldown, setCallCooldown] = useState(false);

  const [themeKey,     setThemeKey]     = useState<ThemeKey>("SUNSET_ORANGE");
  const theme = useMemo(() => getThemePalette(themeKey), [themeKey]);

  const [items,        setItems]        = useState<MenuItem[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [activeTab,    setActiveTab]    = useState<CatKey>("ALL");
  const [cartOpen,     setCartOpen]     = useState(false);
  const [cartOrigin,   setCartOrigin]   = useState("50% 50%");
  // Shown when a peer at the table pays the full bill on their own phone —
  // asks this guest if they'd like to download their own copy of the receipt.
  const [billPaidPrompt,     setBillPaidPrompt]     = useState<{ payerNickname: string } | null>(null);
  const [autoDownloadReceipt, setAutoDownloadReceipt] = useState(false);
  const [menuSocket,   setMenuSocket]   = useState<Socket | null>(null);
  const [itemRatings,  setItemRatings]  = useState<Record<number, { average: number; count: number }>>({});
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [recos,        setRecos]        = useState<Reco[]>([]);
  const [recoCtx,      setRecoCtx]      = useState<RecoContext | null>(null);
  const [recoLoading,  setRecoLoading]  = useState(false);
  // Prevents socket-driven item updates from re-triggering a reco fetch
  const recoInitRef = useRef(false);
  // Ref for the cart icon button — used to compute the modal's transform-origin
  const cartBtnRef  = useRef<HTMLButtonElement>(null);

  // Upsell strip
  const [upsellSuggestions, setUpsellSuggestions] = useState<{ id: number; reason: string }[]>([]);
  const [upsellVisible,     setUpsellVisible]     = useState(false);
  const upsellCartKeyRef  = useRef("");
  const upsellDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const upsellDismissRef  = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchPublicMenu()
      .then(setItems)
      .finally(() => setLoading(false));

    // Fetch live dish ratings calculated from guest feedback
    fetch("/api/v1/feedback/item-ratings", { signal: AbortSignal.timeout(3500) })
      .then((res) => (res.ok ? res.json() : {}))
      .then((data) => setItemRatings(data))
      .catch(() => {});

    // Fetch restaurant active theme
    fetch("/api/v1/store-settings", { signal: AbortSignal.timeout(3500), cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.themeColor) {
          setThemeKey(data.themeColor as ThemeKey);
        }
      })
      .catch(() => {});
  }, []);

  // On initial mount only: redirect if no session or if the dining session was already paid/completed (page refresh after payment)
  const hasMountedRef = useRef(false);
  useEffect(() => {
    if (!session) {
      router.replace("/scan");
      return;
    }
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      const { orderStatus } = useCartStore.getState();
      if (orderStatus === "paid") {
        clearSession();
        useCartStore.getState().endSession();
        router.replace("/scan");
      }
    }
  }, [session, router]);

  // Sync session data into Zustand cart store
  useEffect(() => {
    if (session) setTableContext(session.tableNumber);
  }, [session, setTableContext]);
  useEffect(() => {
    if (session) setGuestContext(guestToken, session.nickname);
  }, [session, guestToken, setGuestContext]);

  // Reset stale order state when a new scan session starts
  useEffect(() => {
    if (!session?.sessionId) return;
    const { lastSessionId } = useCartStore.getState();
    if (lastSessionId !== session.sessionId) {
      resetOrder();
      setSessionId(session.sessionId);
    }
  }, [session?.sessionId, resetOrder, setSessionId]);

  // Real-time sync — listen for manager mutations, theme changes, and expose socket for orders
  useEffect(() => {
    const wsUrl = getWsUrl();
    const socket = io(`${wsUrl}/menu`, { transports: ["polling", "websocket"], withCredentials: true });

    socket.on("connect", () => setMenuSocket(socket));

    socket.on("menu_updated", (payload: { action: string; item: MenuItem }) => {
      const { action, item } = payload;
      setItems((prev) => {
        if (action === "CREATED") {
          return prev.some((i) => i.id === item.id) ? prev : [item, ...prev];
        }
        if (action === "DELETED") {
          return prev.filter((i) => i.id !== item.id);
        }
        // UPDATED | AVAILABILITY_CHANGED
        return prev.map((i) => i.id === item.id ? item : i);
      });
    });

    socket.on("theme_updated", (payload: { themeColor?: string }) => {
      if (payload?.themeColor) {
        setThemeKey(payload.themeColor as ThemeKey);
      }
    });

    return () => {
      setMenuSocket(null);
      socket.disconnect();
    };
  }, []);

  // Fetch AI recommendations — with 60-min TTL localStorage cache.
  // recoInitRef ensures socket-driven item updates don't trigger a re-fetch.
  // All setState calls live inside `loadRecos` (not the effect body) to satisfy
  // the "no synchronous setState in effect" lint rule.
  useEffect(() => {
    if (items.length === 0 || recoInitRef.current) return;
    recoInitRef.current = true;

    async function loadRecos() {
      // ── Cache hit? ───────────────────────────────────────────────────────
      try {
        const raw = localStorage.getItem(RECO_CACHE_KEY);
        if (raw) {
          const cached: RecoCache = JSON.parse(raw) as RecoCache;
          if (Date.now() - cached.timestamp < RECO_TTL_MS) {
            setRecos(resolveRecos(cached.recommendations, items));
            if (cached.context) setRecoCtx(cached.context);
            return;
          }
        }
      } catch { /* corrupt entry — fall through to fetch */ }

      // ── Cache miss / expired ─────────────────────────────────────────────
      setRecoLoading(true);
      try {
        const r    = await fetch("/api/recommend", {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ guestToken, menuItems: items }),
        });
        const data = await (r.json() as Promise<{
          recommendations: { id: number; reason: string }[];
          context:         RecoContext | null;
        }>);
        const recs = data.recommendations ?? [];
        const ctx  = data.context ?? null;

        setRecos(resolveRecos(recs, items));
        if (ctx) setRecoCtx(ctx);

        if (recs.length > 0) {
          try {
            const entry: RecoCache = { timestamp: Date.now(), recommendations: recs, context: ctx };
            localStorage.setItem(RECO_CACHE_KEY, JSON.stringify(entry));
          } catch { /* storage quota exceeded — skip */ }
        }
      } catch { /* silent — section simply won't render */ }
      finally  { setRecoLoading(false); }
    }

    void loadRecos();
  }, [items, guestToken]);

  // Upsell: fetch pairing suggestions 1.5s after the cart changes
  useEffect(() => {
    if (items.length === 0 || !session) return;

    const myItems = groupEntries
      .filter((e) => e.addedBy === session.nickname)
      .map((e) => e.item.name);

    if (myItems.length === 0) {
      upsellCartKeyRef.current = "";
      return;
    }

    const cartKey = [...new Set(myItems)].sort().join("|");
    if (cartKey === upsellCartKeyRef.current) return;

    if (upsellDebounceRef.current) clearTimeout(upsellDebounceRef.current);

    upsellDebounceRef.current = setTimeout(() => {
      upsellCartKeyRef.current = cartKey;
      const cartItemNames = [...new Set(myItems)];

      fetch("/api/upsell", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ cartItemNames, menuItems: items }),
      })
        .then((r) => r.json() as Promise<{ suggestions: { id: number; reason: string }[] }>)
        .then((data) => {
          const sug = data.suggestions ?? [];
          if (sug.length > 0) {
            setUpsellSuggestions(sug);
            setUpsellVisible(true);
            if (upsellDismissRef.current) clearTimeout(upsellDismissRef.current);
            upsellDismissRef.current = setTimeout(() => setUpsellVisible(false), 9_000);
          }
        })
        .catch(() => { /* silent */ });
    }, 1_500);

    return () => {
      if (upsellDebounceRef.current) clearTimeout(upsellDebounceRef.current);
    };
  }, [groupEntries, items, session]);

  // ── Derived ────────────────────────────────────────────────────────────────
  const visible = useMemo(() => {
    const avail = items.filter((i) => !i.isDeleted);
    return activeTab === "ALL" ? avail : avail.filter((i) => i.category === activeTab);
  }, [items, activeTab]);

  const countFor = (k: CatKey) => {
    const avail = items.filter((i) => !i.isDeleted);
    return k === "ALL" ? avail.length : avail.filter((i) => i.category === k).length;
  };

  // Group cart drives the badge total, subtotal, and per-card qty
  const totalQty = groupEntries.reduce((s, e) => s + e.qty, 0);
  const groupSubtotal = groupEntries.reduce((s, e) => s + e.item.price * e.qty, 0);
  const qtyFor   = (id: number) => {
    // Show only this member's qty on the menu card stepper
    const myNickname = session?.nickname;
    return groupEntries
      .filter((e) => e.item.id === id && e.addedBy === myNickname)
      .reduce((s, e) => s + e.qty, 0);
  };

  // ── Cart open — capture icon position for macOS-style origin ─────────────
  function openCart() {
    if (cartBtnRef.current) {
      const r  = cartBtnRef.current.getBoundingClientRect();
      const cx = r.left + r.width  / 2;
      const cy = r.top  + r.height / 2;
      const dx = cx - window.innerWidth  / 2;
      const dy = cy - window.innerHeight / 2;
      setCartOrigin(`calc(50% + ${dx}px) calc(50% + ${dy}px)`);
    }
    setCartOpen(true);
  }

  // ── Session guard ──────────────────────────────────────────────────────────
  if (!session) return null;

  // ── Nickname collision guard ────────────────────────────────────────────────
  // Someone else at this table is already using the chosen nickname — block
  // access until the guest picks a different one so cart/order/payment
  // attribution never gets merged with a stranger's.
  if (nicknameTaken) {
    return (
      <NicknameOverlay
        message={
          nicknameTakenMessage ??
          `Someone at this table is already using "${session.nickname}". Please choose a different name.`
        }
        onConfirm={(newName) => {
          const updated = { ...session, nickname: newName };
          setSession(updated);
          setSessionState(updated);
          retryNickname(newName);
        }}
      />
    );
  }

  // Upsell suggestions that haven't been added yet and are still available
  const visibleUpsells = upsellSuggestions.filter((s) => {
    const it = items.find((i) => i.id === s.id);
    return it && it.isAvailable && qtyFor(s.id) === 0;
  });

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <motion.div
      className="min-h-screen pb-16 font-poppins relative overflow-x-hidden transition-colors duration-700"
      style={{ backgroundColor: theme.bodyBg }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <style>{`
        ${theme.isLight ? `
          .text-white { color: ${theme.headingColor} !important; }
          .text-white\\/95, .text-white\\/90 { color: ${theme.headingColor} !important; opacity: 0.9; }
          .text-white\\/80 { color: ${theme.headingColor} !important; opacity: 0.8; }
          .text-white\\/60, .text-white\\/50 { color: ${theme.subtextColor} !important; }
          .text-white\\/40, .text-white\\/30, .text-white\\/20 { color: ${theme.mutedColor} !important; }
          
          .bg-black\\/5, .bg-black\\/10, .bg-black\\/20, .bg-black\\/25, .bg-black\\/30, .bg-black\\/40, .bg-black\\/50, .bg-black\\/60, .bg-black\\/80, .bg-black\\/90 {
            background-color: rgba(255, 255, 255, 0.5) !important;
            border-color: rgba(0, 0, 0, 0.08) !important;
          }
          
          .border-white\\/5, .border-white\\/10, .border-white\\/15, .border-white\\/20 {
            border-color: rgba(0, 0, 0, 0.1) !important;
          }
          
          .bg-white\\/5, .bg-white\\/10, .bg-white\\/20 {
            background-color: rgba(0, 0, 0, 0.04) !important;
          }
        ` : ""}
      `}</style>
      {/* Dynamic ambient top spotlight matching theme */}
      <div
        className="fixed inset-x-0 top-0 h-[520px] pointer-events-none z-0 transition-all duration-700"
        style={{
          background: theme.ambientTop,
        }}
      />

      {/* Dynamic ambient middle/side auras matching theme */}
      <div
        className="fixed inset-0 pointer-events-none z-0 transition-all duration-700"
        style={{
          background: theme.ambientMid,
        }}
      />

      {/* Subtle grain texture */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
          opacity: 0.035,
        }}
      />

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 overflow-hidden transition-colors duration-500">
        {/* Dark glass backdrop with theme tint */}
        <div
          className="absolute inset-0 transition-colors duration-500"
          style={{
            background:           theme.headerBg,
            backdropFilter:       "blur(28px)",
            WebkitBackdropFilter: "blur(28px)",
          }}
        />

        {/* Ambient top glow */}
        <div
          className="absolute inset-x-0 top-0 h-24 pointer-events-none transition-all duration-500"
          style={{
            background:
              `radial-gradient(ellipse 70% 100% at 50% -10%, ${theme.primary}25 0%, transparent 100%)`,
          }}
        />

        <div className="relative flex items-center justify-between px-5 py-4 max-w-5xl mx-auto">

          {/* Brand */}
          <div className="flex items-center gap-3">
            {/* Logo with theme gradient ring */}
            <div
              className="flex-shrink-0 rounded-full p-[1.5px] transition-all duration-500"
              style={{
                background: theme.logoRing,
              }}
            >
              <div
                className="w-11 h-11 rounded-full overflow-hidden flex items-center justify-center transition-colors duration-500"
                style={{ background: theme.bodyBg }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/aura-logo.png"
                  alt="Aura"
                  className="w-full h-full object-contain"
                  style={{ mixBlendMode: theme.isLight ? "normal" : "screen" }}
                />
              </div>
            </div>

            <div>
              {/* Restaurant name + subtitle on one line */}
              <div className="flex items-baseline gap-2">
                <span
                  className="font-black uppercase leading-none"
                  style={{
                    fontSize:      "17px",
                    letterSpacing: "0.14em",
                    color:         theme.headingColor,
                  }}
                >
                  Aura
                </span>
                <span
                  className="font-bold uppercase tracking-[0.24em] text-[7px]"
                  style={{
                    color: theme.textColor,
                  }}
                >
                  Luxury Dining
                </span>
              </div>

              {/* Table · nickname */}
              <div className="flex items-center gap-1.5 mt-1">
                <span style={{ fontSize: "10px", color: theme.mutedColor, fontWeight: 500 }}>
                  Table {session.tableNumber}
                </span>
                <span style={{ fontSize: "7px", color: `${theme.primary}80` }}>◆</span>
                <span style={{ fontSize: "10px", color: theme.textColor, fontWeight: 600 }}>
                  {session.nickname}
                </span>
              </div>
            </div>
          </div>

          {/* Group members bar */}
          <GroupMembersBar
            members={members}
            myNickname={session.nickname}
            isConnected={groupConnected}
          />

          {/* Cart button */}
          <button
            ref={cartBtnRef}
            onClick={openCart}
            className="relative flex items-center justify-center transition-all duration-200 active:scale-95"
            style={{
              width:        44,
              height:       44,
              borderRadius: 14,
              background:   totalQty > 0
                ? `linear-gradient(135deg, ${theme.secondary}44, ${theme.primary}33)`
                : theme.pillBg,
              border: totalQty > 0
                ? `1px solid ${theme.primary}80`
                : (theme.isLight ? "1px solid rgba(0,0,0,0.08)" : "1px solid rgba(255,255,255,0.08)"),
              boxShadow: totalQty > 0 ? `0 0 20px ${theme.glowColor}` : "none",
            }}
            aria-label="Open cart"
          >
            <ShoppingCart
              style={{
                width:  18,
                height: 18,
                color:  totalQty > 0 ? theme.textColor : (theme.isLight ? "rgba(15,23,42,0.50)" : "rgba(255,255,255,0.38)"),
              }}
              strokeWidth={2}
            />
            {totalQty > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full text-[10px] font-black flex items-center justify-center text-white leading-none shadow-md"
                style={{
                  background: `linear-gradient(135deg, ${theme.secondary}, ${theme.primary})`,
                  boxShadow:  `0 2px 8px ${theme.glowColor}`,
                }}
              >
                {totalQty > 99 ? "99+" : totalQty}
              </span>
            )}
          </button>
        </div>

        {/* Luminous gradient bottom rule */}
        <div
          className="absolute bottom-0 inset-x-0 h-px"
          style={{
            background:
              `linear-gradient(90deg, transparent 0%, ${theme.primary}50 20%, ${theme.accent} 50%, ${theme.primary}50 80%, transparent 100%)`,
          }}
        />
      </header>

      <motion.div
        className="relative z-10 max-w-5xl mx-auto pt-4 space-y-5 pb-32"
        initial={{ y: 28, filter: "blur(8px)" }}
        animate={{ y: 0,  filter: "blur(0px)" }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >

        {/* ── Hero Banner ────────────────────────────────────────────────── */}
        <div className="px-3 sm:px-4">
          <HeroBanner theme={theme} />
        </div>

        {/* ── AI Recommendations ─────────────────────────────────────────── */}
        {!loading && (
          recoLoading ? (
            // Skeleton while Gemini thinks
            <section className="px-4">
              <div className="flex items-center gap-2 mb-2.5">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" style={{ color: `${theme.primary}66` }} strokeWidth={2} />
                <div className="h-2.5 w-36 rounded-full bg-white/10 animate-pulse" />
                <div className="h-4 w-5 rounded-full animate-pulse" style={{ background: `${theme.primary}33` }} />
              </div>
              <div
                className="flex gap-2.5 overflow-x-auto pb-1 -mx-4 px-4"
                style={{ scrollbarWidth: "none" }}
              >
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="flex-shrink-0 w-[178px] animate-pulse"
                    style={{
                      height:           220,
                      borderRadius:     16,
                      background:       "rgba(255,255,255,0.04)",
                      border:           "1px solid rgba(255,255,255,0.05)",
                      animationDelay:   `${i * 120}ms`,
                    }}
                  />
                ))}
              </div>
            </section>
          ) : (
            <RecoCarousel
              recos={recos}
              recoCtx={recoCtx}
              qtyFor={qtyFor}
              onAdd={(item) => addGroupItem(item, 1)}
              onInc={(id) => {
                const item = items.find((i) => i.id === id);
                if (item) addGroupItem(item, 1);
              }}
              onDec={(id) => decrementGroupItem(id)}
              theme={theme}
            />
          )
        )}

        {/* ── Category Tabs ──────────────────────────────────────────────── */}
        <div
          className="sticky top-[81px] z-20 py-2.5 px-4 transition-colors duration-500"
          style={{
            background:           theme.stickyBarBg,
            backdropFilter:       "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            borderBottom:         `1px solid ${theme.primary}18`,
          }}
        >
          <div
            className="flex gap-1.5 overflow-x-auto max-w-5xl mx-auto"
            style={{ scrollbarWidth: "none" }}
          >
            {CATS.map((cat) => {
              const count  = countFor(cat.key);
              const active = activeTab === cat.key;
              return (
                <button
                  key={cat.key}
                  onClick={() => setActiveTab(cat.key)}
                  className="relative flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 text-[11px] font-bold transition-all duration-200 active:scale-95"
                  style={{
                    borderRadius: 999,
                    background:   active ? "transparent" : theme.pillBg,
                    border:       active ? `1px solid ${theme.primary}66` : (theme.isLight ? "1px solid rgba(0,0,0,0.06)" : "1px solid rgba(255,255,255,0.06)"),
                    color:        active ? "#ffffff" : theme.pillColor,
                    boxShadow:    active ? `0 0 18px ${theme.glowColor}, 0 2px 8px rgba(0,0,0,0.15)` : "none",
                  }}
                >
                  {active && (
                    <motion.div
                      className={`absolute inset-0 bg-gradient-to-r ${theme.activePill}`}
                      layoutId="cat-pill"
                      style={{
                        borderRadius: 999,
                        opacity:      0.90,
                      }}
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="relative text-[13px] leading-none">{cat.icon}</span>
                  <span className="relative tracking-wide" style={{ color: active ? "#ffffff" : undefined }}>{cat.label}</span>
                  <span
                    className="relative text-[9px] font-black px-1.5 py-px min-w-[18px] text-center"
                    style={{
                      borderRadius: 999,
                      background:   active ? "rgba(255,255,255,0.25)" : (theme.isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)"),
                      color:        active ? "#ffffff" : (theme.isLight ? "rgba(0,0,0,0.60)" : "rgba(255,255,255,0.40)"),
                    }}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Menu Grid ──────────────────────────────────────────────────── */}
        <div className="px-3 sm:px-4 md:px-6 pb-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <Loader2 className="w-9 h-9 animate-spin" style={{ color: theme.primary }} strokeWidth={2} />
              <p className="text-[13px] font-medium" style={{ color: "rgba(255,255,255,0.30)" }}>
                Loading menu…
              </p>
            </div>

          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
              <UtensilsCrossed
                className="w-14 h-14"
                style={{ color: "rgba(255,255,255,0.08)" }}
                strokeWidth={1.5}
              />
              <p className="text-[14px] font-bold" style={{ color: "rgba(255,255,255,0.28)" }}>
                Nothing available right now
              </p>
              <p className="text-[12px]" style={{ color: "rgba(255,255,255,0.18)" }}>
                Try another category
              </p>
            </div>

          ) : (
            // layout on the grid container smoothly resizes as item count changes.
            // mode="popLayout" shrinks exiting cards in-place before reflowing siblings.
            <motion.div layout className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 md:gap-3 lg:gap-4">
              <AnimatePresence mode="popLayout">
                {visible.map((item, i) => (
                  <MenuItemCard
                    key={item.id}
                    item={item}
                    qty={qtyFor(item.id)}
                    index={i}
                    dishRating={getDishRating(item.id, itemRatings)}
                    onAddQty={(n) => addGroupItem(item, n)}
                    onInc={() => addGroupItem(item, 1)}
                    onDec={() => decrementGroupItem(item.id)}
                    onDetailOpen={() => setSelectedItem(item)}
                    theme={theme}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* ── Cart modal ────────────────────────────────────────────────────── */}
      <CartModal
        theme={theme}
        open={cartOpen}
        origin={cartOrigin}
        socket={menuSocket}
        onClose={() => setCartOpen(false)}
        onSessionEnd={() => { clearSession(); router.replace("/scan"); }}
        groupEntries={groupEntries}
        groupMemberCount={members.length > 0 ? members.length : 1}
        onGroupInc={(id) => {
          const item = items.find((i) => i.id === id);
          if (item) addGroupItem(item, 1);
        }}
        onGroupDec={(id, addedBy) => decrementGroupItem(id, addedBy)}
        onGroupRemove={(id, addedBy) => removeGroupItem(id, addedBy)}
        onGroupCartClear={clearGroupCart}
        onGroupOrderConfirmed={(payload) =>
          broadcastOrderConfirmed(payload.orderId, payload.estimatedWait, groupCart, payload.items)
        }
        onGroupItemsAdded={(orderItems) =>
          broadcastItemsAdded(groupCart, orderItems)
        }
        onGroupItemCancelled={(orderItemId, menuItemId, guestNickname, remainingQuantity) =>
          broadcastItemCancelled(orderItemId, menuItemId, guestNickname, remainingQuantity)
        }
        onBeforePlaceOrder={() => {
          if (session) broadcastOrderPlacing(session.nickname);
        }}
        groupOrderingBy={groupOrderingBy}
        onTablePaidByOther={(payerNickname) => {
          if (!cartOpen) setBillPaidPrompt({ payerNickname });
        }}
        autoDownloadReceipt={autoDownloadReceipt}
        onAutoDownloadHandled={() => setAutoDownloadReceipt(false)}
        groupIsExpress={groupIsExpress}
        onToggleGroupExpress={toggleGroupExpress}
      />

      {/* ── Floating Sticky Bottom Cart Bar ───────────────────────────────── */}
      <AnimatePresence>
        {!cartOpen && (totalQty > 0 || (orderId && (orderStatus === "confirmed" || orderStatus === "checkout"))) && (
          <motion.div
            className="fixed bottom-5 inset-x-4 max-w-md mx-auto z-30 pointer-events-auto"
            initial={{ opacity: 0, y: 40, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
          >
            <button
              onClick={openCart}
              className="w-full relative overflow-hidden flex items-center justify-between p-3 px-4 rounded-2xl shadow-2xl active:scale-[0.98] transition-all group select-none"
              style={{
                background: "rgba(15, 15, 20, 0.85)",
                backdropFilter: "blur(16px)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              {totalQty > 0 ? (
                /* Active items in cart state */
                <>
                  <div className="flex items-center gap-3 relative z-10">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white bg-black/25 backdrop-blur-sm border border-white/15">
                      <ShoppingCart className="w-5 h-5" strokeWidth={2.2} />
                    </div>
                    <div className="text-left">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-black uppercase tracking-wider text-white/90">
                          {totalQty} {totalQty === 1 ? "Item" : "Items"}
                        </span>
                        {groupIsExpress && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-amber-400 text-amber-950">
                            <Zap className="w-2.5 h-2.5 fill-amber-950" /> Express
                          </span>
                        )}
                      </div>
                      <div className="text-[15px] font-black text-white tabular-nums leading-tight">
                        {lkr(groupSubtotal)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 relative z-10 px-3.5 py-2 rounded-xl bg-white/20 backdrop-blur-sm text-white text-[12.5px] font-black group-hover:bg-white/30 transition-colors">
                    <span>View Cart</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" strokeWidth={2.5} />
                  </div>
                </>
              ) : orderStatus === "checkout" ? (
                /* Payment pending state */
                <>
                  <div className="flex items-center gap-3 relative z-10">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white bg-black/25 backdrop-blur-sm border border-white/15">
                      <Receipt className="w-5 h-5" strokeWidth={2.2} />
                    </div>
                    <div className="text-left">
                      <span className="text-[11px] font-black uppercase tracking-wider text-white/90">
                        Payment Pending
                      </span>
                      <div className="text-[13.5px] font-extrabold text-white leading-tight">
                        Tap to settle your bill
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 relative z-10 px-3.5 py-2 rounded-xl bg-white/20 backdrop-blur-sm text-white text-[12.5px] font-black group-hover:bg-white/30 transition-colors">
                    <span>Pay Bill</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" strokeWidth={2.5} />
                  </div>
                </>
              ) : (
                /* Order active / cooking state */
                <>
                  <div className="flex items-center gap-3 relative z-10">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white bg-black/25 backdrop-blur-sm border border-white/15">
                      <Clock className="w-5 h-5" strokeWidth={2.2} />
                    </div>
                    <div className="text-left">
                      <span className="text-[11px] font-black uppercase tracking-wider text-white/90">
                        Order #{orderId} Active
                      </span>
                      <div className="text-[13.5px] font-extrabold text-white leading-tight">
                        Preparing in kitchen
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 relative z-10 px-3.5 py-2 rounded-xl bg-white/20 backdrop-blur-sm text-white text-[12.5px] font-black group-hover:bg-white/30 transition-colors">
                    <span>View Order</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" strokeWidth={2.5} />
                  </div>
                </>
              )}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Express Priority Real-time Toast ────────────────────────────── */}
      <AnimatePresence>
        {expressNotification && (
          <ExpressNotificationToast
            isExpress={expressNotification.isExpress}
            toggledBy={expressNotification.toggledBy}
            onDismiss={clearExpressNotification}
            theme={theme}
          />
        )}
      </AnimatePresence>

      {/* ── Bill-paid-by-peer prompt ──────────────────────────────────────── */}
      <AnimatePresence>
        {billPaidPrompt && (
          <BillPaidPopup
            payerNickname={billPaidPrompt.payerNickname}
            onDismiss={() => setBillPaidPrompt(null)}
            onDownload={() => {
              setBillPaidPrompt(null);
              setAutoDownloadReceipt(true);
              setCartOpen(true);
            }}
          />
        )}
      </AnimatePresence>

      {/* ── Item detail modal ─────────────────────────────────────────────── */}
      {/* ── Waiter Coming toast ──────────────────────────────────────────── */}
      <AnimatePresence>
        {waiterComing && (
          <motion.div
            className="fixed top-6 inset-x-4 z-50 flex items-center justify-center pointer-events-none"
            initial={{ opacity: 0, y: -32, scale: 0.92 }}
            animate={{ opacity: 1, y: 0,   scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div
              className="flex items-center gap-3 px-5 py-3.5 rounded-2xl"
              style={{
                background:     "rgba(20, 40, 28, 0.97)",
                border:         "1px solid rgba(52,211,153,0.30)",
                backdropFilter: "blur(20px)",
                boxShadow:      "0 8px 40px rgba(0,0,0,0.55), 0 0 24px rgba(52,211,153,0.10)",
              }}
            >
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: "linear-gradient(135deg, #065f46, #059669)" }}
              >
                <BellRing className="w-4 h-4 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <p className="text-[13px] font-bold" style={{ color: "rgba(255,255,255,0.95)" }}>
                  Your waiter will come!
                </p>
                <p className="text-[11px]" style={{ color: "rgba(52,211,153,0.70)" }}>
                  Please wait a moment
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Upsell strip ──────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {upsellVisible && visibleUpsells.length > 0 && (
          <AiWaiterBubble
            key="upsell"
            suggestions={visibleUpsells}
            menuItems={items}
            onAdd={(item) => { addGroupItem(item, 1); setUpsellVisible(false); }}
            onDismiss={() => setUpsellVisible(false)}
            theme={theme}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedItem && (
          <MenuItemDetailModal
            item={selectedItem}
            rating={getDishRating(selectedItem.id, itemRatings)}
            onClose={() => setSelectedItem(null)}
            onAdd={(item, qty, notes) => {
              addGroupItem(item, qty);
              setNotes(item.id, notes);
              setSelectedItem(null);
            }}
            theme={theme}
          />
        )}
      </AnimatePresence>

      {/* ── Floating Call Waiter Action Button ───────────────────────────── */}
      <motion.button
        onClick={() => {
          if (callCooldown) return;
          callWaiter();
          setCallCooldown(true);
          setTimeout(() => setCallCooldown(false), 30_000);
        }}
        disabled={callCooldown}
        initial={{ opacity: 0, scale: 0.85, y: 20 }}
        animate={{
          opacity: 1,
          scale: 1,
          y: !cartOpen && (totalQty > 0 || (orderId && (orderStatus === "confirmed" || orderStatus === "checkout"))) ? -68 : 0,
        }}
        transition={{ type: "spring", stiffness: 420, damping: 28 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-5 left-4 sm:left-6 z-30 flex items-center gap-2.5 px-4 py-3 rounded-full font-poppins text-[12px] sm:text-[13px] font-bold transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.65)] backdrop-blur-xl active:scale-95 disabled:cursor-not-allowed"
        style={{
          background: callCooldown
            ? "linear-gradient(135deg, rgba(6,78,59,0.95), rgba(4,120,87,0.95))"
            : theme.cardBgActive,
          border: callCooldown
            ? "1px solid rgba(52,211,153,0.50)"
            : `1px solid ${theme.primary}66`,
          boxShadow: callCooldown
            ? "0 0 25px rgba(16,185,129,0.35), 0 10px 30px rgba(0,0,0,0.6)"
            : `0 0 25px ${theme.glowColor}, 0 10px 30px rgba(0,0,0,0.6)`,
        }}
        aria-label="Call waiter"
      >
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center -ml-1 shadow-inner"
          style={{
            background: callCooldown
              ? "rgba(16,185,129,0.25)"
              : `linear-gradient(135deg, ${theme.secondary}, ${theme.primary})`,
          }}
        >
          <BellRing
            className={`w-3.5 h-3.5 ${
              callCooldown
                ? "text-emerald-200 animate-bounce"
                : "text-white"
            }`}
            strokeWidth={2.5}
          />
        </div>
        <span
          className={
            callCooldown
              ? "text-emerald-100 font-semibold"
              : "font-bold"
          }
          style={{
            color: callCooldown ? undefined : theme.textColor,
          }}
        >
          {callCooldown ? "Waiter Alerted" : "Call Waiter"}
        </span>
        {callCooldown && (
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
        )}
      </motion.button>
    </motion.div>
  );
}
