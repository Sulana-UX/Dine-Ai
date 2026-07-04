"use client";

import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChefHat, LayoutGrid, BarChart2, User as UserIcon,
  Moon, Sun, Wifi, WifiOff, Clock, Flame, Snowflake, Cake,
  LogOut, X, UtensilsCrossed,
} from "lucide-react";
import { useRouter } from "next/navigation";
import type { KDSView, ChefProfile, KitchenSection } from "./kds.types";

// ── Config ─────────────────────────────────────────────────────────────────────

const SECTION_STYLE: Record<KitchenSection, { bg: string; text: string }> = {
  HOT:    { bg: "bg-red-100",    text: "text-red-700"    },
  COLD:   { bg: "bg-sky-100",    text: "text-sky-700"    },
  PASTRY: { bg: "bg-violet-100", text: "text-violet-700" },
  ALL:    { bg: "bg-slate-100",  text: "text-slate-700"  },
};

const SECTION_ICON: Record<KitchenSection, React.ElementType> = {
  HOT:    Flame,
  COLD:   Snowflake,
  PASTRY: Cake,
  ALL:    ChefHat,
};

// ── MacBook-folder spring transitions ──────────────────────────────────────────

const SLIDE_IN = {
  type:       "spring" as const,
  stiffness:  380,
  damping:    36,
  mass:       0.85,
  restDelta:  0.001,
};

const SLIDE_OUT = {
  type:       "spring" as const,
  stiffness:  420,
  damping:    44,
  mass:       0.85,
};

// ── Child stagger: items cascade in after the panel arrives ───────────────────

const ITEM_VARIANTS = {
  open:   { opacity: 1, y: 0,  transition: { type: "spring" as const, stiffness: 300, damping: 28 } },
  closed: { opacity: 0, y: 12, transition: { duration: 0.1 } },
};

// ── Props ──────────────────────────────────────────────────────────────────────

interface KDSSidebarProps {
  isOpen:         boolean;
  onClose:        () => void;
  chef:           ChefProfile;
  view:           KDSView;
  onViewChange:   (v: KDSView) => void;
  isOnBreak:      boolean;
  onToggleBreak:  () => void;
  activeCount:    number;
  bumpedToday:    number;
  isConnected:    boolean;
  shiftDuration:  string;
}

// ── KDSSidebar ─────────────────────────────────────────────────────────────────

export default function KDSSidebar({
  isOpen, onClose,
  chef, view, onViewChange,
  isOnBreak, onToggleBreak,
  activeCount, bumpedToday, isConnected, shiftDuration,
}: KDSSidebarProps) {
  const router   = useRouter();
  const sStyle   = SECTION_STYLE[chef.section];
  const SIcon    = SECTION_ICON[chef.section];
  const sLabel   = chef.section === "ALL" ? "Head Chef" : `${chef.section} Station`;

  const NAV: { id: KDSView; label: string; icon: React.ElementType }[] = [
    { id: "orders",  label: "Active Orders",     icon: LayoutGrid       },
    { id: "stats",   label: "Performance Stats", icon: BarChart2        },
    { id: "menu",    label: "Menu Availability", icon: UtensilsCrossed  },
    { id: "profile", label: "My Profile",        icon: UserIcon         },
  ];

  function handleNav(v: KDSView) {
    onViewChange(v);
    onClose();
  }

  async function handleSignOut() {
    try {
      await fetch("/api/v1/auth/logout", { method: "POST", credentials: "include" });
    } catch (_) {}
    router.push("/login");
  }

  return (
    <>
      {/* ── Dark overlay / backdrop ───────────────────────────────────────── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="kds-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{   opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="fixed inset-0 z-40"
            style={{
              background:           "rgba(0,0,0,0.42)",
              backdropFilter:       "blur(3px)",
              WebkitBackdropFilter: "blur(3px)",
            }}
            onClick={onClose}
            aria-hidden
          />
        )}
      </AnimatePresence>

      {/* ── Sliding drawer ────────────────────────────────────────────────── */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            key="kds-drawer"
            initial={{ x: "-100%", opacity: 0.96 }}
            animate={{ x: 0, opacity: 1, transition: SLIDE_IN }}
            exit={{   x: "-100%", opacity: 0.96, transition: SLIDE_OUT }}
            className="fixed top-0 left-0 bottom-0 z-50 w-[280px] flex flex-col"
            style={{
              borderRadius:  "0 28px 28px 0",
              background:    "#ffffff",
              boxShadow:     "6px 0 40px rgba(0,0,0,0.16), 0 0 0 0.5px rgba(0,0,0,0.05)",
              fontFamily:    "-apple-system, 'SF Pro Display', 'Inter', system-ui, sans-serif",
              overflow:      "hidden",
            }}
          >
            {/* Stagger wrapper — children animate in after panel arrives */}
            <motion.div
              className="flex flex-col flex-1 min-h-0"
              initial="closed"
              animate="open"
              exit="closed"
              variants={{ open: { transition: { staggerChildren: 0.055, delayChildren: 0.12 } }, closed: {} }}
            >

              {/* ── Close button (absolute) ─────────────────────────────── */}
              <motion.button
                onClick={onClose}
                whileTap={{ scale: 0.86 }}
                aria-label="Close menu"
                className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition-colors"
              >
                <X className="w-3.5 h-3.5 text-slate-500" strokeWidth={2.5} />
              </motion.button>

              {/* ── Brand ──────────────────────────────────────────────── */}
              <motion.div
                variants={ITEM_VARIANTS}
                className="px-5 pt-5 pb-4 border-b border-slate-100"
              >
                <div className="flex items-center gap-3">
                  <Image
                    src="/aura-logo.png"
                    alt="Aura"
                    width={140}
                    height={52}
                    className="h-[52px] w-auto object-contain select-none flex-shrink-0"
                    priority
                  />
                  <p
                    className="select-none leading-[1.15]"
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
              </motion.div>

              {/* ── Chef profile card ───────────────────────────────────── */}
              <motion.div
                variants={ITEM_VARIANTS}
                className="px-4 py-3.5 border-b border-slate-100"
              >
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{
                        background: "linear-gradient(135deg, #f97316, #ea580c)",
                        boxShadow:  "0 4px 12px rgba(249,115,22,0.30)",
                      }}
                    >
                      <span className="text-white text-[12px] font-black">{chef.initials}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-black text-slate-800 truncate leading-tight">
                        {chef.name}
                      </p>
                      <div className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${sStyle.bg} ${sStyle.text}`}>
                        <SIcon className="w-2.5 h-2.5" strokeWidth={2.5} />
                        {sLabel}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <Clock className="w-3 h-3 text-slate-400" strokeWidth={2} />
                    <span className="text-[11px] text-slate-400 font-medium">Shift {shiftDuration}</span>
                  </div>
                </div>
              </motion.div>

              {/* ── Navigation ─────────────────────────────────────────── */}
              <motion.nav
                variants={ITEM_VARIANTS}
                className="px-3 pt-3 space-y-0.5"
              >
                {NAV.map(({ id, label, icon: Icon }) => {
                  const active = view === id;
                  return (
                    <motion.button
                      key={id}
                      onClick={() => handleNav(id)}
                      whileTap={{ scale: 0.97 }}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-left transition-colors duration-150 ${
                        active
                          ? "bg-slate-900 text-white"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-800"
                      }`}
                    >
                      <Icon
                        className="w-[15px] h-[15px] flex-shrink-0"
                        strokeWidth={active ? 2.5 : 2}
                      />
                      <span className="text-[13px] font-semibold flex-1 leading-none">{label}</span>
                      {id === "orders" && activeCount > 0 && (
                        <span className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-black flex items-center justify-center ${
                          active ? "bg-white/20 text-white" : "bg-slate-900 text-white"
                        }`}>
                          {activeCount}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </motion.nav>

              {/* ── Live mini-stats ─────────────────────────────────────── */}
              <motion.div variants={ITEM_VARIANTS} className="px-4 mt-4">
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-center">
                    <p className="text-[26px] font-black text-slate-800 leading-none tabular-nums">
                      {activeCount}
                    </p>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide mt-1">
                      Active
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-center">
                    <p className="text-[26px] font-black text-emerald-700 leading-none tabular-nums">
                      {bumpedToday}
                    </p>
                    <p className="text-[10px] text-emerald-600 font-semibold uppercase tracking-wide mt-1">
                      Bumped
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* ── Spacer ──────────────────────────────────────────────── */}
              <div className="flex-1" />

              {/* ── Break Mode toggle ───────────────────────────────────── */}
              <motion.div variants={ITEM_VARIANTS} className="px-4 pb-2">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-2 pl-1">
                  Station Control
                </p>
                <motion.button
                  onClick={onToggleBreak}
                  whileTap={{ scale: 0.97 }}
                  className={`w-full py-3.5 rounded-2xl font-black text-[12px] uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-all duration-200 ${
                    isOnBreak
                      ? "text-white shadow-[0_4px_20px_rgba(16,185,129,0.4)]"
                      : "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
                  }`}
                  style={isOnBreak ? { background: "linear-gradient(135deg, #10b981, #059669)" } : {}}
                >
                  {isOnBreak
                    ? <><Sun  className="w-4 h-4" strokeWidth={2.5} /> Resume Station</>
                    : <><Moon className="w-4 h-4" strokeWidth={2}   /> Break Mode</>
                  }
                </motion.button>
              </motion.div>

              {/* ── Divider ──────────────────────────────────────────────── */}
              <div className="mx-4 border-t border-slate-100" />

              {/* ── Sign Out ─────────────────────────────────────────────── */}
              <motion.div variants={ITEM_VARIANTS} className="px-3 pt-2 pb-3">
                <motion.button
                  onClick={handleSignOut}
                  whileTap={{ scale: 0.97 }}
                  className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-red-500 hover:bg-red-50 hover:text-red-600 active:bg-red-100 transition-colors"
                >
                  <LogOut className="w-4 h-4 flex-shrink-0" strokeWidth={2} />
                  <span className="text-[13px] font-semibold">Sign Out</span>
                </motion.button>
              </motion.div>

              {/* ── Connection indicator ─────────────────────────────────── */}
              <motion.div
                variants={ITEM_VARIANTS}
                className="px-5 pb-6 flex items-center gap-2"
              >
                <motion.div
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${isConnected ? "bg-emerald-500" : "bg-red-500"}`}
                  animate={isConnected ? { opacity: [1, 0.35, 1] } : { opacity: 1 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                />
                {isConnected
                  ? <Wifi    className="w-3.5 h-3.5 text-emerald-500" strokeWidth={2} />
                  : <WifiOff className="w-3.5 h-3.5 text-red-400"     strokeWidth={2} />
                }
                <span className={`text-[10px] font-semibold ${isConnected ? "text-emerald-600" : "text-red-400"}`}>
                  {isConnected ? "Live · Socket Active" : "Reconnecting…"}
                </span>
              </motion.div>

            </motion.div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
