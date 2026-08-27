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
  UtensilsCrossed, ArrowRight, BellRing, Download, Receipt,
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

  function handleDragEnd() {
    if (swipeX.get() >= maxX * 0.8) {
      animate(swipeX, maxX, { duration: 0.15, ease: "easeOut", onComplete: onSwipe });
    } else {
      animate(swipeX, 0, { type: "spring", stiffness: 400, damping: 35 });
    }
  }

  return (
    <div
      className="relative h-[60px] rounded-full overflow-hidden select-none"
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
        style={{ opacity: labelOpacity, color: "rgba(255,255,255,0.45)" }}
      >
        Swipe to Join ›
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
  recos, recoCtx, qtyFor, onAdd, onInc, onDec,
}: {
  recos:   Reco[];
  recoCtx: RecoContext | null;
  qtyFor:  (id: number) => number;
  onAdd:   (item: MenuItem) => void;
  onInc:   (id: number) => void;
  onDec:   (id: number) => void;
}) {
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
        <Sparkles className="w-3.5 h-3.5 text-amber-500" strokeWidth={2} />
        <h2
          className="text-[11px] font-black uppercase tracking-[0.16em]"
          style={{ color: "rgba(255,255,255,0.55)" }}
        >
          Recommended For You
        </h2>
        <span
          className="text-[8px] font-black text-black px-1.5 py-0.5 rounded-full"
          style={{ background: "linear-gradient(90deg, #d97706, #fbbf24)" }}
        >
          AI
        </span>
      </div>

      {/* Context summary */}
      {recoCtx?.summary && (
        <p className="text-[10px] mb-3 flex items-center gap-1.5"
           style={{ color: "rgba(255,255,255,0.30)" }}>
          <span>{weatherEmoji}</span>
          {recoCtx.summary}
        </p>
      )}

      {/* Carousel */}
      <div
        className="flex gap-2.5 overflow-x-auto pb-1 -mx-4 px-4"
        style={{ scrollbarWidth: "none" }}
      >
        {recos.map((reco, i) => {
          const qty         = qtyFor(reco.item.id);
          const unavailable = !reco.item.isAvailable;
          const inCartReco  = qty > 0;

          return (
            <motion.div
              key={reco.id}
              className="relative flex-shrink-0 w-[178px]"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08, duration: 0.35, ease: "easeOut" }}
              whileHover={{ y: -2, transition: { duration: 0.18 } }}
            >
              {/* Card */}
              <div
                className="relative w-full overflow-hidden flex flex-col"
                style={{
                  borderRadius: 16,
                  background:   "linear-gradient(170deg, rgba(18,13,8,0.99) 0%, rgba(8,6,4,0.99) 100%)",
                  border:       inCartReco
                    ? "1px solid rgba(217,119,6,0.40)"
                    : "1px solid rgba(255,255,255,0.07)",
                  boxShadow:    inCartReco
                    ? "0 0 0 1px rgba(180,83,9,0.10), 0 6px 24px rgba(0,0,0,0.55)"
                    : "0 4px 16px rgba(0,0,0,0.45)",
                  transition:   "border-color 0.25s ease, box-shadow 0.25s ease",
                }}
              >
                {/* Image — 4:3 landscape */}
                <div className="relative overflow-hidden" style={{ aspectRatio: "4/3" }}>
                  {reco.item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={reco.item.imageUrl}
                      alt={reco.item.name}
                      className={`w-full h-full object-cover transition-transform duration-500 hover:scale-[1.04] ${unavailable ? "opacity-30" : ""}`}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.02)" }}>
                      <ImageIcon className="w-7 h-7" style={{ color: "rgba(217,119,6,0.20)" }} strokeWidth={1.5} />
                    </div>
                  )}

                  {/* Gradient + reason text overlay */}
                  <div
                    className="absolute bottom-0 inset-x-0 px-2.5 pt-8 pb-2"
                    style={{ background: "linear-gradient(to top, rgba(0,0,0,0.88) 0%, transparent 100%)" }}
                  >
                    <p className="text-[9px] font-semibold leading-snug line-clamp-2" style={{ color: "rgba(251,191,36,0.85)" }}>
                      {reco.reason}
                    </p>
                  </div>

                  {/* Unavailable */}
                  {unavailable && (
                    <div className="absolute inset-0 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.52)" }}>
                      <span className="text-[8px] font-black tracking-[0.18em] uppercase px-2.5 py-1 rounded-full" style={{ background: "rgba(0,0,0,0.72)", border: "1px solid rgba(255,255,255,0.10)", color: "rgba(255,255,255,0.45)" }}>
                        Unavailable
                      </span>
                    </div>
                  )}
                </div>

                {/* Body */}
                <div className="px-2.5 pt-2 pb-2.5 flex flex-col gap-1.5">
                  <p className="text-[11px] font-bold leading-snug line-clamp-1" style={{ color: "rgba(255,255,255,0.88)" }}>
                    {reco.item.name}
                  </p>

                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[13px] font-black tabular-nums" style={{ color: "#fbbf24" }}>
                      {lkr(reco.item.price)}
                    </span>

                    {qty === 0 ? (
                      <button
                        disabled={unavailable}
                        onClick={() => onAdd(reco.item)}
                        className="flex items-center gap-0.5 px-2.5 py-1.5 rounded-lg text-[10px] font-black text-white active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed transition-transform"
                        style={{ background: "linear-gradient(135deg, #78350f 0%, #b45309 45%, #d97706 100%)" }}
                      >
                        <Plus className="w-2.5 h-2.5" strokeWidth={2.5} />
                        Add
                      </button>
                    ) : (
                      <div
                        className="flex items-center rounded-lg overflow-hidden"
                        style={{ background: "rgba(217,119,6,0.12)", border: "1px solid rgba(217,119,6,0.35)" }}
                      >
                        <button onClick={() => onDec(reco.item.id)} className="w-7 h-7 flex items-center justify-center text-amber-400 active:scale-75 transition-transform">
                          <Minus className="w-2.5 h-2.5" strokeWidth={2.5} />
                        </button>
                        <span className="text-[11px] font-black text-amber-300 min-w-[16px] text-center select-none tabular-nums">
                          {qty}
                        </span>
                        <button onClick={() => onInc(reco.item.id)} className="w-7 h-7 flex items-center justify-center text-amber-400 active:scale-75 transition-transform">
                          <Plus className="w-2.5 h-2.5" strokeWidth={2.5} />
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

function HeroBanner() {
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

      {/* Gold shimmer line at top */}
      <div
        className="absolute inset-x-0 top-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(251,191,36,0.60) 35%, rgba(251,191,36,0.85) 50%, rgba(251,191,36,0.60) 65%, transparent)",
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
              background: "linear-gradient(90deg, rgba(120,53,15,0.90), rgba(217,119,6,0.80))",
              border:     "1px solid rgba(251,191,36,0.30)",
            }}
          >
            <span className="text-[9px] font-black uppercase tracking-[0.22em] text-amber-200">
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

// ── MenuItemCard ──────────────────────────────────────────────────────────────

function MenuItemCard({
  item,
  qty,
  index,
  onAddQty,
  onInc,
  onDec,
  onDetailOpen,
}: {
  item:         MenuItem;
  qty:          number;
  index:        number;
  onAddQty:     (qty: number) => void;
  onInc:        () => void;
  onDec:        () => void;
  onDetailOpen: () => void;
}) {
  const unavailable = !item.isAvailable;
  const [localQty, setLocalQty] = useState(1);
  const [prevQty,  setPrevQty]  = useState(qty);

  if (prevQty !== qty) {
    setPrevQty(qty);
    if (qty === 0) setLocalQty(1);
  }

  const inCart = qty > 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 28, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{
        delay:    Math.min(index, 6) * 0.04,
        duration: 0.42,
        ease:     [0.22, 1, 0.36, 1],
      }}
      className="relative w-full cursor-pointer group"
      onClick={onDetailOpen}
    >
      {/* Card */}
      <div
        className="relative w-full overflow-hidden flex flex-col h-full"
        style={{
          borderRadius: 18,
          background:   "linear-gradient(170deg, rgba(18,13,8,0.99) 0%, rgba(8,6,4,0.99) 100%)",
          border:       inCart
            ? "1px solid rgba(217,119,6,0.42)"
            : "1px solid rgba(255,255,255,0.07)",
          boxShadow:    inCart
            ? "0 0 0 1px rgba(180,83,9,0.12), 0 8px 32px rgba(0,0,0,0.55)"
            : "0 4px 18px rgba(0,0,0,0.45)",
          transition:   "border-color 0.25s ease, box-shadow 0.25s ease",
        }}
      >
        {/* ── Image (portrait 3:4) ────────────────────────────────────── */}
        <div className="relative w-full flex-shrink-0 overflow-hidden" style={{ aspectRatio: "3/4" }}>
          {item.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.imageUrl}
              alt={item.name}
              className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04] ${unavailable ? "opacity-30" : ""}`}
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center"
              style={{ background: "rgba(255,255,255,0.02)" }}
            >
              <ImageIcon className="w-8 h-8" style={{ color: "rgba(217,119,6,0.22)" }} strokeWidth={1.5} />
            </div>
          )}

          {/* Deep gradient — fades to near-black at bottom */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.0) 35%, rgba(0,0,0,0.92) 100%)" }}
          />

          {/* Unavailable overlay */}
          {unavailable && (
            <div className="absolute inset-0 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.52)" }}>
              <span
                className="text-[8px] font-black tracking-[0.18em] uppercase px-2.5 py-1 rounded-full"
                style={{
                  background: "rgba(0,0,0,0.72)",
                  border:     "1px solid rgba(255,255,255,0.10)",
                  color:      "rgba(255,255,255,0.45)",
                }}
              >
                Unavailable
              </span>
            </div>
          )}

          {/* AI tag — top left */}
          {item.aiTags[0] && !unavailable && (
            <div
              className="absolute top-2 left-2 px-1.5 py-0.5 rounded-full"
              style={{
                background: "rgba(100,42,10,0.92)",
                border:     "1px solid rgba(251,191,36,0.24)",
              }}
            >
              <span className="text-[7.5px] font-bold text-amber-300 leading-none tracking-wide">
                {item.aiTags[0]}
              </span>
            </div>
          )}

          {/* Price + time — overlaid on image bottom */}
          <div className="absolute bottom-0 inset-x-0 px-2.5 pb-2.5 flex items-end justify-between pointer-events-none">
            <span
              className="text-[14px] font-black tabular-nums leading-none"
              style={{ color: "#fbbf24", textShadow: "0 1px 8px rgba(0,0,0,0.90)" }}
            >
              {lkr(item.price)}
            </span>
            <div className="flex items-center gap-0.5">
              <Clock className="w-2.5 h-2.5" style={{ color: "rgba(255,255,255,0.40)" }} strokeWidth={2} />
              <span
                className="text-[9px] font-medium"
                style={{ color: "rgba(255,255,255,0.40)", textShadow: "0 1px 4px rgba(0,0,0,0.80)" }}
              >
                ~{item.estimatedPrepTime}m
              </span>
            </div>
          </div>
        </div>

        {/* ── Card body ───────────────────────────────────────────────── */}
        <div className="flex flex-col flex-1 w-full px-2.5 pt-2 pb-2.5 gap-2">
          {/* Name */}
          <h3
            className="text-[11px] sm:text-[12px] font-bold leading-snug line-clamp-2 flex-1"
            style={{ color: "rgba(255,255,255,0.88)" }}
          >
            {item.name}
          </h3>

          {/* Add / qty control */}
          <div onClick={(e) => e.stopPropagation()}>
            {qty === 0 ? (
              <div className="space-y-1.5">
                {/* Pre-cart qty stepper */}
                <div
                  className="flex items-center rounded-xl overflow-hidden"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border:     "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  <button
                    onClick={() => setLocalQty((q) => Math.max(1, q - 1))}
                    disabled={localQty <= 1}
                    className="flex-1 py-1.5 flex items-center justify-center active:scale-90 transition-transform disabled:opacity-20"
                    style={{ color: "rgba(255,255,255,0.45)" }}
                  >
                    <Minus className="w-3 h-3" strokeWidth={2.5} />
                  </button>
                  <span
                    className="text-[12px] font-black px-2 select-none tabular-nums"
                    style={{ color: "rgba(255,255,255,0.85)" }}
                  >
                    {localQty}
                  </span>
                  <button
                    onClick={() => setLocalQty((q) => q + 1)}
                    className="flex-1 py-1.5 flex items-center justify-center active:scale-90 transition-transform"
                    style={{ color: "rgba(255,255,255,0.45)" }}
                  >
                    <Plus className="w-3 h-3" strokeWidth={2.5} />
                  </button>
                </div>
                {/* Add to Cart button */}
                <button
                  disabled={unavailable}
                  onClick={() => onAddQty(localQty)}
                  className="w-full flex items-center justify-center gap-1 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-black tracking-wide text-white active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed transition-transform"
                  style={{ background: "linear-gradient(135deg, #78350f 0%, #b45309 45%, #d97706 100%)" }}
                >
                  <Plus className="w-2.5 h-2.5" strokeWidth={2.5} />
                  {localQty > 1 ? `Add ${localQty}` : "Add to Cart"}
                </button>
              </div>
            ) : (
              <div
                className="flex items-center rounded-xl overflow-hidden"
                style={{
                  background: "rgba(217,119,6,0.12)",
                  border:     "1px solid rgba(217,119,6,0.35)",
                }}
              >
                <button
                  onClick={onDec}
                  className="flex-1 py-2 flex items-center justify-center text-amber-400 active:scale-90 transition-transform"
                >
                  <Minus className="w-3 h-3" strokeWidth={2.5} />
                </button>
                <span className="text-[13px] font-black px-2 select-none text-amber-300 tabular-nums">
                  {qty}
                </span>
                <button
                  onClick={onInc}
                  className="flex-1 py-2 flex items-center justify-center text-amber-400 active:scale-90 transition-transform"
                >
                  <Plus className="w-3 h-3" strokeWidth={2.5} />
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

function UpsellStrip({
  suggestions,
  menuItems,
  onAdd,
  onDismiss,
}: {
  suggestions: { id: number; reason: string }[];
  menuItems:   MenuItem[];
  onAdd:       (item: MenuItem) => void;
  onDismiss:   () => void;
}) {
  const resolved = suggestions
    .map((s) => ({ ...s, item: menuItems.find((i) => i.id === s.id) }))
    .filter((s): s is typeof s & { item: MenuItem } => !!s.item);

  if (resolved.length === 0) return null;

  return (
    <motion.div
      className="fixed bottom-0 inset-x-0 z-40"
      initial={{ y: 120, opacity: 0 }}
      animate={{ y: 0,   opacity: 1 }}
      exit={{    y: 120, opacity: 0 }}
      transition={{ type: "spring", stiffness: 400, damping: 38 }}
    >
      {/* Upward shadow so it floats over the menu */}
      <div
        className="absolute inset-x-0 bottom-0 h-44 pointer-events-none"
        style={{ background: "linear-gradient(to top, rgba(4,3,2,0.97) 0%, transparent 100%)" }}
      />

      <div className="relative px-4 pb-6 max-w-lg mx-auto">
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            background:     "rgba(18,12,5,0.98)",
            border:         "1px solid rgba(217,119,6,0.25)",
            backdropFilter: "blur(20px)",
            boxShadow:      "0 -8px 40px rgba(0,0,0,0.60), 0 0 0 1px rgba(180,83,9,0.08)",
          }}
        >
          {/* Header */}
          <div className="flex items-center gap-2 px-4 pt-3 pb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" strokeWidth={2} />
            <span
              className="text-[10px] font-black uppercase tracking-[0.18em]"
              style={{ color: "rgba(251,191,36,0.65)" }}
            >
              Pairs well with your order
            </span>
            <span
              className="text-[7px] font-black text-black px-1.5 py-0.5 rounded-full"
              style={{ background: "linear-gradient(90deg, #d97706, #fbbf24)" }}
            >
              AI
            </span>
            <button
              onClick={onDismiss}
              className="ml-auto w-6 h-6 flex items-center justify-center rounded-full active:scale-90 transition-transform"
              style={{ background: "rgba(255,255,255,0.06)" }}
              aria-label="Dismiss"
            >
              <X className="w-3 h-3" style={{ color: "rgba(255,255,255,0.35)" }} strokeWidth={2.5} />
            </button>
          </div>

          {/* Cards */}
          <div className="px-3 pb-3 flex gap-2">
            {resolved.map((s, i) => (
              <motion.div
                key={s.id}
                className="flex-1 flex items-center gap-2.5 rounded-xl p-2"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border:     "1px solid rgba(255,255,255,0.07)",
                }}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07, duration: 0.28, ease: "easeOut" }}
              >
                {/* Thumbnail */}
                <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0">
                  {s.item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.item.imageUrl}
                      alt={s.item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center"
                      style={{ background: "rgba(255,255,255,0.03)" }}
                    >
                      <ImageIcon className="w-4 h-4" style={{ color: "rgba(217,119,6,0.22)" }} strokeWidth={1.5} />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold leading-tight truncate" style={{ color: "rgba(255,255,255,0.90)" }}>
                    {s.item.name}
                  </p>
                  <p className="text-[9px] leading-snug mt-0.5 line-clamp-2" style={{ color: "rgba(251,191,36,0.60)" }}>
                    {s.reason}
                  </p>
                  <p className="text-[12px] font-black tabular-nums mt-0.5" style={{ color: "#fbbf24" }}>
                    {lkr(s.item.price)}
                  </p>
                </div>

                {/* Add button */}
                <button
                  onClick={() => onAdd(s.item)}
                  className="w-9 h-9 flex-shrink-0 flex items-center justify-center rounded-xl active:scale-90 transition-transform"
                  style={{ background: "linear-gradient(135deg, #78350f, #b45309 50%, #d97706)" }}
                >
                  <Plus className="w-4 h-4 text-white" strokeWidth={2.5} />
                </button>
              </motion.div>
            ))}
          </div>
        </div>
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
  const { setTableContext, setGuestContext, setNotes, setSessionId, resetOrder } = useCartStore();

  // ── Group order — real-time shared cart across table members ──────────────
  const {
    members, groupCart, groupEntries, isConnected: groupConnected,
    groupOrderingBy, broadcastOrderPlacing,
    addGroupItem, decrementGroupItem, removeGroupItem, clearGroupCart,
    broadcastOrderConfirmed, broadcastItemsAdded, broadcastItemCancelled,
    callWaiter, waiterComing,
    nicknameTaken, nicknameTakenMessage, retryNickname,
  } = useGroupOrder(session?.tableNumber ?? "", session?.nickname ?? "");

  const [callCooldown, setCallCooldown] = useState(false);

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
  }, []);

  // Redirect to scan if no session
  useEffect(() => {
    if (!session) router.replace("/scan");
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

  // Real-time sync — listen for manager mutations and expose socket for orders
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

  // Group cart drives the badge total and per-card qty
  const totalQty = groupEntries.reduce((s, e) => s + e.qty, 0);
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
      className="min-h-screen pb-16"
      style={{ backgroundColor: "#0a0908" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Subtle grain texture */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
          opacity: 0.035,
        }}
      />

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 overflow-hidden">
        {/* Dark glass backdrop */}
        <div
          className="absolute inset-0"
          style={{
            background:           "rgba(7,6,5,0.95)",
            backdropFilter:       "blur(28px)",
            WebkitBackdropFilter: "blur(28px)",
          }}
        />

        {/* Ambient top glow */}
        <div
          className="absolute inset-x-0 top-0 h-24 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 70% 100% at 50% -10%, rgba(180,110,0,0.14) 0%, transparent 100%)",
          }}
        />

        <div className="relative flex items-center justify-between px-5 py-4 max-w-5xl mx-auto">

          {/* Brand */}
          <div className="flex items-center gap-3">
            {/* Logo with gold gradient ring */}
            <div
              className="flex-shrink-0 rounded-full p-[1.5px]"
              style={{
                background:
                  "linear-gradient(135deg, rgba(217,119,6,0.80), rgba(251,191,36,0.50), rgba(180,83,9,0.30))",
              }}
            >
              <div
                className="w-11 h-11 rounded-full overflow-hidden flex items-center justify-center"
                style={{ background: "#0a0908" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/aura-logo.png"
                  alt="Aura"
                  className="w-full h-full object-contain"
                  style={{ mixBlendMode: "screen" }}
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
                    color:         "rgba(255,255,255,0.95)",
                  }}
                >
                  Aura
                </span>
                <span
                  className="font-bold uppercase"
                  style={{
                    fontSize:      "7px",
                    letterSpacing: "0.24em",
                    color:         "rgba(217,119,6,0.65)",
                  }}
                >
                  Luxury Dining
                </span>
              </div>

              {/* Table · nickname */}
              <div className="flex items-center gap-1.5 mt-1">
                <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.28)", fontWeight: 500 }}>
                  Table {session.tableNumber}
                </span>
                <span style={{ fontSize: "7px", color: "rgba(217,119,6,0.45)" }}>◆</span>
                <span style={{ fontSize: "10px", color: "rgba(217,119,6,0.85)", fontWeight: 600 }}>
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

          {/* Call waiter button */}
          <button
            onClick={() => {
              if (callCooldown) return;
              callWaiter();
              setCallCooldown(true);
              setTimeout(() => setCallCooldown(false), 30_000);
            }}
            disabled={callCooldown}
            className="relative flex items-center justify-center transition-all duration-200 active:scale-95 disabled:opacity-50"
            style={{
              width:        44,
              height:       44,
              borderRadius: 14,
              background:   callCooldown
                ? "rgba(52,211,153,0.10)"
                : "rgba(255,255,255,0.05)",
              border: callCooldown
                ? "1px solid rgba(52,211,153,0.35)"
                : "1px solid rgba(255,255,255,0.08)",
            }}
            aria-label="Call waiter"
          >
            <BellRing
              style={{
                width:  18,
                height: 18,
                color:  callCooldown ? "rgba(52,211,153,0.85)" : "rgba(255,255,255,0.38)",
              }}
              strokeWidth={2}
              className={callCooldown ? "animate-bounce" : ""}
            />
          </button>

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
                ? "linear-gradient(135deg, rgba(146,64,14,0.28), rgba(217,119,6,0.18))"
                : "rgba(255,255,255,0.05)",
              border: totalQty > 0
                ? "1px solid rgba(217,119,6,0.50)"
                : "1px solid rgba(255,255,255,0.08)",
              boxShadow: totalQty > 0 ? "0 0 20px rgba(180,83,9,0.30)" : "none",
            }}
            aria-label="Open cart"
          >
            <ShoppingCart
              style={{
                width:  18,
                height: 18,
                color:  totalQty > 0 ? "rgba(251,191,36,0.95)" : "rgba(255,255,255,0.38)",
              }}
              strokeWidth={2}
            />
            {totalQty > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full text-[10px] font-black flex items-center justify-center text-white leading-none"
                style={{
                  background: "linear-gradient(135deg, #92400e, #d97706)",
                  boxShadow:  "0 2px 8px rgba(180,83,9,0.55)",
                }}
              >
                {totalQty > 99 ? "99+" : totalQty}
              </span>
            )}
          </button>
        </div>

        {/* Gold gradient bottom rule */}
        <div
          className="absolute bottom-0 inset-x-0 h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(217,119,6,0.30) 15%, rgba(251,191,36,0.60) 50%, rgba(217,119,6,0.30) 85%, transparent 100%)",
          }}
        />
      </header>

      <motion.div
        className="relative z-10 max-w-5xl mx-auto pt-4 space-y-5"
        initial={{ y: 28, filter: "blur(8px)" }}
        animate={{ y: 0,  filter: "blur(0px)" }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >

        {/* ── Hero Banner ────────────────────────────────────────────────── */}
        <div className="px-3 sm:px-4">
          <HeroBanner />
        </div>

        {/* ── AI Recommendations ─────────────────────────────────────────── */}
        {!loading && (
          recoLoading ? (
            // Skeleton while Gemini thinks
            <section className="px-4">
              <div className="flex items-center gap-2 mb-2.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500/40 animate-pulse" strokeWidth={2} />
                <div className="h-2.5 w-36 rounded-full bg-white/10 animate-pulse" />
                <div className="h-4 w-5 rounded-full bg-amber-500/20 animate-pulse" />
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
            />
          )
        )}

        {/* ── Category Tabs ──────────────────────────────────────────────── */}
        <div
          className="sticky top-[81px] z-20 py-2.5 px-4"
          style={{
            background:           "rgba(8,7,5,0.97)",
            backdropFilter:       "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            borderBottom:         "1px solid rgba(255,255,255,0.04)",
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
                    background:   active ? "transparent" : "rgba(255,255,255,0.04)",
                    border:       active ? "1px solid rgba(217,119,6,0.40)" : "1px solid rgba(255,255,255,0.06)",
                    color:        active ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.35)",
                    boxShadow:    active ? "0 0 18px rgba(180,83,9,0.28), 0 2px 8px rgba(0,0,0,0.30)" : "none",
                  }}
                >
                  {active && (
                    <motion.div
                      className="absolute inset-0"
                      layoutId="cat-pill"
                      style={{
                        borderRadius: 999,
                        background:   "linear-gradient(135deg, rgba(120,53,15,0.60), rgba(180,83,9,0.45))",
                      }}
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="relative text-[13px] leading-none">{cat.icon}</span>
                  <span className="relative tracking-wide">{cat.label}</span>
                  <span
                    className="relative text-[9px] font-black px-1.5 py-px min-w-[18px] text-center"
                    style={{
                      borderRadius: 999,
                      background:   active ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.05)",
                      color:        active ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0.22)",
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
              <Loader2 className="w-9 h-9 text-amber-500 animate-spin" strokeWidth={2} />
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
                    onAddQty={(n) => addGroupItem(item, n)}
                    onInc={() => addGroupItem(item, 1)}
                    onDec={() => decrementGroupItem(item.id)}
                    onDetailOpen={() => setSelectedItem(item)}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* ── Cart modal ────────────────────────────────────────────────────── */}
      <CartModal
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
          // If the cart's already open, the payer's payment already flipped
          // orderStatus to "paid" and PaidScreen (with its own Download button)
          // is already visible — a prompt on top of it would be redundant.
          if (!cartOpen) setBillPaidPrompt({ payerNickname });
        }}
        autoDownloadReceipt={autoDownloadReceipt}
        onAutoDownloadHandled={() => setAutoDownloadReceipt(false)}
      />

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
          <UpsellStrip
            key="upsell"
            suggestions={visibleUpsells}
            menuItems={items}
            onAdd={(item) => { addGroupItem(item, 1); setUpsellVisible(false); }}
            onDismiss={() => setUpsellVisible(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedItem && (
          <MenuItemDetailModal
            item={selectedItem}
            onClose={() => setSelectedItem(null)}
            onAdd={(item, qty, notes) => {
              addGroupItem(item, qty);
              setNotes(item.id, notes);
              setSelectedItem(null);
            }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
