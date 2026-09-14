"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  LayoutGrid,
  PackageCheck,
  ClipboardList,
  UtensilsCrossed,
  UserCircle2,
  BellRing,
  PhoneCall,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { profileService, type UserProfile } from "@/app/admin/profile/_services/profile.service";

import { ThemeToggle } from "@/providers/ThemeProvider";
import type { TableData, TableStatus } from "@/types";

import { useWaiterLiveTables } from "../_hooks/useWaiterLiveTables";
import { useWaiterSocket }     from "../_hooks/useWaiterSocket";
import { waiterService }       from "../_services/waiter.service";

import { BottomNav }           from "./BottomNav";
import type { ActiveView, NavItem } from "./BottomNav";
import type { BillRequest, CallRequest } from "../_hooks/useWaiterSocket";
import { TableOverviewView }  from "./TableOverviewView";
import { RequestsView }       from "./RequestsView";
import { RequestToastBanner } from "./RequestToastBanner";
import { CompletedOrdersView } from "./CompletedOrdersView";
import { MyOrdersView }       from "./MyOrdersView";
import { MenuStatusView }     from "./MenuStatusView";
import { ProfileView }        from "./ProfileView";

// ─────────────────────────────────────────────────────────────────────────────

const STATUS_PRIORITY: Record<TableStatus, number> = {
  READY:     1,
  ORDERED:   2,
  SEATED:    3,
  PREPARING: 4,
  AVAILABLE: 5,
  PAID:      6,
};

function sortByPriority(list: TableData[]): TableData[] {
  return [...list].sort((a, b) => {
    if (a.waiterCall !== b.waiterCall) return a.waiterCall ? -1 : 1;
    const pd = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
    if (pd !== 0) return pd;
    return a.statusSince < b.statusSince ? -1 : 1;
  });
}

function useClock() {
  const [clock, setClock] = useState("");
  useEffect(() => {
    const tick = () =>
      setClock(new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return clock;
}

function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

// ─────────────────────────────────────────────────────────────────────────────

const PAGE_TITLE: Record<ActiveView, string> = {
  "table-overview": "Table Overview",
  "requests":       "Requests & Calls",
  "completed":      "Completed Orders",
  "my-orders":      "My Orders",
  "menu-status":    "Menu Status",
  "profile":        "Profile & Settings",
};

// ─────────────────────────────────────────────────────────────────────────────

export default function WaiterDashboard() {
  const clock  = useClock();
  const now    = useNow();
  const router = useRouter();

  const [profile,      setProfile]      = useState<UserProfile | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    profileService.getProfile().then(setProfile).catch(() => {});
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    function onOutsideClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, [dropdownOpen]);

  function handleLogout() {
    document.cookie = "dineai_token=; path=/; max-age=0";
    document.cookie = "dineai_role=; path=/; max-age=0";
    router.push("/login");
  }

  const avatarSrc = profile?.profilePic ?? null;
  const initials  = (profile?.name ?? "")
    .split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "W";

  const { allTables: tables, myTables, status: fetchStatus, error: fetchError, refresh, fetchOnce } = useWaiterLiveTables();

  const [activeView,     setActiveView]     = useState<ActiveView>("my-orders");
  const [callQueue,      setCallQueue]      = useState<CallRequest[]>([]);
  const [billQueue,      setBillQueue]      = useState<BillRequest[]>([]);
  const [toastDismissed, setToastDismissed] = useState(false);

  const { respondToCall, respondToBill } = useWaiterSocket({
    onRefresh: fetchOnce,
    onCall: (req) => {
      setToastDismissed(false);
      setCallQueue((prev) => {
        const idx = prev.findIndex((c) => c.tableNumber === req.tableNumber);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = {
            ...copy[idx],
            timestamp: req.timestamp,
            nickname: req.nickname ?? copy[idx].nickname,
          };
          return copy;
        }
        return [...prev, req];
      });
    },
    onBillRequest: (req) => {
      setToastDismissed(false);
      setBillQueue((q) => {
        const idx = q.findIndex((b) => b.paymentId === req.paymentId);
        if (idx >= 0) return q;
        return [...q, req];
      });
    },
  });

  // ── Actions ───────────────────────────────────────────────────────────────

  const handleAnswerCall = useCallback((tableNumber: string) => {
    respondToCall(tableNumber);
    setCallQueue((prev) => prev.filter((c) => c.tableNumber !== tableNumber));
  }, [respondToCall]);

  const handleAnswerAllCalls = useCallback(() => {
    callQueue.forEach((c) => respondToCall(c.tableNumber));
    setCallQueue([]);
  }, [callQueue, respondToCall]);

  const handleDismissCall = useCallback((tableNumber: string) => {
    setCallQueue((prev) => prev.filter((c) => c.tableNumber !== tableNumber));
  }, []);

  const handleDismissBill = useCallback((paymentId: number) => {
    setBillQueue((prev) => prev.filter((b) => b.paymentId !== paymentId));
  }, []);

  const markAsServed = useCallback(async (tableId: string) => {
    const table = tables.find((t) => t.id === tableId);
    if (!table) return;
    try { await waiterService.markServed(table.tableNumber); }
    finally { refresh(); }
  }, [tables, refresh]);

  const markItemServed = useCallback(async (itemId: number) => {
    try { await waiterService.markItemServed(itemId); }
    finally { void fetchOnce(); }
  }, [fetchOnce]);

  const ackWaiterCall = useCallback((tableId?: string) => {
    if (tableId) {
      const table = tables.find((t) => t.id === tableId || String(t.tableNumber) === tableId);
      if (table) {
        const tNum = String(table.tableNumber);
        respondToCall(tNum);
        setCallQueue((prev) => prev.filter((c) => c.tableNumber !== tNum));
      }
    }
    refresh();
  }, [tables, respondToCall, refresh]);

  const requestBill = useCallback(() => { refresh(); }, [refresh]);

  const confirmCounterPayment = useCallback(async (paymentId: number, amountTendered: number) => {
    await waiterService.confirmCounterPayment(paymentId, amountTendered);
    handleDismissBill(paymentId);
    void fetchOnce();
  }, [fetchOnce, handleDismissBill]);

  // ── Computed data ─────────────────────────────────────────────────────────

  const totalPendingRequests = useMemo(() => {
    return callQueue.length + billQueue.length;
  }, [callQueue.length, billQueue.length]);

  const stats = useMemo(() => {
    const counts: Record<TableStatus, number> = { AVAILABLE: 0, SEATED: 0, ORDERED: 0, PREPARING: 0, READY: 0, PAID: 0 };
    let calls = 0;
    for (const t of tables) { counts[t.status]++; if (t.waiterCall) calls++; }
    return { ...counts, CALLS: calls };
  }, [tables]);

  const allSorted = useMemo(() => sortByPriority(tables), [tables]);

  const activeOrderTables = useMemo(
    () => sortByPriority(myTables.filter((t) => t.status !== "PAID")),
    [myTables],
  );

  const awaitingPaymentTables = useMemo(
    () => [...myTables.filter((t) => t.status === "PAID" && !t.hasPaid)].sort(
      (a, b) => b.statusSince.localeCompare(a.statusSince),
    ),
    [myTables],
  );

  // ── Nav items ─────────────────────────────────────────────────────────────

  const NAV_ITEMS: NavItem[] = useMemo(() => [
    { key: "table-overview", label: "Overview",  icon: LayoutGrid                                                    },
    { key: "requests",       label: "Requests",  icon: BellRing,     badge: totalPendingRequests                     },
    { key: "my-orders",      label: "My Orders", icon: ClipboardList, center: true                                   },
    { key: "completed",      label: "Completed", icon: PackageCheck                                                  },
    { key: "profile",        label: "Profile",   icon: UserCircle2                                                   },
  ], [totalPendingRequests]);

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors duration-300 font-poppins">
      {/* ── Luxury Sticky Header ─────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 sm:px-6 py-2.5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/60 relative"
        style={{ boxShadow: "0 4px 24px -6px rgba(15,23,42,0.06), 0 1px 2px rgba(0,0,0,0.02)" }}
      >
        {/* Ambient warm glow line along bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f97316]/35 to-transparent" />

        {/* Brand & Logo Cluster */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <div className="relative flex-shrink-0">
            <Image
              src="/aura-logo.png"
              alt="Aura"
              width={140}
              height={52}
              className="h-[38px] sm:h-[42px] w-auto object-contain select-none transition-transform hover:scale-105"
              priority
            />
          </div>
          <div className="w-px h-6 bg-slate-200 dark:bg-slate-700/80 flex-shrink-0" />
          <div className="flex flex-col justify-center">
            <div className="flex items-center gap-1.5">
              <span
                className="select-none leading-none text-slate-900 dark:text-white font-bold italic tracking-wide"
                style={{ fontFamily: "var(--font-cormorant),'Cormorant Garamond',Georgia,serif", fontSize: "19px" }}
              >
                Aura
              </span>
              <span className="hidden xs:inline-flex items-center px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-orange-500/20 text-[#ea580c] dark:text-orange-400 text-[8.5px] font-black uppercase tracking-wider">
                Floor
              </span>
            </div>
            <span className="text-[9.5px] font-semibold text-slate-400 dark:text-slate-500 tracking-[0.12em] uppercase">
              Staff Portal
            </span>
          </div>
        </div>

        {/* Right Actions Cluster */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {/* Live Clock & Beacon capsule */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
            <span className="relative flex h-2 w-2 flex-shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-[11px] font-bold tabular-nums text-slate-600 dark:text-slate-300 tracking-tight">
              {clock}
            </span>
          </div>

          <ThemeToggle />

          {/* Profile Capsule Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-2 p-1 sm:pr-2.5 sm:pl-1 rounded-full bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 border border-slate-200/60 dark:border-slate-700/60 transition-all duration-200 active:scale-95 shadow-sm"
            >
              {avatarSrc ? (
                <Image
                  src={avatarSrc}
                  alt="Profile"
                  width={30}
                  height={30}
                  className="w-[30px] h-[30px] rounded-full object-cover ring-2 ring-[#f97316]/30 flex-shrink-0 shadow-sm"
                  unoptimized
                />
              ) : (
                <div className="w-[30px] h-[30px] rounded-full bg-gradient-to-tr from-[#f97316] to-[#ea580c] flex items-center justify-center flex-shrink-0 shadow-[0_2px_8px_rgba(249,115,22,0.35)] ring-1 ring-white/30">
                  <span className="text-white text-[10px] font-black leading-none">{initials}</span>
                </div>
              )}
              <span className="text-[12px] font-bold text-slate-700 dark:text-slate-200 hidden md:block max-w-[90px] truncate">
                {profile?.name ?? "Waiter"}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 dark:text-slate-400 transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`}
                strokeWidth={2.5}
              />
            </button>

            {dropdownOpen && (
              <div
                className="absolute right-0 top-full mt-2.5 w-60 bg-white/95 dark:bg-slate-800/95 backdrop-blur-2xl rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.25)] z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
              >
                <div className="px-4 py-4 border-b border-slate-100 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/40">
                  <div className="flex items-center gap-3 mb-2.5">
                    {avatarSrc ? (
                      <Image
                        src={avatarSrc}
                        alt="Profile"
                        width={40}
                        height={40}
                        className="w-10 h-10 rounded-full object-cover ring-2 ring-[#f97316]/30 flex-shrink-0 shadow-md"
                        unoptimized
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#f97316] to-[#ea580c] flex items-center justify-center flex-shrink-0 shadow-[0_4px_12px_rgba(249,115,22,0.35)]">
                        <span className="text-white text-[12px] font-black leading-none">{initials}</span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100 truncate leading-tight">
                        {profile?.name ?? "Waiter"}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                        {profile?.email ?? ""}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[9px] font-extrabold tracking-[0.16em] uppercase px-2.5 py-0.5 rounded-full bg-gradient-to-r from-orange-500/15 to-amber-500/15 text-[#ea580c] dark:text-orange-400 border border-orange-500/25">
                    Floor Waiter
                  </span>
                </div>
                <div className="p-1.5">
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-[12px] font-bold text-slate-600 dark:text-slate-300 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 dark:hover:text-red-400 transition-all duration-150"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={2} />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── Scrollable content ───────────────────────────────────────────── */}
      <main className="flex-1 px-5 pt-5 pb-28">

        {/* Page heading */}
        <div className="mb-5 flex items-center justify-between">
          <h1 className="text-[17px] font-black text-slate-800 dark:text-slate-100 tracking-tight">
            {PAGE_TITLE[activeView]}
          </h1>
          {activeView === "my-orders" && (activeOrderTables.length + awaitingPaymentTables.length) > 0 && (
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
              {activeOrderTables.length} active
              {awaitingPaymentTables.length > 0 && `, ${awaitingPaymentTables.length} awaiting`}
            </span>
          )}
          {activeView === "table-overview" && fetchStatus === "ready" && (
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
              {tables.length} table{tables.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {/* ── Views ───────────────────────────────────────────────────────── */}
        {activeView === "table-overview" && (
          <TableOverviewView
            tables={allSorted}
            stats={stats}
            fetchStatus={fetchStatus}
            fetchError={fetchError}
            now={now}
            onMarkServed={markAsServed}
            onAckWaiter={ackWaiterCall}
            onRequestBill={requestBill}
            onMarkItemServed={markItemServed}
            onRefresh={refresh}
          />
        )}

        {activeView === "requests" && (
          <RequestsView
            calls={callQueue}
            bills={billQueue}
            tables={tables}
            now={now}
            onAnswerCall={handleAnswerCall}
            onAnswerAllCalls={handleAnswerAllCalls}
            onDismissCall={handleDismissCall}
            onConfirmPayment={confirmCounterPayment}
            onAcknowledgeBill={respondToBill}
            onDismissBill={handleDismissBill}
            onMarkItemServed={markItemServed}
            onMarkServed={markAsServed}
            onRefresh={refresh}
          />
        )}

        {activeView === "completed" && <CompletedOrdersView />}

        {activeView === "my-orders" && (
          <MyOrdersView
            activeTables={activeOrderTables}
            awaitingPaymentTables={awaitingPaymentTables}
            now={now}
            onMarkServed={markAsServed}
            onAckWaiter={ackWaiterCall}
            onRequestBill={requestBill}
            onMarkItemServed={markItemServed}
          />
        )}

        {activeView === "menu-status" && <MenuStatusView />}

        {activeView === "profile" && <ProfileView />}

      </main>

      {/* ── Fixed bottom navigation ──────────────────────────────────────── */}
      <BottomNav active={activeView} onChange={setActiveView} items={NAV_ITEMS} />

      {/* ── Slide-in Non-Blocking Toast Alert when on other views ────────── */}
      {activeView !== "requests" && !toastDismissed && (callQueue.length > 0 || billQueue.length > 0) && (
        <RequestToastBanner
          latestCall={callQueue[callQueue.length - 1] ?? null}
          latestBill={billQueue[billQueue.length - 1] ?? null}
          totalPending={callQueue.length + billQueue.length}
          onOpenRequests={() => setActiveView("requests")}
          onAnswerCall={handleAnswerCall}
          onDismiss={() => setToastDismissed(true)}
        />
      )}
    </div>
  );
}
