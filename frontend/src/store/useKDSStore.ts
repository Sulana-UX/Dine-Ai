"use client";

import { create } from "zustand";

export type ItemStatus = "PENDING" | "QUEUED" | "COOKING" | "READY" | "SERVED";

export interface KDSLiveItem {
  // Identity
  id:             number;
  orderId:        number;
  // Content
  menuItemName:   string;
  quantity:       number;
  notes:          string | null;
  guestNickname:  string;
  // Assignment
  status:         ItemStatus;
  isExpress:      boolean;
  kitchenSection: string | null; // "HOT" | "COLD" | "PASTRY"
  // Timing
  eta:            string | null; // ISO string
  acceptedAt:     string | null; // ISO string
  orderPlacedAt:  string;        // ISO string — used for age/urgency calculation
  // Display
  tableNumber:    string | null;
}

const DONE_STATUSES: ItemStatus[] = ["READY", "SERVED"];

interface KDSState {
  queue:           KDSLiveItem[];
  chefQueueTime:   number;
  isConnected:     boolean;
  bumpTimestamps:  Map<number, Date>; // orderId → first moment all items became done

  setQueue:           (items: KDSLiveItem[]) => void;
  addItems:           (items: KDSLiveItem[]) => void;
  updateItemStatus:   (itemId: number, status: ItemStatus, chefQueueTime?: number) => void;
  updateItemQuantity: (itemId: number, quantity: number) => void;
  removeItem:         (itemId: number) => void;
  reorderQueue:       (items: KDSLiveItem[]) => void;
  setChefQueueTime:   (minutes: number) => void;
  setConnected:       (v: boolean) => void;
}

function sortByPriority(items: KDSLiveItem[]): KDSLiveItem[] {
  return [...items].sort((a, b) => {
    if (a.isExpress !== b.isExpress) return a.isExpress ? -1 : 1;
    const at = a.acceptedAt ? new Date(a.acceptedAt).getTime() : Infinity;
    const bt = b.acceptedAt ? new Date(b.acceptedAt).getTime() : Infinity;
    return at - bt;
  });
}

function recordBumpIfComplete(
  queue:          KDSLiveItem[],
  orderId:        number,
  bumpTimestamps: Map<number, Date>,
): Map<number, Date> {
  if (bumpTimestamps.has(orderId)) return bumpTimestamps;
  const orderItems = queue.filter((i) => i.orderId === orderId);
  if (orderItems.length === 0) return bumpTimestamps;
  if (!orderItems.every((i) => DONE_STATUSES.includes(i.status))) return bumpTimestamps;
  const next = new Map(bumpTimestamps);
  next.set(orderId, new Date());
  return next;
}

export const useKDSStore = create<KDSState>()((set) => ({
  queue:          [],
  chefQueueTime:  0,
  isConnected:    false,
  bumpTimestamps: new Map(),

  setQueue: (items) => set({ queue: sortByPriority(items) }),

  addItems: (newItems) =>
    set((s) => ({ queue: sortByPriority([...s.queue, ...newItems]) })),

  updateItemStatus: (itemId, status, chefQueueTime) =>
    set((s) => {
      const newQueue = s.queue.map((i) => (i.id === itemId ? { ...i, status } : i));
      const orderId  = s.queue.find((i) => i.id === itemId)?.orderId;
      const bumpTimestamps = orderId !== undefined
        ? recordBumpIfComplete(newQueue, orderId, s.bumpTimestamps)
        : s.bumpTimestamps;
      return {
        queue: newQueue,
        bumpTimestamps,
        ...(chefQueueTime !== undefined ? { chefQueueTime } : {}),
      };
    }),

  updateItemQuantity: (itemId, quantity) =>
    set((s) => ({
      queue: s.queue.map((i) => (i.id === itemId ? { ...i, quantity } : i)),
    })),

  removeItem: (itemId) =>
    set((s) => ({ queue: s.queue.filter((i) => i.id !== itemId) })),

  reorderQueue: (items) => set({ queue: sortByPriority(items) }),

  setChefQueueTime: (chefQueueTime) => set({ chefQueueTime }),

  setConnected: (isConnected) => set({ isConnected }),
}));
