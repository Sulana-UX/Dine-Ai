"use client";

"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { io, type Socket } from "socket.io-client";
import { getWsUrl } from "@/lib/socket-url";
import type { MenuItem, MenuCategory } from "@/types";
import { useCartStore, type CartEntry, type OrderItemStatus } from "@/store/useCartStore";

export interface GroupMember {
  nickname: string;
}

export interface GroupCartItem {
  menuItemId:        number;
  name:              string;
  price:             number;
  imageUrl:          string | null;
  category:          string;
  estimatedPrepTime: number;
  aiTags:            string[];
  isAvailable:       boolean;
  quantity:          number;
  addedBy:           string;
}

function toCartEntry(g: GroupCartItem): CartEntry {
  return {
    item: {
      id:                g.menuItemId,
      name:              g.name,
      price:             g.price,
      imageUrl:          g.imageUrl ?? undefined,
      category:          g.category as MenuCategory,
      estimatedPrepTime: g.estimatedPrepTime,
      aiTags:            g.aiTags,
      isAvailable:       g.isAvailable,
      isDeleted:         false,
      timeSlots:         [],
      weatherTags:       [],
    } as MenuItem,
    qty:     g.quantity,
    addedBy: g.addedBy,
  };
}

interface UseGroupOrderReturn {
  members:                  GroupMember[];
  groupCart:                GroupCartItem[];
  groupEntries:             CartEntry[];
  groupIsExpress:           boolean;
  expressNotification:      { isExpress: boolean; toggledBy: string } | null;
  clearExpressNotification: () => void;
  toggleGroupExpress:       (isExpress: boolean) => void;
  isConnected:              boolean;
  groupOrderingBy:          string | null;
  waiterComing:             boolean;
  nicknameTaken:            boolean;
  nicknameTakenMessage:     string | null;
  addGroupItem:             (item: MenuItem, qty?: number) => void;
  decrementGroupItem:       (menuItemId: number, addedBy?: string) => void;
  removeGroupItem:          (menuItemId: number, addedBy?: string) => void;
  clearGroupCart:           () => void;
  callWaiter:               () => void;
  broadcastOrderPlacing:    (nickname: string) => void;
  broadcastOrderConfirmed:  (orderId: number, estimatedWait: number, cartSnapshot: GroupCartItem[], orderItems: OrderItemStatus[]) => void;
  broadcastItemsAdded:      (cartSnapshot: GroupCartItem[], orderItems: OrderItemStatus[]) => void;
  broadcastItemCancelled:   (orderItemId: number, menuItemId: number, guestNickname: string, remainingQuantity: number) => void;
  retryNickname:            (newNickname: string) => void;
}

export function useGroupOrder(
  tableNumber: string,
  nickname:    string,
): UseGroupOrderReturn {
  const socketRef = useRef<Socket | null>(null);
  const nicknameRef = useRef(nickname);
  nicknameRef.current = nickname;
  // Set to canonical tableNumber from server on cart_synced; used for all outgoing events
  const canonicalTableRef = useRef(tableNumber);
  canonicalTableRef.current = tableNumber; // reset on prop change

  const [members,          setMembers]          = useState<GroupMember[]>([]);
  const [groupCart,        setGroupCart]        = useState<GroupCartItem[]>([]);
  const [groupEntries,     setGroupEntries]     = useState<CartEntry[]>([]);
  const [groupIsExpress,   setGroupIsExpress]   = useState(false);
  const [expressNotification, setExpressNotification] = useState<{ isExpress: boolean; toggledBy: string } | null>(null);
  const expressNotifTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [isConnected,      setIsConnected]      = useState(false);
  const [groupOrderingBy,  setGroupOrderingBy]  = useState<string | null>(null);
  const [waiterComing,     setWaiterComing]     = useState(false);
  const [nicknameTaken,        setNicknameTaken]        = useState(false);
  const [nicknameTakenMessage, setNicknameTakenMessage] = useState<string | null>(null);
  const waiterComingTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!tableNumber || !nickname) return;

    let active = true; // guard against StrictMode double-fire

    const wsUrl = getWsUrl();
    const socket = io(`${wsUrl}/group`, {
      transports:      ["polling", "websocket"],
      withCredentials: true,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      if (!active) return;
      setIsConnected(true);
      setNicknameTaken(false);
      setNicknameTakenMessage(null);
      socket.emit("group:join", { tableNumber, nickname: nicknameRef.current });
    });

    socket.on("disconnect", () => {
      if (active) setIsConnected(false);
    });

    // The nickname collided with another guest already live at this table —
    // the server rejects the join rather than silently renaming, since a
    // renamed guest would confuse split-bill attribution. Surface the error
    // so the caller can prompt for a different name.
    socket.on("group:nickname_taken", ({ message }: { nickname: string; message: string }) => {
      if (!active) return;
      setNicknameTaken(true);
      setNicknameTakenMessage(message);
    });

    socket.on("group:members_updated", ({ members: m }: { members: GroupMember[] }) => {
      if (!active) return;
      // Deduplicate by nickname (defensive — server already deduplicates)
      const seen = new Set<string>();
      setMembers(m.filter(({ nickname: n }) => (seen.has(n) ? false : seen.add(n) && true)));
    });

    const syncCart = ({ cart }: { cart: GroupCartItem[] }) => {
      if (!active) return;
      setGroupCart(cart);
      setGroupEntries(cart.map(toCartEntry));
    };

    interface ActiveOrder {
      orderId:       number;
      estimatedWait: number;
      items:         OrderItemStatus[];
      confirmedCart: GroupCartItem[];
    }

    socket.on("group:cart_synced", ({
      cart, sessionId, tableNumber: canonical, nickname: resolvedNickname, activeOrder, isExpress,
    }: { cart: GroupCartItem[]; sessionId: string; tableNumber?: string; nickname?: string; activeOrder: ActiveOrder | null; isExpress?: boolean }) => {
      if (!active) return;
      if (canonical) canonicalTableRef.current = canonical;
      if (typeof isExpress === "boolean") setGroupIsExpress(isExpress);
      // The server de-dupes nicknames that collide with another guest already
      // at the table. Adopt the resolved form for every subsequent event so
      // cart/order/payment attribution never gets merged with a stranger's.
      if (resolvedNickname && resolvedNickname !== nicknameRef.current) {
        nicknameRef.current = resolvedNickname;
        useCartStore.setState({ guestNickname: resolvedNickname });
      }
      syncCart({ cart });
      useCartStore.setState({ tableSessionId: sessionId });

      // Restore confirmed-order state for members who cleared localStorage or
      // are connecting on a new device / incognito tab
      if (activeOrder) {
        const store = useCartStore.getState();
        if (store.orderId !== activeOrder.orderId) {
          useCartStore.setState({
            orderStatus:      "confirmed",
            orderId:          activeOrder.orderId,
            estimatedWait:    activeOrder.estimatedWait,
            orderItems:       activeOrder.items,
            confirmedEntries: activeOrder.confirmedCart.map(toCartEntry),
            entries:          [],
          });
        }
      } else {
        // No confirmed order in this DB session — clear any stale orderId so
        // placeOrder() doesn't send add_to_order with a dead reference.
        const store = useCartStore.getState();
        if (store.orderId && store.orderStatus !== "paid") {
          useCartStore.setState({
            orderId:          null,
            orderStatus:      store.orderStatus === "confirmed" ? "self_cancelled" : "idle",
            orderItems:       [],
            confirmedEntries: [],
          });
        }
      }
    });
    socket.on("group:cart_updated", syncCart);

    // A table member started placing the order — show an indicator to others
    socket.on("group:order_placing", ({ placingBy }: { placingBy: string }) => {
      if (!active) return;
      setGroupOrderingBy(placingBy);
    });

    // Another member cancelled or partially cancelled an order item.
    // The backend uses socket.to() so the canceller never receives this.
    socket.on("group:item_cancelled", ({
      orderItemId, remainingQuantity,
    }: { orderItemId: number; menuItemId: number; guestNickname: string; remainingQuantity: number }) => {
      if (!active) return;
      if (remainingQuantity > 0) {
        useCartStore.getState().partialCancelOrderItem(orderItemId, remainingQuantity);
      } else {
        useCartStore.getState().removeOrderItem(orderItemId);
      }
    });

    // Another member added items to the existing order.
    // The backend uses socket.to() so the placer never receives this.
    socket.on("group:items_added", ({
      cartSnapshot, orderItems,
    }: { cartSnapshot: GroupCartItem[]; orderItems: OrderItemStatus[] }) => {
      if (!active) return;
      useCartStore.setState((s) => {
        let confirmedEntries = [...s.confirmedEntries];
        let updatedOrderItems = [...s.orderItems];

        for (const oi of orderItems) {
          if (oi.merged) {
            // Bump the existing confirmed entry to the new total quantity
            let patched = false;
            confirmedEntries = confirmedEntries.map((e) => {
              if (patched || e.item.id !== oi.menuItemId) return e;
              if (oi.guestNickname && e.addedBy && e.addedBy !== oi.guestNickname) return e;
              patched = true;
              return { ...e, qty: oi.quantity ?? e.qty };
            });
            updatedOrderItems = updatedOrderItems.map((existing) =>
              existing.orderItemId === oi.orderItemId
                ? { ...existing, quantity: oi.quantity }
                : existing,
            );
          } else {
            // New item: build the confirmed entry from the group cart snapshot
            const snap = cartSnapshot.find(
              (c) => c.menuItemId === oi.menuItemId && c.addedBy === oi.guestNickname,
            );
            if (snap) confirmedEntries = [...confirmedEntries, toCartEntry(snap)];
            updatedOrderItems = [...updatedOrderItems, oi];
          }
        }

        return { confirmedEntries, orderItems: updatedOrderItems };
      });
    });

    // Another member placed the order — mirror their confirmed state.
    // The backend uses socket.to() so the placer never receives this event;
    // no orderId guard needed here.
    socket.on("group:order_confirmed", ({
      orderId, estimatedWait, cartSnapshot, orderItems,
    }: { orderId: number; estimatedWait: number; cartSnapshot: GroupCartItem[]; orderItems: OrderItemStatus[] }) => {
      if (!active) return;
      setGroupOrderingBy(null);
      useCartStore.setState({
        orderStatus:      "confirmed",
        orderId,
        estimatedWait,
        confirmedEntries: cartSnapshot.map(toCartEntry),
        orderItems:       orderItems ?? [],
        entries:          [],
      });
    });

    socket.on("group:express_updated", ({ isExpress, toggledBy }: { isExpress: boolean; toggledBy: string }) => {
      if (!active) return;
      setGroupIsExpress(isExpress);
      setExpressNotification({ isExpress, toggledBy });
      clearTimeout(expressNotifTimerRef.current);
      expressNotifTimerRef.current = setTimeout(() => {
        setExpressNotification(null);
      }, 5000);
    });

    socket.on("group:waiter_coming", () => {
      if (!active) return;
      setWaiterComing(true);
      clearTimeout(waiterComingTimerRef.current);
      waiterComingTimerRef.current = setTimeout(() => setWaiterComing(false), 6_000);
    });

    return () => {
      active = false;
      socketRef.current = null;
      setIsConnected(false);
      setGroupOrderingBy(null);
      clearTimeout(waiterComingTimerRef.current);
      clearTimeout(expressNotifTimerRef.current);
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableNumber]); // reconnect only if table changes; nickname is read via ref

  function addGroupItem(item: MenuItem, qty = 1) {
    socketRef.current?.emit("group:cart_add", {
      tableNumber:       canonicalTableRef.current,
      nickname:          nicknameRef.current,
      menuItemId:        item.id,
      name:              item.name,
      price:             item.price,
      imageUrl:          item.imageUrl ?? null,
      category:          item.category,
      estimatedPrepTime: item.estimatedPrepTime,
      aiTags:            item.aiTags,
      isAvailable:       item.isAvailable,
      quantity:          qty,
    });
  }

  function decrementGroupItem(menuItemId: number, addedBy?: string) {
    socketRef.current?.emit("group:cart_decrement", {
      tableNumber: canonicalTableRef.current,
      menuItemId,
      nickname: addedBy ?? nicknameRef.current,
    });
  }

  function removeGroupItem(menuItemId: number, addedBy?: string) {
    socketRef.current?.emit("group:cart_remove", {
      tableNumber: canonicalTableRef.current,
      menuItemId,
      nickname: addedBy ?? nicknameRef.current,
    });
  }

  function clearGroupCart() {
    // Optimistically clear local state immediately so the placer doesn't see items
    // in both "Current Order" and "New items to add" while the server round-trip completes.
    setGroupCart([]);
    setGroupEntries([]);
    socketRef.current?.emit("group:cart_clear", { tableNumber: canonicalTableRef.current });
  }

  const toggleGroupExpress = useCallback((isExpress: boolean) => {
    setGroupIsExpress(isExpress);
    socketRef.current?.emit("group:toggle_express", {
      tableNumber: canonicalTableRef.current,
      nickname:    nicknameRef.current,
      isExpress,
    });
  }, []);

  const callWaiter = useCallback(() => {
    socketRef.current?.emit("group:call_waiter", {
      tableNumber: canonicalTableRef.current,
      nickname:    nicknameRef.current,
    });
  }, []);

  function broadcastOrderPlacing(nickname: string) {
    socketRef.current?.emit("group:order_placing_broadcast", { tableNumber: canonicalTableRef.current, nickname });
  }

  function broadcastOrderConfirmed(
    orderId:       number,
    estimatedWait: number,
    cartSnapshot:  GroupCartItem[],
    orderItems:    OrderItemStatus[],
  ) {
    socketRef.current?.emit("group:order_confirmed_broadcast", {
      tableNumber:  canonicalTableRef.current,
      orderId,
      estimatedWait,
      cartSnapshot,
      orderItems,
    });
  }

  function broadcastItemsAdded(cartSnapshot: GroupCartItem[], orderItems: OrderItemStatus[]) {
    socketRef.current?.emit("group:items_added_broadcast", {
      tableNumber: canonicalTableRef.current,
      placedBy:    nicknameRef.current,
      cartSnapshot,
      orderItems,
    });
  }

  function retryNickname(newNickname: string) {
    nicknameRef.current = newNickname;
    setNicknameTaken(false);
    setNicknameTakenMessage(null);
    socketRef.current?.emit("group:join", {
      tableNumber: canonicalTableRef.current,
      nickname: newNickname,
    });
  }

  function broadcastItemCancelled(
    orderItemId:       number,
    menuItemId:        number,
    guestNickname:     string,
    remainingQuantity: number,
  ) {
    socketRef.current?.emit("group:item_cancelled_broadcast", {
      tableNumber:       canonicalTableRef.current,
      orderItemId,
      menuItemId,
      guestNickname,
      remainingQuantity,
    });
  }

  return {
    members,
    groupCart,
    groupEntries,
    groupIsExpress,
    expressNotification,
    clearExpressNotification: () => setExpressNotification(null),
    toggleGroupExpress,
    isConnected,
    groupOrderingBy,
    waiterComing,
    nicknameTaken,
    nicknameTakenMessage,
    addGroupItem,
    decrementGroupItem,
    removeGroupItem,
    clearGroupCart,
    callWaiter,
    broadcastOrderPlacing,
    broadcastOrderConfirmed,
    broadcastItemsAdded,
    broadcastItemCancelled,
    retryNickname,
  };
}
