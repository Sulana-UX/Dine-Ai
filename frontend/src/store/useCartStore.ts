import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Socket } from "socket.io-client";
import type { MenuItem } from "@/types";

// ── Order-domain types ────────────────────────────────────────────────────────

export type CartOrderStatus =
  | "idle"
  | "pending_confirmation"
  | "confirmed"
  | "checkout"        // customer opened the checkout screen
  | "payment_processing" // PayHere popup open / counter request sent
  | "paid"            // payment confirmed, session ended
  | "cancelled"       // manager approved whole-order cancellation
  | "self_cancelled"; // customer cancelled every item themselves

export interface CartEntry {
  item:     MenuItem;
  qty:      number;
  notes?:   string;
  addedBy?: string;
}

export interface OrderLinePayload {
  menuItemId:    number;
  name:          string;
  quantity:      number;
  unitPrice:     number;
  notes:         string | null;
  isExpress:     boolean;
  guestToken:    string;
  guestNickname: string;
}

export interface NewOrderPayload {
  tableNumber:   string;
  guestToken:    string;
  guestNickname: string;
  items:         OrderLinePayload[];
  total:         number;
  timestamp:     number;
}

export interface AddToOrderPayload {
  orderId:       number;
  tableNumber:   string;
  guestToken:    string;
  guestNickname: string;
  items:         OrderLinePayload[];
  total:         number;
  timestamp:     number;
}

export interface OrderItemStatus {
  orderItemId:    number;
  menuItemId:     number;
  status:         string;
  guestNickname?: string;
  quantity?:      number;
  merged?:        boolean; // true = quantity was added to an existing PENDING row
  isExpress?:     boolean;
  isPaid?:        boolean;
}

export interface OrderConfirmedPayload {
  orderId:       number;
  tableNumber:   string;
  estimatedWait: number;
  items:         OrderItemStatus[];
}

export interface BillEntry {
  orderId:  number;
  entries:  CartEntry[];
  subtotal: number;
}

export const EXPRESS_FEE = 700;

// ── Derived selectors (use outside the store to avoid re-render storms) ───────

export const cartTotal = (entries: CartEntry[]): number =>
  entries.reduce((s, e) => s + e.item.price * e.qty, 0);

export const cartCount = (entries: CartEntry[]): number =>
  entries.reduce((s, e) => s + e.qty, 0);

export const cartQtyFor = (entries: CartEntry[], itemId: number): number =>
  entries.find((e) => e.item.id === itemId)?.qty ?? 0;

// ── Store interface ───────────────────────────────────────────────────────────

interface CartStore {
  // ── Persisted state ─────────────────────────────────────────────────────────
  entries:          CartEntry[];
  confirmedEntries: CartEntry[];   // snapshot of entries for the latest confirmed order
  orderHistory:     BillEntry[];   // all orders placed this session — never wiped mid-meal
  tableNumber:      string;
  guestToken:       string;
  guestNickname:    string;
  orderId:          number | null;
  orderItems:       OrderItemStatus[];
  lastSessionId:    string;        // tracks which scan session this order belongs to
  tableSessionId:   string;        // DB TableSession.id — set after group:join
  notesMap:         Record<number, string>; // itemId → note; survives groupEntries overwrite at order time

  // ── Ephemeral state (reset on reload) ───────────────────────────────────────
  orderStatus:   CartOrderStatus;
  estimatedWait: number | null;

  // ── Context setters ─────────────────────────────────────────────────────────
  setTableContext:  (tableNumber: string) => void;
  setGuestContext:  (token: string, nickname: string) => void;
  setSessionId:     (id: string) => void;

  // ── Cart mutations ───────────────────────────────────────────────────────────
  addItem:        (item: MenuItem) => void;
  incrementItem:  (itemId: number) => void;
  decrementItem:  (itemId: number) => void;
  removeItem:     (itemId: number) => void;
  updateQuantity: (itemId: number, qty: number) => void;
  setNotes:       (itemId: number, notes: string | null | undefined) => void;
  clearCart:      () => void;

  // ── Order lifecycle ──────────────────────────────────────────────────────────
  setOrderStatus:      (status: CartOrderStatus) => void;
  placeOrder:          (socket: Socket, isExpress?: boolean) => void;
  cancelOrderRequest:  (socket: Socket) => void;
  confirmOrder:        (payload: OrderConfirmedPayload) => void;
  appendConfirmedItems:      (items: OrderItemStatus[]) => void;
  processAddedItems:         (cartEntries: CartEntry[], items: OrderItemStatus[]) => void;
  removeOrderItem:           (orderItemId: number) => void;
  partialCancelOrderItem:    (orderItemId: number, remainingQty: number) => void;
  updateItemStatus:    (orderItemId: number, status: string) => void;
  setOrderItems:       (items: OrderItemStatus[]) => void;
  resetOrder:               () => void;
  endSession:               () => void;  // called after payment confirmed — keeps guestToken
  markItemsPaidByNickname:  (nickname: string) => void;
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      // Initial state
      entries:          [],
      confirmedEntries: [],
      orderHistory:     [],
      tableNumber:      "",
      guestToken:       "",
      guestNickname:    "",
      orderId:          null,
      orderItems:       [],
      orderStatus:      "idle",
      estimatedWait:    null,
      lastSessionId:    "",
      tableSessionId:   "",
      notesMap:         {},

      // Context
      setTableContext: (tableNumber) => set({ tableNumber }),
      setGuestContext: (guestToken, guestNickname) =>
        set({ guestToken, guestNickname }),
      setSessionId: (id) => set({ lastSessionId: id }),

      // Cart mutations
      addItem: (item) =>
        set((s) => {
          const hit = s.entries.find((e) => e.item.id === item.id);
          return {
            entries: hit
              ? s.entries.map((e) =>
                  e.item.id === item.id ? { ...e, qty: e.qty + 1 } : e,
                )
              : [...s.entries, { item, qty: 1 }],
          };
        }),

      incrementItem: (itemId) =>
        set((s) => ({
          entries: s.entries.map((e) =>
            e.item.id === itemId ? { ...e, qty: e.qty + 1 } : e,
          ),
        })),

      decrementItem: (itemId) =>
        set((s) => ({
          entries: s.entries
            .map((e) => (e.item.id === itemId ? { ...e, qty: e.qty - 1 } : e))
            .filter((e) => e.qty > 0),
        })),

      removeItem: (itemId) =>
        set((s) => ({
          entries: s.entries.filter((e) => e.item.id !== itemId),
        })),

      updateQuantity: (itemId, qty) =>
        set((s) => ({
          entries:
            qty <= 0
              ? s.entries.filter((e) => e.item.id !== itemId)
              : s.entries.map((e) =>
                  e.item.id === itemId ? { ...e, qty } : e,
                ),
        })),

      setNotes: (itemId, notes) =>
        set((s) => {
          const newMap = { ...s.notesMap };
          if (notes) {
            newMap[itemId] = notes;
          } else {
            delete newMap[itemId];
          }
          return {
            entries: s.entries.map((e) =>
              e.item.id === itemId ? { ...e, notes: notes ?? undefined } : e,
            ),
            notesMap: newMap,
          };
        }),

      clearCart: () =>
        set({ entries: [], confirmedEntries: [], orderHistory: [], orderId: null, orderStatus: "idle", estimatedWait: null, notesMap: {} }),

      // Order lifecycle
      setOrderStatus: (orderStatus) => set({ orderStatus }),

      placeOrder: (socket, isExpress = false) => {
        const { entries, tableNumber, guestToken, guestNickname, orderId, orderStatus, notesMap } = get();
        if (entries.length === 0) return;

        const items: OrderLinePayload[] = entries.map((e) => ({
          menuItemId:    e.item.id,
          name:          e.item.name,
          quantity:      e.qty,
          unitPrice:     e.item.price,
          // Fall back to notesMap so notes survive the groupEntries overwrite in handlePlaceOrder
          notes:         e.notes ?? notesMap[e.item.id] ?? null,
          isExpress,
          guestToken,
          // Use the per-entry addedBy so group items are attributed to their owner in DB
          guestNickname: e.addedBy ?? guestNickname,
        }));

        const baseTotal  = cartTotal(entries);
        // Never charge the express fee again on add-to-order (active order = appending to existing order)
        const hasActiveOrder = orderId && (orderStatus === "confirmed" || orderStatus === "checkout");
        const orderTotal = baseTotal + (isExpress && !hasActiveOrder ? EXPRESS_FEE : 0);

        if (hasActiveOrder) {
          // Append to existing order — stay on ConfirmedScreen
          const payload: AddToOrderPayload = {
            orderId,
            tableNumber,
            guestToken,
            guestNickname,
            items,
            total:     orderTotal,
            timestamp: Date.now(),
          };
          socket.emit("add_to_order", payload);
        } else {
          // First order — show pending spinner
          const payload: NewOrderPayload = {
            tableNumber,
            guestToken,
            guestNickname,
            items,
            total:     orderTotal,
            timestamp: Date.now(),
          };
          set({ orderStatus: "pending_confirmation" });
          socket.emit("new_order", payload);
        }
      },

      cancelOrderRequest: (socket) => {
        const { orderId, tableNumber, guestToken } = get();
        socket.emit("cancel_order", {
          orderId,
          tableNumber,
          guestToken,
          timestamp: Date.now(),
        });
      },

      confirmOrder: ({ orderId, estimatedWait, items }) =>
        set((s) => ({
          orderId,
          estimatedWait,
          orderStatus:      "confirmed",
          orderItems:       items ?? [],
          confirmedEntries: s.entries,
          entries:          [],
          notesMap:         {},
        })),

      appendConfirmedItems: (items) =>
        set((s) => ({
          confirmedEntries: [...s.confirmedEntries, ...s.entries],
          orderItems:       [...s.orderItems, ...items],
          entries:          [],
        })),

      processAddedItems: (cartEntries, items) =>
        set((s) => {
          let confirmedEntries = [...s.confirmedEntries];
          let orderItems       = [...s.orderItems];

          for (const serverItem of items) {
            if (serverItem.merged) {
              // Update the quantity of the first matching confirmed entry
              let patched = false;
              confirmedEntries = confirmedEntries.map((e) => {
                if (patched || e.item.id !== serverItem.menuItemId) return e;
                if (serverItem.guestNickname && e.addedBy && e.addedBy !== serverItem.guestNickname) return e;
                patched = true;
                return { ...e, qty: serverItem.quantity ?? e.qty };
              });
              // Sync the existing orderItem's quantity
              orderItems = orderItems.map((oi) =>
                oi.orderItemId === serverItem.orderItemId
                  ? { ...oi, quantity: serverItem.quantity }
                  : oi,
              );
            } else {
              // Find the matching cart entry (has full MenuItem data) to add as a new row
              const cartEntry = cartEntries.find(
                (e) => e.item.id === serverItem.menuItemId &&
                        (!e.addedBy || !serverItem.guestNickname || e.addedBy === serverItem.guestNickname),
              );
              if (cartEntry) {
                confirmedEntries = [
                  ...confirmedEntries,
                  { ...cartEntry, qty: serverItem.quantity ?? cartEntry.qty },
                ];
              }
              orderItems = [...orderItems, serverItem];
            }
          }

          return { confirmedEntries, orderItems, entries: [], notesMap: {} };
        }),

      removeOrderItem: (orderItemId) =>
        set((s) => {
          const target = s.orderItems.find((i) => i.orderItemId === orderItemId);
          const orderItems = s.orderItems.filter((i) => i.orderItemId !== orderItemId);
          if (!target) return { orderItems };
          // Remove only the FIRST confirmedEntry that matches this exact order item.
          // Filtering by menuItemId alone would also wipe other guests' entries for
          // the same dish (e.g. B's Apple Drink when A fully cancels their own).
          let removed = false;
          const confirmedEntries = s.confirmedEntries.filter((e) => {
            if (removed || e.item.id !== target.menuItemId) return true;
            if (target.guestNickname && e.addedBy && e.addedBy !== target.guestNickname) return true;
            removed = true;
            return false;
          });
          // When the last order item is cancelled by the customer themselves, transition
          // to self_cancelled so the UI shows a "start a new order" screen.
          const orderStatus =
            orderItems.length === 0 && s.orderStatus === "confirmed"
              ? "self_cancelled"
              : s.orderStatus;
          return { orderItems, confirmedEntries, orderStatus };
        }),

      partialCancelOrderItem: (orderItemId, remainingQty) =>
        set((s) => {
          const target = s.orderItems.find((i) => i.orderItemId === orderItemId);
          const orderItems = s.orderItems.map((oi) =>
            oi.orderItemId === orderItemId ? { ...oi, quantity: remainingQty } : oi,
          );
          if (!target) return { orderItems };

          // Update the qty on the first confirmedEntry that matches this order item
          let patched = false;
          const confirmedEntries = s.confirmedEntries.map((e) => {
            if (patched || e.item.id !== target.menuItemId) return e;
            if (target.guestNickname && e.addedBy && e.addedBy !== target.guestNickname) return e;
            patched = true;
            return { ...e, qty: remainingQty };
          });

          return { orderItems, confirmedEntries };
        }),

      updateItemStatus: (orderItemId, status) =>
        set((s) => ({
          orderItems: s.orderItems.map((i) =>
            i.orderItemId === orderItemId ? { ...i, status } : i,
          ),
        })),

      setOrderItems: (orderItems) =>
        set((s) => {
          const activeMenuItemIds = new Set(orderItems.map((i) => i.menuItemId));
          const confirmedEntries  = s.confirmedEntries.filter((e) => activeMenuItemIds.has(e.item.id));
          return { orderItems, confirmedEntries };
        }),

      resetOrder: () =>
        set({ orderStatus: "idle", orderId: null, estimatedWait: null, orderItems: [], confirmedEntries: [], notesMap: {} }),

      markItemsPaidByNickname: (nickname) =>
        set((s) => ({
          orderItems: s.orderItems.map((oi) =>
            nickname === '' || oi.guestNickname === nickname
              ? { ...oi, isPaid: true }
              : oi,
          ),
        })),

      // Clears all session data after payment — intentionally keeps guestToken for AI history
      endSession: () =>
        set({
          entries:          [],
          confirmedEntries: [],
          orderHistory:     [],
          orderId:          null,
          orderItems:       [],
          orderStatus:      "idle",
          estimatedWait:    null,
          tableNumber:      "",
          guestNickname:    "",
          tableSessionId:   "",
          lastSessionId:    "",
          notesMap:         {},
        }),
    }),

    {
      name: "dineai-cart-v1",
      storage: createJSONStorage(() => localStorage),
      // estimatedWait is ephemeral — not persisted (ConfirmedScreen guards against null)
      // orderStatus IS persisted so confirmed/cancelled state survives a refresh;
      // pending_confirmation can't be recovered after socket reconnect so it reverts to idle.
      partialize: (s) => ({
        entries:          s.entries,
        confirmedEntries: s.confirmedEntries,
        orderHistory:     s.orderHistory,
        tableNumber:      s.tableNumber,
        guestToken:       s.guestToken,
        guestNickname:    s.guestNickname,
        orderId:          s.orderId,
        orderItems:       s.orderItems,
        orderStatus:
          s.orderStatus === "pending_confirmation" || s.orderStatus === "payment_processing"
            ? "idle"
            : s.orderStatus,
        lastSessionId:    s.lastSessionId,
        notesMap:         s.notesMap,
      }),
    },
  ),
);
