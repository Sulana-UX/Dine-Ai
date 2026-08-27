"use client";

import { useState, useEffect, useRef } from "react";
import {
  motion, AnimatePresence,
  useMotionValue, useTransform, animate,
  type MotionValue,
} from "framer-motion";
import { useSearchParams, useRouter } from "next/navigation";
import { ArrowRight, QrCode } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { setSession, getSession } from "@/lib/session";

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

// ── Invalid QR state ──────────────────────────────────────────────────────────

function InvalidQR() {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6 py-12 relative"
      style={{ backgroundColor: "#0c0b09" }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 65% 45% at 50% 25%, rgba(180,120,20,0.15) 0%, transparent 70%)",
        }}
      />
      <div className="relative text-center max-w-xs">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.10)" }}
        >
          <QrCode className="w-7 h-7" style={{ color: "rgba(255,255,255,0.30)" }} strokeWidth={1.5} />
        </div>
        <h2 className="text-[18px] font-black mb-2.5" style={{ color: "rgba(255,255,255,0.85)" }}>
          Invalid QR Code
        </h2>
        <p className="text-[12px] leading-relaxed" style={{ color: "rgba(255,255,255,0.30)" }}>
          Please scan the QR code on your table to get started.
        </p>
      </div>
    </div>
  );
}

// ── ScanClient ────────────────────────────────────────────────────────────────

export default function ScanClient() {
  const searchParams = useSearchParams();
  const router       = useRouter();

  const tableNumber = searchParams.get("table");

  // Pre-fill from an existing session so returning customers don't retype
  const [input,   setInput]   = useState(() => getSession()?.nickname ?? "");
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
    if (!tableNumber) return;
    setSession({ tableNumber, nickname: trimmed, sessionId: uuidv4() });
    setExiting(true);
    setTimeout(() => router.replace("/customer/menu"), 450);
  }

  // Must be after all hooks
  if (!tableNumber) return <InvalidQR />;

  return (
    <motion.div
      className="min-h-screen flex flex-col items-center justify-center px-6 py-12 overflow-hidden relative"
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

      {/* Logo + brand */}
      <motion.div
        className="mb-5 flex flex-col items-center gap-1"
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
          <p
            className="text-[10px] font-semibold tracking-[0.35em] uppercase"
            style={{ color: "rgba(217,119,6,0.80)" }}
          >
            Welcome to
          </p>
          <h1
            className="text-[20px] font-black tracking-[0.1em] uppercase mt-1 leading-none"
            style={{ color: "rgba(255,255,255,0.92)" }}
          >
            Aura Luxury Dining
          </h1>
        </div>
      </motion.div>

      {/* Table badge */}
      <motion.div
        className="mb-5 flex items-center gap-2 px-4 py-1.5 rounded-full"
        style={{
          background: "rgba(255,255,255,0.06)",
          border:     "1px solid rgba(255,255,255,0.12)",
        }}
        initial={{ opacity: 0, scale: 0.88 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.22, duration: 0.4, ease: "easeOut" }}
      >
        <span
          className="text-[11px] font-semibold tracking-[0.22em] uppercase"
          style={{ color: "rgba(255,255,255,0.35)" }}
        >
          Table
        </span>
        <span className="text-[14px] font-black" style={{ color: "rgba(217,119,6,0.90)" }}>
          {tableNumber}
        </span>
      </motion.div>

      {/* Glass card */}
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
          <h2
            className="text-[20px] font-black leading-snug"
            style={{ color: "rgba(255,255,255,0.92)" }}
          >
            What should we call you?
          </h2>
          <p
            className="text-[12px] mt-2.5 leading-relaxed"
            style={{ color: "rgba(255,255,255,0.35)" }}
          >
            Pick a nickname — your server will greet you by it.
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
