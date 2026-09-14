"use client";

import { useEffect, useRef, useState } from "react";
import { Phone, PhoneCall, CheckCheck, ChevronDown, ChevronUp, Clock, User, X } from "lucide-react";
import type { CallRequest } from "../_hooks/useWaiterSocket";

interface Props {
  calls:       CallRequest[];
  onAnswer:    (tableNumber: string) => void;
  onAnswerAll: () => void;
  onDismiss?:  (tableNumber: string) => void;
}

function formatElapsed(timestamp: number, now: number): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const m = Math.floor(diffSec / 60);
  const s = diffSec % 60;
  return `${m}m ${s}s ago`;
}

export function IncomingCallModal({ calls, onAnswer, onAnswerAll, onDismiss }: Props) {
  const [minimized, setMinimized] = useState(false);
  const [now, setNow] = useState(Date.now);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Live timer tick for accurate call durations
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Audio ringtone management
  useEffect(() => {
    if (calls.length === 0) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      return;
    }

    if (!audioRef.current) {
      const audio = new Audio("/mixkit-on-hold-ringtone-1361.wav");
      audio.loop   = true;
      audio.volume = 0.85;
      audioRef.current = audio;
    }

    if (!minimized) {
      audioRef.current.volume = 0.85;
      audioRef.current.play().catch(() => {});
    } else {
      // Lower volume when minimized so it's not obtrusive while viewing orders
      audioRef.current.volume = 0.3;
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    };
  }, [calls.length, minimized]);

  if (calls.length === 0) return null;

  const isMulti = calls.length > 1;
  const singleCall = calls[0];

  /* ── Minimized Floating Pill Mode ───────────────────────────────────────── */
  if (minimized) {
    return (
      <div className="fixed bottom-24 left-0 right-0 z-[999] flex justify-center px-4 pointer-events-none transition-all duration-300">
        <div
          className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl backdrop-blur-xl border border-emerald-500/40"
          style={{
            background: "linear-gradient(135deg, rgba(6,78,59,0.95) 0%, rgba(2,44,34,0.98) 100%)",
            boxShadow: "0 12px 40px rgba(0,0,0,0.6), 0 0 24px rgba(16,185,129,0.25)",
          }}
        >
          {/* Animated Call Beacon */}
          <div className="relative flex items-center justify-center flex-shrink-0">
            <span className="absolute w-8 h-8 rounded-full bg-emerald-400/30 animate-ping" />
            <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg">
              <Phone className="w-4 h-4 text-white animate-bounce" strokeWidth={2.2} />
            </div>
          </div>

          {/* Info cluster */}
          <button
            onClick={() => setMinimized(false)}
            className="flex flex-col items-start leading-tight text-left pr-1"
          >
            <span className="text-[12px] font-black text-emerald-300 flex items-center gap-1.5">
              {isMulti ? (
                <>
                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-400/20 text-[10px] font-extrabold text-emerald-200">
                    {calls.length} CALLS
                  </span>
                  <span>Tables: {calls.map((c) => `T${c.tableNumber}`).join(", ")}</span>
                </>
              ) : (
                <span>Table {singleCall.tableNumber} is Calling</span>
              )}
            </span>
            <span className="text-[10px] font-medium text-emerald-100/60">
              {isMulti ? "Tap to view stack & respond" : `${formatElapsed(singleCall.timestamp, now)} · Tap to answer`}
            </span>
          </button>

          {/* Quick Answer Button right on the pill */}
          <button
            onClick={() => {
              if (isMulti) onAnswerAll();
              else onAnswer(singleCall.tableNumber);
            }}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 active:scale-95 text-slate-950 font-black text-[11px] transition-all shadow-md ml-1"
          >
            {isMulti ? "Answer All" : "Answer"}
          </button>

          {/* Expand Chevron */}
          <button
            onClick={() => setMinimized(false)}
            className="w-7 h-7 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white/70"
            aria-label="Expand incoming call modal"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  /* ── Fullscreen Overlay Mode ────────────────────────────────────────────── */
  return (
    <div
      className="fixed inset-0 z-[999] flex flex-col justify-between overflow-y-auto"
      style={{
        background: "linear-gradient(180deg, #09120e 0%, #051811 50%, #030f0a 100%)",
      }}
    >
      {/* ── Top Bar ──────────────────────────────────────────────────────── */}
      <div className="w-full flex items-center justify-between pt-12 sm:pt-14 px-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
          </span>
          <p
            className="text-[12px] font-black tracking-[0.25em] uppercase text-emerald-400"
          >
            {isMulti ? `${calls.length} Incoming Calls` : "Customer Calling"}
          </p>
        </div>

        <button
          onClick={() => setMinimized(true)}
          className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold text-white/50 bg-white/5 hover:bg-white/10 hover:text-white/80 transition-all border border-white/10"
        >
          <ChevronDown className="w-3.5 h-3.5" />
          Minimize
        </button>
      </div>

      {/* ── Middle Body Area ─────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-6 max-w-xl w-full mx-auto">
        {!isMulti ? (
          /* ── Single Call View (Pulsing Radar) ─────────────────────────── */
          <div className="flex flex-col items-center gap-6 my-auto text-center">
            <div className="relative flex items-center justify-center my-4">
              <span
                className="absolute w-48 h-48 rounded-full animate-ping"
                style={{ backgroundColor: "rgba(52,211,153,0.08)", animationDuration: "1.8s" }}
              />
              <span
                className="absolute w-36 h-36 rounded-full animate-ping"
                style={{ backgroundColor: "rgba(52,211,153,0.14)", animationDuration: "1.8s", animationDelay: "0.4s" }}
              />
              <div
                className="relative w-28 h-28 rounded-full flex items-center justify-center"
                style={{
                  background: "linear-gradient(135deg, #059669 0%, #10b981 100%)",
                  boxShadow:  "0 0 50px rgba(52,211,153,0.45), 0 0 90px rgba(52,211,153,0.20)",
                }}
              >
                <Phone className="w-12 h-12 text-white animate-pulse" strokeWidth={1.8} />
              </div>
            </div>

            <div>
              <h2 className="text-[44px] font-black tracking-tight leading-none text-white mb-2">
                Table {singleCall.tableNumber}
              </h2>
              {singleCall.nickname && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[13px] font-semibold mb-2">
                  <User className="w-3.5 h-3.5" />
                  {singleCall.nickname}
                </div>
              )}
              <div className="flex items-center justify-center gap-1.5 text-white/40 text-[13px] font-medium">
                <Clock className="w-3.5 h-3.5" />
                <span>Requested {formatElapsed(singleCall.timestamp, now)}</span>
              </div>
            </div>
          </div>
        ) : (
          /* ── Multi-Call Stack View (Multiple Simultaneous Tables) ─────── */
          <div className="w-full flex flex-col gap-3 my-auto">
            <div className="text-center mb-2">
              <p className="text-[13px] font-medium text-white/50">
                Multiple tables requested assistance simultaneously
              </p>
            </div>

            <div className="flex flex-col gap-2.5 max-h-[50vh] overflow-y-auto pr-1">
              {calls.map((call, idx) => (
                <div
                  key={call.id || `${call.tableNumber}-${idx}`}
                  className="flex items-center justify-between p-4 rounded-2xl border border-emerald-500/25 transition-all shadow-lg"
                  style={{
                    background: "linear-gradient(135deg, rgba(6,78,59,0.40) 0%, rgba(2,44,34,0.65) 100%)",
                    backdropFilter: "blur(12px)",
                  }}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center flex-shrink-0">
                      <PhoneCall className="w-5 h-5 text-emerald-300 animate-pulse" strokeWidth={2} />
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="text-[20px] font-black text-white leading-none">
                          Table {call.tableNumber}
                        </span>
                        {call.nickname && (
                          <span className="text-[11px] font-bold text-emerald-300/80 bg-emerald-500/20 px-2 py-0.5 rounded-md">
                            {call.nickname}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-white/45 flex items-center gap-1 mt-1">
                        <Clock className="w-3 h-3 text-emerald-400/70" />
                        {formatElapsed(call.timestamp, now)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {onDismiss && (
                      <button
                        onClick={() => onDismiss(call.tableNumber)}
                        className="p-2 rounded-xl text-white/30 hover:text-white/70 hover:bg-white/5 transition-colors"
                        title="Dismiss"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => onAnswer(call.tableNumber)}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 active:scale-95 text-slate-950 font-black text-[13px] transition-all shadow-md flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5" strokeWidth={2.5} />
                      On My Way
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Bottom Actions ───────────────────────────────────────────────── */}
      <div className="w-full flex flex-col items-center gap-3 pb-16 sm:pb-20 px-6 max-w-xl mx-auto">
        {!isMulti ? (
          <button
            onClick={() => onAnswer(singleCall.tableNumber)}
            className="w-full max-w-md py-4 rounded-2xl flex items-center justify-center gap-2 text-[16px] font-black text-slate-950 transition-transform active:scale-95 shadow-2xl"
            style={{
              background: "linear-gradient(135deg, #34d399 0%, #10b981 50%, #059669 100%)",
              boxShadow:  "0 10px 40px rgba(52,211,153,0.45), 0 0 20px rgba(16,185,129,0.3)",
            }}
          >
            <Phone className="w-5 h-5" strokeWidth={2.5} />
            On My Way — Notify Customer
          </button>
        ) : (
          <button
            onClick={onAnswerAll}
            className="w-full max-w-md py-4 rounded-2xl flex items-center justify-center gap-2 text-[16px] font-black text-slate-950 transition-transform active:scale-95 shadow-2xl"
            style={{
              background: "linear-gradient(135deg, #34d399 0%, #10b981 50%, #059669 100%)",
              boxShadow:  "0 10px 40px rgba(52,211,153,0.45), 0 0 20px rgba(16,185,129,0.3)",
            }}
          >
            <CheckCheck className="w-5 h-5" strokeWidth={2.5} />
            Answer All ({calls.length} Tables)
          </button>
        )}

        <button
          onClick={() => setMinimized(true)}
          className="text-[12px] font-medium text-white/35 hover:text-white/60 transition-colors"
        >
          Minimize & browse tables
        </button>
      </div>
    </div>
  );
}
