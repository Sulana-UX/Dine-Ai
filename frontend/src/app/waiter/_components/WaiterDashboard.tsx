"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LayoutGrid, PackageCheck, ClipboardList, UtensilsCrossed, UserCircle2, LogOut, ChevronDown } from "lucide-react";
import { profileService, type UserProfile } from "@/app/admin/profile/_services/profile.service";

import { ThemeToggle } from "@/providers/ThemeProvider";
import type { TableData, TableStatus } from "@/types";

import { useWaiterLiveTables } from "../_hooks/useWaiterLiveTables";
import { useWaiterSocket }     from "../_hooks/useWaiterSocket";
import { waiterService }       from "../_services/waiter.service";

import { BottomNav }           from "./BottomNav";
import { IncomingCallModal }   from "./IncomingCallModal";
import { BillRequestModal }    from "./BillRequestModal";
import type { ActiveView, NavItem } from "./BottomNav";
import type { BillRequest }    from "../_hooks/useWaiterSocket";
import { TableOverviewView }  from "./TableOverviewView";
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

  const [activeView,    setActiveView]    = useState<ActiveView>("my-orders");
  const [incomingCall,  setIncomingCall]  = useState<string | null>(null);
  const [billQueue,     setBillQueue]     = useState<BillRequest[]>([]);

  const { respondToCall, respondToBill } = useWaiterSocket({
    onRefresh:      fetchOnce,
    onCall:         (tableNumber) => setIncomingCall(tableNumber),
    onBillRequest:  (req) => setBillQueue((q) => [...q, req]),
  });

  // ── Actions ───────────────────────────────────────────────────────────────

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

  const ackWaiterCall  = useCallback(() => { refresh(); }, [refresh]);
  const requestBill    = useCallback(() => { refresh(); }, [refresh]);

  const confirmCounterPayment = useCallback(async (paymentId: number, amountTendered: number) => {
    await waiterService.confirmCounterPayment(paymentId, amountTendered);
    void fetchOnce();
  }, [fetchOnce]);

  // ── Computed data ─────────────────────────────────────────────────────────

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
    { key: "completed",      label: "Completed", icon: PackageCheck                                                  },
    { key: "my-orders",      label: "My Orders", icon: ClipboardList, center: true                                   },
    { key: "menu-status",    label: "Menu",      icon: UtensilsCrossed                                               },
    { key: "profile",        label: "Profile",   icon: UserCircle2                                                   },
  ], []);

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div
      className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors duration-300"
      style={{ fontFamily: "-apple-system,'SF Pro Display','Inter',system-ui,sans-serif" }}
    >
      {/* ── Sticky header ───────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-20 flex items-center justify-between gap-4 px-5 py-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-100/80 dark:border-slate-800/80 relative"
        style={{ boxShadow: "0 2px 24px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)" }}
      >
        {/* Thin orange accent line along bottom edge */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#f97316]/30 to-transparent" />

        <div className="flex items-center gap-3">
          <Image
            src="/aura-logo.png"
            alt="Aura"
            width={140}
            height={52}
            className="h-[44px] w-auto object-contain select-none flex-shrink-0"
            priority
          />
          <div className="w-px h-6 bg-slate-200/80 dark:bg-slate-700 flex-shrink-0" />
          <p
            className="select-none leading-[1.2] text-slate-800 dark:text-slate-100"
            style={{ fontFamily: "var(--font-cormorant),'Cormorant Garamond',Georgia,serif", fontSize: "19px", fontWeight: 700, fontStyle: "italic", letterSpacing: "0.04em" }}
          >
            Aura<br />Luxury Dining
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-semibold tabular-nums text-slate-400 dark:text-slate-500 tracking-[0.06em]">
            {clock}
          </span>
          <div className="w-px h-4 bg-slate-150 dark:bg-slate-700" />
          <ThemeToggle />
          <div className="w-px h-4 bg-slate-150 dark:bg-slate-700" />

          {/* ── Profile dropdown ────────────────────────────────────────── */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-2 px-2 py-1 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              {avatarSrc ? (
                <Image
                  src={avatarSrc}
                  alt="Profile"
                  width={28}
                  height={28}
                  className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-600 flex-shrink-0"
                  unoptimized
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#f97316] to-[#ea580c] flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-[10px] font-black leading-none">{initials}</span>
                </div>
              )}
              <span className="text-[12px] font-semibold text-slate-700 dark:text-slate-200 hidden sm:block max-w-[100px] truncate">
                {profile?.name ?? "Waiter"}
              </span>
              <ChevronDown
                className={`w-3 h-3 text-slate-400 dark:text-slate-500 transition-transform duration-150 ${dropdownOpen ? "rotate-180" : ""}`}
                strokeWidth={2.5}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xl z-50 overflow-hidden">
                <div className="px-4 py-3.5 border-b border-slate-50 dark:border-slate-700/60">
                  <div className="flex items-center gap-3 mb-2">
                    {avatarSrc ? (
                      <Image
                        src={avatarSrc}
                        alt="Profile"
                        width={36}
                        height={36}
                        className="w-9 h-9 rounded-full object-cover ring-1 ring-slate-100 dark:ring-slate-700 flex-shrink-0"
                        unoptimized
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#f97316] to-[#ea580c] flex items-center justify-center flex-shrink-0 shadow-[0_2px_8px_rgba(249,115,22,0.30)]">
                        <span className="text-white text-[11px] font-black leading-none">{initials}</span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100 truncate leading-tight">
                        {profile?.name ?? "—"}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                        {profile?.email ?? ""}
                      </p>
                    </div>
                  </div>
                  <span className="text-[9px] font-black tracking-[0.18em] uppercase px-2.5 py-1 rounded-full bg-[#f97316]/10 text-[#f97316] border border-[#f97316]/20">
                    Waiter
                  </span>
                </div>
                <div className="p-2">
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-slate-500 dark:text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400 transition-all duration-150"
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

      {/* ── Incoming call overlay ────────────────────────────────────────── */}
      {incomingCall && (
        <IncomingCallModal
          tableNumber={incomingCall}
          onAnswer={() => {
            respondToCall(incomingCall);
            setIncomingCall(null);
          }}
        />
      )}

      {/* ── Counter payment request overlay ─────────────────────────────── */}
      {billQueue.length > 0 && !incomingCall && (
        <BillRequestModal
          request={billQueue[0]}
          onAcknowledge={() => respondToBill(billQueue[0].tableNumber, billQueue[0].paymentId)}
          onConfirm={confirmCounterPayment}
          onDismiss={() => setBillQueue((q) => q.slice(1))}
        />
      )}
    </div>
  );
}
