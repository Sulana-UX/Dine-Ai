"use client";

import { useEffect, useRef } from "react";
import { Phone } from "lucide-react";

interface Props {
  tableNumber: string;
  onAnswer:    () => void;
}

export function IncomingCallModal({ tableNumber, onAnswer }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio("/mixkit-on-hold-ringtone-1361.wav");
    audio.loop   = true;
    audio.volume = 0.9;
    audio.play().catch(() => {});
    audioRef.current = audio;

    return () => {
      audio.pause();
      audio.currentTime = 0;
      audioRef.current  = null;
    };
  }, []);

  function handleAnswer() {
    audioRef.current?.pause();
    onAnswer();
  }

  return (
    <div
      className="fixed inset-0 z-[999] flex flex-col items-center justify-between"
      style={{
        background: "linear-gradient(180deg, #0d1117 0%, #0a0f0d 60%, #051a0e 100%)",
      }}
    >
      {/* Top label */}
      <div className="w-full flex flex-col items-center pt-16 px-6">
        <p
          className="text-[11px] font-bold tracking-[0.3em] uppercase mb-2"
          style={{ color: "rgba(52,211,153,0.70)" }}
        >
          Incoming Call
        </p>
        <p
          className="text-[13px] font-medium"
          style={{ color: "rgba(255,255,255,0.40)" }}
        >
          Customer Request
        </p>
      </div>

      {/* Center — avatar + pulse rings */}
      <div className="flex flex-col items-center gap-6">
        <div className="relative flex items-center justify-center">
          <span
            className="absolute w-40 h-40 rounded-full animate-ping"
            style={{ backgroundColor: "rgba(52,211,153,0.08)", animationDuration: "1.6s" }}
          />
          <span
            className="absolute w-32 h-32 rounded-full animate-ping"
            style={{ backgroundColor: "rgba(52,211,153,0.12)", animationDuration: "1.6s", animationDelay: "0.4s" }}
          />
          <div
            className="relative w-24 h-24 rounded-full flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, #065f46, #059669)",
              boxShadow:  "0 0 48px rgba(52,211,153,0.35), 0 0 80px rgba(52,211,153,0.12)",
            }}
          >
            <Phone className="w-10 h-10 text-white" strokeWidth={1.8} />
          </div>
        </div>

        <div className="text-center">
          <h2
            className="text-[38px] font-black tracking-tight leading-none mb-2"
            style={{ color: "rgba(255,255,255,0.95)" }}
          >
            Table {tableNumber}
          </h2>
          <p
            className="text-[14px] font-medium"
            style={{ color: "rgba(255,255,255,0.38)" }}
          >
            Calling for assistance
          </p>
        </div>
      </div>

      {/* Bottom — answer only */}
      <div className="flex flex-col items-center gap-3 pb-20">
        <button
          onClick={handleAnswer}
          className="w-20 h-20 rounded-full flex items-center justify-center transition-transform active:scale-90"
          style={{
            background: "linear-gradient(135deg, #059669, #34d399)",
            boxShadow:  "0 0 40px rgba(52,211,153,0.50), 0 8px 32px rgba(0,0,0,0.4)",
          }}
          aria-label="Answer call"
        >
          <Phone className="w-8 h-8 text-white" strokeWidth={2} />
        </button>
        <span className="text-[12px] font-semibold" style={{ color: "rgba(255,255,255,0.45)" }}>
          Answer
        </span>
      </div>
    </div>
  );
}
