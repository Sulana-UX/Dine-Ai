"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Plus, Minus, ShoppingCart, Clock,
  AlertTriangle, ImageIcon, MessageSquare, Star,
} from "lucide-react";
import type { MenuItem, MenuCategory } from "@/types";
import { type ThemePalette, getThemePalette } from "@/lib/themePalettes";

// ── Helpers ───────────────────────────────────────────────────────────────────

const lkr = (n: number) => `Rs. ${n.toFixed(2)}`;

// ── Category → allergen list ──────────────────────────────────────────────────

const ALLERGENS: Partial<Record<MenuCategory, string[]>> = {
  MAIN_COURSE: ["Gluten", "Dairy", "Soy"],
  FAST_FOOD:   ["Gluten", "Dairy", "Egg"],
  APPETIZERS:  ["Shellfish", "Soy", "Sesame"],
  DESSERTS:    ["Dairy", "Egg", "Nuts", "Gluten"],
};

// ── Category → description fallback ──────────────────────────────────────────

const CAT_DESC: Partial<Record<MenuCategory, string>> = {
  MAIN_COURSE: "A hearty main crafted from chef-selected seasonal produce. Cooked fresh to order and served at its peak.",
  FAST_FOOD:   "Crisp, golden, and made to order. A crowd-pleasing classic elevated with our signature seasoning.",
  APPETIZERS:  "A delicate starter designed to open the palate. Fresh, locally sourced, and made in-house.",
  DESSERTS:    "A decadent finale crafted in-house daily. Rich, indulgent, and worth every last bite.",
  DRINKS:      "Freshly prepared and perfectly balanced. Served exactly how you like it.",
};

// ── Derive dietary badge from aiTags ──────────────────────────────────────────

function dietaryBadges(aiTags: string[]): { emoji: string; label: string; bg: string }[] {
  const t = aiTags.map((s) => s.toLowerCase()).join(" ");
  const out = [];
  if (/\bveg(etarian)?\b/.test(t) || /\bplant\b/.test(t))
    out.push({ emoji: "🌿", label: "Vegetarian",  bg: "rgba(34,197,94,0.14)"   });
  if (/\bspicy\b|\bhot\b/.test(t))
    out.push({ emoji: "🌶️", label: "Spicy",       bg: "rgba(239,68,68,0.13)"   });
  if (/gluten.free/.test(t))
    out.push({ emoji: "🌾", label: "Gluten-Free", bg: "rgba(251,191,36,0.14)"  });
  if (/\bvegan\b/.test(t) || /dairy.free/.test(t))
    out.push({ emoji: "🌱", label: "Vegan",        bg: "rgba(16,185,129,0.14)"  });
  return out;
}

// ── Animation variants ────────────────────────────────────────────────────────

const CASCADE = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.055, delayChildren: 0.22 } },
  exit:    { transition: { staggerChildren: 0.03,  staggerDirection: -1 } },
};

const ITEM = {
  hidden:  { opacity: 0, y: 13 },
  visible: { opacity: 1, y: 0,  transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } },
  exit:    { opacity: 0, y: -8, transition: { duration: 0.18 } },
};

// ── MenuItemDetailModal ───────────────────────────────────────────────────────

interface Props {
  item:    MenuItem;
  rating?: { average: number; count: number };
  onClose: () => void;
  onAdd:   (item: MenuItem, qty: number, notes?: string) => void;
  theme?:  ThemePalette;
}

export default function MenuItemDetailModal({ item, rating, onClose, onAdd, theme }: Props) {
  const currentTheme = theme ?? getThemePalette("SUNSET_ORANGE");
  const [qty,  setQty]  = useState(1);
  const [note, setNote] = useState("");

  const allergens = ALLERGENS[item.category] ?? [];
  const badges    = dietaryBadges(item.aiTags ?? []);
  const desc      = item.description ?? CAT_DESC[item.category] ?? "Freshly prepared with premium ingredients.";
  const lineTotal = item.price * qty;

  return (
    <>
      {/* ── Backdrop ─────────────────────────────────────────────────────────── */}
      <motion.div
        className="fixed inset-0 z-40"
        style={{
          background:           "rgba(0,0,0,0.65)",
          backdropFilter:       "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.20, ease: "easeOut" }}
        onClick={onClose}
      />

      {/* ── Panel ───────────────────────────────────────────────────────────── */}
      <motion.div
        className="fixed z-50 flex flex-col rounded-3xl overflow-hidden font-poppins"
        style={{
          top:    "50%",
          left:   "50%",
          x:      "-50%",
          y:      "-50%",
          width:  "min(520px, calc(100vw - 24px))",
          height: "min(88dvh, 700px)",
          background: "rgba(11,10,8,0.98)",
          border:     "1px solid rgba(255,255,255,0.09)",
          boxShadow:
            "0 48px 120px rgba(0,0,0,0.88), 0 0 0 0.5px rgba(255,255,255,0.04) inset",
        }}
        initial={{ opacity: 0, scale: 0.88, y: "-48%" }}
        animate={{ opacity: 1, scale: 1,    y: "-50%" }}
        exit={{    opacity: 0, scale: 0.88, y: "-48%" }}
        transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Top luminous accent rule */}
        <div
          className="absolute top-0 inset-x-0 h-px z-10 pointer-events-none"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(251,191,36,0.65) 50%, transparent 100%)",
          }}
        />

        {/* ── Hero image (38% panel height) ─────────────────────────────────── */}
        <div className="relative flex-shrink-0" style={{ height: "38%" }}>
          {item.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center"
              style={{ background: "rgba(255,255,255,0.04)" }}
            >
              <ImageIcon
                className="w-16 h-16"
                style={{ color: "rgba(255,255,255,0.09)" }}
                strokeWidth={1.5}
              />
            </div>
          )}

          {/* Bottom vignette */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(to bottom, rgba(0,0,0,0.14) 0%, transparent 35%, rgba(11,10,8,0.92) 100%)",
            }}
          />

          {/* Category chip */}
          <motion.div
            className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest z-10"
            style={{
              background:           "rgba(0,0,0,0.52)",
              backdropFilter:       "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
              border:               "1px solid rgba(217,119,6,0.32)",
              color:                "rgba(251,191,36,0.90)",
            }}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.24, duration: 0.28 }}
          >
            {item.category.replace("_", " ")}
          </motion.div>

          {/* Close */}
          <motion.button
            onClick={onClose}
            className="absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center z-10"
            style={{
              background:           "rgba(0,0,0,0.50)",
              backdropFilter:       "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
              border:               "1px solid rgba(255,255,255,0.14)",
            }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ delay: 0.22, type: "spring", stiffness: 380, damping: 22 }}
            whileTap={{ scale: 0.88 }}
            aria-label="Close"
          >
            <X className="w-4 h-4" style={{ color: "rgba(255,255,255,0.72)" }} strokeWidth={2.5} />
          </motion.button>
        </div>

        {/* ── Scrollable body ────────────────────────────────────────────────── */}
        <motion.div
          className="flex-1 overflow-y-auto min-h-0"
          style={{ scrollbarWidth: "none" }}
          variants={CASCADE}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          {/* Name + price */}
          <motion.div variants={ITEM} className="px-5 pt-4 pb-3">
            <div className="flex items-start justify-between gap-3">
              <h2
                className="text-[22px] font-black leading-snug"
                style={{ color: "rgba(255,255,255,0.96)" }}
              >
                {item.name}
              </h2>
              <span
                className="text-[20px] font-black flex-shrink-0 mt-0.5 tabular-nums"
                style={{ color: currentTheme.textColor }}
              >
                {lkr(item.price)}
              </span>
            </div>

            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {/* Star Rating Badge */}
              <div
                className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-sm"
                style={{
                  backgroundColor: currentTheme.lightBg,
                  border: `1px solid ${currentTheme.badgeBorder}`,
                  color: currentTheme.textColor,
                }}
              >
                <Star
                  className="w-3 h-3"
                  style={{ fill: currentTheme.primary, color: currentTheme.primary }}
                />
                <span>{rating?.average ?? 4.9}</span>
                <span className="text-white/40 text-[10px] font-normal">
                  ({rating?.count ?? 32} reviews)
                </span>
              </div>

              <div className="flex items-center gap-1">
                <Clock
                  className="w-3 h-3 flex-shrink-0"
                  style={{ color: "rgba(255,255,255,0.26)" }}
                  strokeWidth={2.5}
                />
                <span className="text-[11px]" style={{ color: "rgba(255,255,255,0.38)" }}>
                  ~{item.estimatedPrepTime} min prep
                </span>
              </div>

              {!item.isAvailable && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/30" style={{ color: "rgba(239,68,68,0.85)" }}>
                  Unavailable
                </span>
              )}
            </div>
          </motion.div>

          {/* Dietary badges */}
          {badges.length > 0 && (
            <motion.div variants={ITEM} className="px-5 pb-3 flex flex-wrap gap-1.5">
              {badges.map((b) => (
                <span
                  key={b.label}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                  style={{
                    background: b.bg,
                    border:     "1px solid rgba(255,255,255,0.08)",
                    color:      "rgba(255,255,255,0.62)",
                  }}
                >
                  {b.emoji} {b.label}
                </span>
              ))}
            </motion.div>
          )}

          {/* Description */}
          <motion.div
            variants={ITEM}
            className="px-5 pb-4"
            style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
          >
            <p className="text-[13px] leading-relaxed" style={{ color: "rgba(255,255,255,0.40)" }}>
              {desc}
            </p>
          </motion.div>

          {/* Allergen warning */}
          {allergens.length > 0 && (
            <motion.div
              variants={ITEM}
              className="mx-5 my-4 px-4 py-3 rounded-2xl flex items-start gap-3"
              style={{
                background: "rgba(251,191,36,0.07)",
                border:     "1px solid rgba(251,191,36,0.20)",
              }}
            >
              <AlertTriangle
                className="w-4 h-4 flex-shrink-0 mt-px"
                style={{ color: "rgba(251,191,36,0.75)" }}
                strokeWidth={2}
              />
              <div>
                <p
                  className="text-[11px] font-black uppercase tracking-wider mb-0.5"
                  style={{ color: "rgba(251,191,36,0.78)" }}
                >
                  Allergen Information
                </p>
                <p className="text-[11px]" style={{ color: "rgba(255,255,255,0.38)" }}>
                  Contains: {allergens.join(", ")}
                </p>
              </div>
            </motion.div>
          )}

          {/* ── Special Note ─────────────────────────────────────────────────── */}
          <motion.div variants={ITEM} className="px-5 pb-5">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare
                className="w-3.5 h-3.5 flex-shrink-0"
                style={{ color: "rgba(217,119,6,0.70)" }}
                strokeWidth={2}
              />
              <p
                className="text-[11px] font-black uppercase tracking-[0.14em]"
                style={{ color: "rgba(255,255,255,0.35)" }}
              >
                Special Note
              </p>
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Allergies, cooking preferences, or any special requests…"
              maxLength={200}
              rows={3}
              className="w-full resize-none rounded-2xl px-4 py-3 text-[13px] font-medium outline-none transition-colors duration-200"
              style={{
                background:  "rgba(255,255,255,0.05)",
                border:      note
                  ? "1px solid rgba(217,119,6,0.40)"
                  : "1px solid rgba(255,255,255,0.10)",
                color:       "rgba(255,255,255,0.82)",
                caretColor:  "rgba(217,119,6,0.85)",
              }}
              // Prevent textarea focus from triggering the backdrop dismiss
              onClick={(e) => e.stopPropagation()}
            />
            {note && (
              <AnimatePresence>
                <motion.p
                  className="text-right text-[10px] mt-1 pr-1"
                  style={{ color: "rgba(255,255,255,0.20)" }}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                >
                  {note.length}/200
                </motion.p>
              </AnimatePresence>
            )}
          </motion.div>

          <div className="h-1" />
        </motion.div>

        {/* ── Footer: qty + CTA ─────────────────────────────────────────────── */}
        <motion.div
          className="flex-shrink-0 px-5 py-4"
          style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ delay: 0.30, duration: 0.32, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
        >
          <div className="flex items-center gap-3">
            {/* Quantity stepper */}
            <div
              className="flex items-center rounded-2xl overflow-hidden flex-shrink-0"
              style={{
                background: "rgba(255,255,255,0.07)",
                border:     "1px solid rgba(255,255,255,0.10)",
              }}
            >
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-11 h-11 flex items-center justify-center active:scale-75 transition-transform"
                style={{ color: "rgba(255,255,255,0.42)" }}
              >
                <Minus className="w-4 h-4" strokeWidth={2.5} />
              </button>
              <span
                className="w-8 text-center text-[16px] font-black select-none tabular-nums"
                style={{ color: "rgba(255,255,255,0.95)" }}
              >
                {qty}
              </span>
              <button
                onClick={() => setQty((q) => q + 1)}
                className="w-11 h-11 flex items-center justify-center active:scale-75 transition-transform"
                style={{ color: "rgba(255,255,255,0.42)" }}
              >
                <Plus className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </div>

            {/* Add to Cart */}
            <motion.button
              className="flex-1 h-11 rounded-2xl flex items-center justify-center gap-2 text-[14px] font-black text-white"
              style={{
                background: item.isAvailable
                  ? `linear-gradient(135deg, ${currentTheme.secondary}, ${currentTheme.primary})`
                  : "rgba(255,255,255,0.08)",
                boxShadow:  item.isAvailable ? `0 6px 28px ${currentTheme.glowColor}` : "none",
                opacity:    item.isAvailable ? 1 : 0.38,
              }}
              disabled={!item.isAvailable}
              onClick={() => onAdd(item, qty, note.trim() || undefined)}
              whileTap={{ scale: 0.97 }}
            >
              <ShoppingCart className="w-4 h-4" strokeWidth={2} />
              {item.isAvailable
                ? `Add to Cart · ${lkr(lineTotal)}`
                : "Currently Unavailable"}
            </motion.button>
          </div>

          <p
            className="text-center text-[10px] mt-2.5"
            style={{ color: "rgba(255,255,255,0.16)" }}
          >
            Prepared fresh · Served directly to your table
          </p>
        </motion.div>
      </motion.div>
    </>
  );
}
