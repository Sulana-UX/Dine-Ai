"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { GroupMember } from "@/hooks/useGroupOrder";

const PALETTE = [
  "#d97706", "#f97316", "#10b981",
  "#6366f1", "#ec4899", "#06b6d4", "#8b5cf6",
];

function colorFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return PALETTE[Math.abs(h) % PALETTE.length];
}

function initials(name: string): string {
  return name.slice(0, 2).toUpperCase();
}

interface GroupMembersBarProps {
  members:     GroupMember[];
  myNickname:  string;
  isConnected: boolean;
}

export function GroupMembersBar({ members, myNickname, isConnected }: GroupMembersBarProps) {
  if (!isConnected) return null;

  const MAX = 4;
  const visible  = members.slice(0, MAX);
  const overflow = members.length - MAX;

  return (
    <motion.div
      className="flex items-center gap-1.5"
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      {/* Live dot */}
      <span
        className="w-1.5 h-1.5 rounded-full flex-shrink-0 animate-pulse"
        style={{ background: "rgba(34,197,94,0.90)" }}
      />

      {/* Avatar stack */}
      <div className="flex -space-x-2">
        <AnimatePresence>
          {visible.map((m) => (
            <motion.div
              key={m.nickname}
              title={m.nickname}
              className="relative flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[8px] font-black text-white border-[1.5px]"
              style={{
                background:  colorFor(m.nickname),
                borderColor: "#0a0908",
                zIndex:      m.nickname === myNickname ? 10 : 1,
              }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{    scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
            >
              {initials(m.nickname)}
              {/* Green dot for self */}
              {m.nickname === myNickname && (
                <span
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-[#0a0908]"
                  style={{ background: "rgba(34,197,94,0.9)" }}
                />
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {overflow > 0 && (
          <div
            className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[8px] font-black border-[1.5px]"
            style={{
              background:  "rgba(255,255,255,0.10)",
              borderColor: "#0a0908",
              color:       "rgba(255,255,255,0.55)",
            }}
          >
            +{overflow}
          </div>
        )}
      </div>

      {/* Count label */}
      <span className="text-[9px] font-semibold" style={{ color: "rgba(255,255,255,0.30)" }}>
        {members.length === 1 ? "just you" : `${members.length} at table`}
      </span>
    </motion.div>
  );
}
