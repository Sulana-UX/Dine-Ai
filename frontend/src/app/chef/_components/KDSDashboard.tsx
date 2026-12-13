"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Loader2 } from "lucide-react";

import ProfileSettings  from "@/app/admin/profile/_components/ProfileSettings";
import { useKDSStore }  from "@/store/useKDSStore";
import { useKDSRealtime } from "@/hooks/useKDSRealtime";

import KDSHeader        from "./KDSHeader";
import KDSSidebar       from "./KDSSidebar";
import StationColumn    from "./StationColumn";
import { ageMin }       from "./OrderCard";
import PerformanceStats from "./PerformanceStats";
import MenuAvailability from "./MenuAvailability";

import type {
  KDSOrder, BatchedCard,
  ChefProfile, Station, KitchenSection, KDSView,
} from "./kds.types";

// ── Auth helpers ───────────────────────────────────────────────────────────────

function getAuthHeaders(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const match = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  const token = match ? decodeURIComponent(match[1]) : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface AuthUser {
  id:             number;
  name:           string;
  email:          string;
  role:           string;
  kitchenSection: "HOT" | "COLD" | "PASTRY" | null;
  profilePic:     string | null;
  createdAt:      string;
  currentQueueTime: number;
}

function buildChefProfile(user: AuthUser, shiftStart: Date): ChefProfile {
  const words    = user.name.trim().split(/\s+/);
  const initials = words.length >= 2
    ? (words[0][0] + words[words.length - 1][0]).toUpperCase()
    : user.name.slice(0, 2).toUpperCase();

  return {
    id:         user.id,
    name:       user.name,
    email:      user.email,
    section:    (user.kitchenSection ?? "ALL") as KitchenSection,
    initials,
    shiftStart,
  };
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const STATIONS: Station[] = ["HOT", "COLD", "PASTRY"];

const NEXT_STATUS: Record<string, string> = {
  PENDING: "COOKING", QUEUED: "COOKING", COOKING: "READY", READY: "SERVED",
};

function fmtShift(start: Date, now: number) {
  const diff = now - start.getTime();
  const h    = Math.floor(diff / 3_600_000);
  const m    = Math.floor((diff % 3_600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

// ── Inline sub-components ─────────────────────────────────────────────────────

function UrgencyLegend() {
  return (
    <div className="flex items-center gap-3 flex-wrap">
      {[
        { color: "#E2E8F0", label: "< 8 min"   },
        { color: "#FCD34D", label: "8–12 min"  },
        { color: "#F97316", label: "12–18 min" },
        { color: "#EF4444", label: "> 18 min"  },
      ].map(({ color, label }) => (
        <div key={label} className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: color }} />
          <span className="text-[10px] text-slate-400 font-medium">{label}</span>
        </div>
      ))}
    </div>
  );
}

// ── KDSDashboard ───────────────────────────────────────────────────────────────

export default function KDSDashboard() {
  // ── Auth: fetch real chef profile on mount ─────────────────────────────────
  const [chef,        setChef]        = useState<ChefProfile | null>(null);
  const [authError,   setAuthError]   = useState(false);
  const shiftStartRef                 = useRef(new Date()); // treated as immutable after mount

  useEffect(() => {
    fetch("/api/v1/auth/me", { headers: getAuthHeaders() })
      .then((r) => {
        if (!r.ok) throw new Error("Unauthorized");
        return r.json() as Promise<AuthUser>;
      })
      .then((user) => setChef(buildChefProfile(user, shiftStartRef.current)))
      .catch(() => setAuthError(true));
  }, []);

  // ── Local UI state ────────────────────────────────────────────────────────
  const [view,        setView]        = useState<KDSView>("orders");
  const [isOnBreak,   setIsOnBreak]   = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [muted,       setMuted]       = useState(() =>
    typeof window !== "undefined" && localStorage.getItem("kds:muted") === "true"
  );
  const [clock,       setClock]       = useState("");

  // ── Real-time: KDS store fed by socket ────────────────────────────────────
  const socketRef    = useKDSRealtime(chef?.id ?? null, muted);
  const liveQueue    = useKDSStore((s) => s.queue);
  const isConnected  = useKDSStore((s) => s.isConnected);
  const now = useNow();

  // Live 1-second clock
  useEffect(() => {
    const tick = () => setClock(
      new Date().toLocaleTimeString("en-US", {
        hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true,
      }),
    );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // ── orders: grouped by orderId — used only for PerformanceStats ──────────

  const orders = useMemo<KDSOrder[]>(() => {
    if (!chef) return [];
    const map = new Map<number, KDSOrder>();
    for (const item of liveQueue) {
      const station  = (item.kitchenSection ?? chef.section ?? "HOT") as Station;
      const existing = map.get(item.orderId);
      if (existing) {
        existing.items.push({ name: item.menuItemName, qty: item.quantity, notes: item.notes ?? undefined });
        if (!["READY", "SERVED"].includes(item.status)) existing.done = false;
        if (item.status !== "PENDING") existing.allPending = false;
      } else {
        map.set(item.orderId, {
          id: item.orderId, tableNum: item.tableNumber ?? "?",
          guest: item.guestNickname || undefined,
          items: [{ name: item.menuItemName, qty: item.quantity, notes: item.notes ?? undefined }],
          placedAt: new Date(item.orderPlacedAt), station, chefId: chef.id,
          done: ["READY", "SERVED"].includes(item.status), allPending: item.status === "PENDING",
        });
      }
    }
    return [...map.values()];
  }, [liveQueue, chef]);

  const bumpTimestamps  = useKDSStore((s) => s.bumpTimestamps);
  const augmentedOrders = useMemo(
    () => orders.map((o) => ({ ...o, bumpedAt: bumpTimestamps.get(o.id) })),
    [orders, bumpTimestamps],
  );

  // ── batchedCards: what the KDS actually displays ──────────────────────────
  //
  // Only PENDING items without notes are eligible for batching.
  // Once a chef taps "Start Cooking" (status → QUEUED+), that item gets its
  // own card so the chef can track and bump it independently.
  // Items with a special note always get their own card regardless of status.

  const batchedCards = useMemo<BatchedCard[]>(() => {
    if (!chef) return [];
    const map = new Map<string, BatchedCard>();

    for (const item of liveQueue) {
      const station  = (item.kitchenSection ?? chef.section ?? "HOT") as Station;

      // Batch key rules:
      //   pending::  — PENDING no-note items group here; shows "Tap to Start Cooking"
      //   cooking::  — QUEUED/COOKING no-note items stay grouped; shows "Swipe to Bump"
      //               so the chef bumps the whole cooking batch at once
      //   solo::     — items with notes, or READY/SERVED, always get their own card
      let batchKey: string;
      if (!item.notes) {
        if (item.status === "PENDING") {
          // Express items never batch with other orders — give them a per-order key so
          // they appear as individual cards pinned to the top of the queue.
          batchKey = item.isExpress
            ? `pending_express::${item.orderId}::${station}::${item.menuItemName}`
            : `pending::${station}::${item.menuItemName}`;
        } else if (item.status === "QUEUED" || item.status === "COOKING") {
          batchKey = item.isExpress
            ? `cooking_express::${item.orderId}::${station}::${item.menuItemName}`
            : `cooking::${station}::${item.menuItemName}`;
        } else {
          batchKey = `solo::${item.id}`;
        }
      } else {
        batchKey = `solo::${item.id}`;
      }

      const tableNum = item.tableNumber ?? "?";
      const isDone   = ["READY", "SERVED"].includes(item.status);

      const existing = map.get(batchKey);
      if (existing) {
        existing.totalQty += item.quantity;
        existing.itemIds.push(item.id);
        if (!existing.tables.includes(tableNum)) existing.tables.push(tableNum);
        if (!isDone) existing.done = false;
        if (item.status !== "PENDING") existing.allPending = false;
        if (item.isExpress) existing.isExpress = true;
        const t = new Date(item.orderPlacedAt);
        if (t < existing.placedAt) existing.placedAt = t; // use earliest time for urgency
      } else {
        map.set(batchKey, {
          batchKey,
          menuItemName: item.menuItemName,
          totalQty:    item.quantity,
          notes:       item.notes,
          tables:      [tableNum],
          itemIds:     [item.id],
          station,
          placedAt:    new Date(item.orderPlacedAt),
          allPending:  item.status === "PENDING",
          done:        isDone,
          isExpress:   item.isExpress,
        });
      }
    }

    return [...map.values()];
  }, [liveQueue, chef]);

  const visibleStations = useMemo<Station[]>(
    () => (chef?.section === "ALL" ? STATIONS : chef ? [chef.section as Station] : []),
    [chef],
  );

  const activeCount = useMemo(() => batchedCards.filter((b) => !b.done).length, [batchedCards]);
    // Orders waiting 18+ min — same threshold as the red card colour in OrderCard
  const lateCount = useMemo(
    () => batchedCards.filter((b) => !b.done && ageMin(b.placedAt, now) >= 18).length,
    [batchedCards, now],
  );

  // bumpedToday — fetched from DB so it survives page refreshes.
  // Re-fetches whenever bumpTimestamps gets a new reference, which only happens
  // when an order is fully completed (recordBumpIfComplete in the store).
  const [bumpedToday, setBumpedToday] = useState(0);
  useEffect(() => {
    if (!chef) return;
    fetch(`/api/v1/orders/kds/stats?chefId=${chef.id}`, { headers: getAuthHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { bumpedToday: number } | null) => { if (data) setBumpedToday(data.bumpedToday); })
      .catch(() => {});
  }, [chef?.id, bumpTimestamps]); // eslint-disable-line react-hooks/exhaustive-deps

  const shiftDuration = chef ? fmtShift(chef.shiftStart, now) : "—";

  const gridCols = visibleStations.length === 3 ? "1fr 1fr 1fr" : "1fr";

  // ── Actions ───────────────────────────────────────────────────────────────

  // Accept = chef taps card → all PENDING items in the batch move directly to COOKING (Click 1: Start Cooking)
  const acceptBatch = useCallback((batchKey: string) => {
    const batch = batchedCards.find((b) => b.batchKey === batchKey);
    if (!batch) return;
    const idSet = new Set(batch.itemIds);
    liveQueue
      .filter((i) => idSet.has(i.id) && (i.status === "PENDING" || i.status === "QUEUED"))
      .forEach((i) => {
        // Instant tactile optimistic state update
        useKDSStore.getState().updateItemStatus(i.id, "COOKING");

        // Sync via WebSocket + REST fallback
        if (socketRef.current?.connected) {
          socketRef.current.emit("item:transition", { itemId: i.id, toStatus: "COOKING" });
        }
        void fetch(`/api/v1/orders/items/${i.id}/transition`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...getAuthHeaders() },
          body: JSON.stringify({ toStatus: "COOKING" }),
        }).catch(() => {});
      });
  }, [batchedCards, liveQueue, socketRef]);

  // Bump = chef finishes cooking → moves directly to READY in 1 tap (Click 2: Ready for Waiter)
  const bumpBatch = useCallback((batchKey: string) => {
    const batch = batchedCards.find((b) => b.batchKey === batchKey);
    if (!batch) return;
    const idSet = new Set(batch.itemIds);
    liveQueue
      .filter((i) => idSet.has(i.id) && i.status !== "SERVED" && i.status !== "READY")
      .forEach((i) => {
        // Instant tactile optimistic state update (clears card immediately)
        useKDSStore.getState().updateItemStatus(i.id, "READY");

        // Sync via WebSocket + REST fallback
        if (socketRef.current?.connected) {
          socketRef.current.emit("item:transition", { itemId: i.id, toStatus: "READY" });
        }
        void fetch(`/api/v1/orders/items/${i.id}/transition`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...getAuthHeaders() },
          body: JSON.stringify({ toStatus: "READY" }),
        }).catch(() => {});
      });
  }, [batchedCards, liveQueue, socketRef]);

  // ── Loading / error states ─────────────────────────────────────────────────

  if (authError) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <p className="text-slate-500 text-sm">Session expired. Please sign in again.</p>
        <a href="/login" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold">
          Back to Login
        </a>
      </div>
    );
  }

  if (!chef) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-6 h-6 text-slate-400 animate-spin" />
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#f1f5f9] select-none font-poppins">

      {/* ── Fixed top header ──────────────────────────────────────────────── */}
      <KDSHeader
        chef={chef}
        onMenuClick={() => setSidebarOpen(true)}
        activeCount={activeCount}
                lateCount={lateCount}
        muted={muted}
        onToggleMute={() => setMuted((m) => {
          localStorage.setItem("kds:muted", String(!m));
          return !m;
        })}
        isConnected={isConnected}
        clock={clock}
      />

      {/* ── Sliding sidebar ───────────────────────────────────────────────── */}
      <KDSSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        chef={chef}
        view={view}
        onViewChange={setView}
        isOnBreak={isOnBreak}
        onToggleBreak={() => setIsOnBreak((v) => {
          const goingOnBreak = !v;
          if (goingOnBreak) {
            socketRef.current?.emit("chef:break",  { chefId: chef.id });
          } else {
            socketRef.current?.emit("chef:resume", { chefId: chef.id });
          }
          return goingOnBreak;
        })}
        activeCount={activeCount}
        bumpedToday={bumpedToday}
        isConnected={isConnected}
        shiftDuration={shiftDuration}
      />

      {/* ── Content area (below header) ───────────────────────────────────── */}
      <div className="flex-1 min-h-0 flex flex-col pt-16">

        {/* ── VIEW: Active Orders ───────────────────────────────────────── */}
        {view === "orders" && (
          <>
            {/* Sub-bar */}
            <div
              className="flex-shrink-0 flex items-center justify-between gap-4 px-4 py-2.5 bg-white border-b border-slate-100"
              style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}
            >
              <UrgencyLegend />
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400 font-medium tabular-nums">
                  {activeCount} active · {bumpedToday} bumped
                </span>
              </div>
            </div>

            {/* Station columns */}
            <div
              className="flex-1 min-h-0 p-4 gap-4"
              style={{ display: "grid", gridTemplateColumns: gridCols, alignItems: "stretch" }}
            >
              {visibleStations.map((s) => (
                <StationColumn
                  key={s}
                  station={s}
                  batches={batchedCards.filter((b) => b.station === s)}
                  now={now}
                  isOnBreak={isOnBreak}
                  onBump={bumpBatch}
                  onAccept={acceptBatch}
                />
              ))}

            </div>
          </>
        )}

        {/* ── VIEW: Performance Stats ───────────────────────────────────── */}
        {view === "stats" && (
          <PerformanceStats chef={chef} orders={augmentedOrders} now={now} />
        )}

        {/* ── VIEW: Menu Availability ───────────────────────────────────── */}
        {view === "menu" && <MenuAvailability />}

        {/* ── VIEW: Profile ─────────────────────────────────────────────── */}
        {view === "profile" && (
          <div
            className="flex-1 overflow-y-auto"
            style={{ scrollbarWidth: "thin", scrollbarColor: "#CBD5E1 transparent" }}
          >
            <ProfileSettings role="CHEF" />
          </div>
        )}

      </div>
    </div>
  );
}
