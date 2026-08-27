"use client";

import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import { getWsUrl } from "@/lib/socket-url";
import { requestNotificationPermission, sendStaffNotification } from "@/lib/notifications";
import { useKDSStore, type KDSLiveItem, type ItemStatus } from "@/store/useKDSStore";

interface NewItemPayload {
  orderId:        number;
  tableNumber:    string;
  orderPlacedAt:  string;
  kitchenSection: string | null;
  items: {
    id:            number;
    menuItemName:  string;
    quantity:      number;
    notes:         string | null;
    isExpress:     boolean;
    eta:           string | null;
    status:        string;
    guestNickname: string;
  }[];
}

/**
 * Opens a /kds Socket.io connection, joins the chef's personal room,
 * and keeps useKDSStore in sync with server-pushed events.
 *
 * Returns a socket ref — callers emit imperative actions on it directly:
 *   socketRef.current?.emit("item:transition", { itemId, toStatus })
 *   socketRef.current?.emit("item:set_express", { itemId, isExpress })
 */
export function useKDSRealtime(chefId: number | null, muted: boolean): React.RefObject<Socket | null> {
  const socketRef = useRef<Socket | null>(null);
  const mutedRef  = useRef(muted);
  useEffect(() => { mutedRef.current = muted; }, [muted]);

  const setQueue            = useKDSStore((s) => s.setQueue);
  const addItems            = useKDSStore((s) => s.addItems);
  const updateItemStatus    = useKDSStore((s) => s.updateItemStatus);
  const updateItemQuantity  = useKDSStore((s) => s.updateItemQuantity);
  const removeItem          = useKDSStore((s) => s.removeItem);
  const reorderQueue        = useKDSStore((s) => s.reorderQueue);
  const setConnected        = useKDSStore((s) => s.setConnected);

  useEffect(() => {
    if (!chefId) return;

    requestNotificationPermission().catch(() => {});

    const wsUrl = getWsUrl();
    const socket = io(`${wsUrl}/kds`, {
      withCredentials: true,
      transports:      ["polling", "websocket"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      socket.emit("chef:join", { chefId });
    });

    socket.on("reconnect", () => {
      setConnected(true);
      socket.emit("chef:join", { chefId });
    });

    socket.on("error", (err: unknown) => {
      console.warn("[KDS Socket Error]", err);
    });

    socket.on("disconnect", () => setConnected(false));

    // Full queue on join — backend now returns KDSQueueItem[] with all display fields
    socket.on("queue:snapshot", (items: KDSLiveItem[]) => setQueue(items));

    // New order placed — backend groups items by chef and pushes only this chef's items
    socket.on("queue:new_item", (payload: NewItemPayload) => {
      const newItems: KDSLiveItem[] = payload.items.map((i) => ({
        id:             i.id,
        orderId:        payload.orderId,
        menuItemName:   i.menuItemName,
        quantity:       i.quantity,
        notes:          i.notes,
        guestNickname:  i.guestNickname,
        status:         i.status as ItemStatus,
        isExpress:      i.isExpress,
        kitchenSection: payload.kitchenSection,
        eta:            i.eta,
        acceptedAt:     null,
        orderPlacedAt:  payload.orderPlacedAt,
        tableNumber:    payload.tableNumber,
      }));
      addItems(newItems);
      if (!mutedRef.current) new Audio("/mixkit-correct-answer-tone-2870.wav").play().catch(() => {});
      sendStaffNotification({
        title: `👨‍🍳 New Order: Table ${payload.tableNumber}`,
        body: `${payload.items.length} item(s) ordered for Table ${payload.tableNumber}`,
        tag: `kds-order-${payload.orderId}`,
        url: "/chef",
        vibrate: [200, 100, 200],
      });
    });

    // A single item's status changed
    socket.on("item:status_changed", ({ itemId, status, chefQueueTime }: {
      itemId: number; status: ItemStatus; chefQueueTime: number;
    }) => {
      updateItemStatus(itemId, status, chefQueueTime);
    });

    // A PENDING item was re-ordered and its quantity was incremented (merged)
    socket.on("item:quantity_updated", ({ itemId, quantity }: { itemId: number; quantity: number }) => {
      updateItemQuantity(itemId, quantity);
    });

    // Express flag toggled — server sends the fully re-sorted queue
    socket.on("queue:reordered", (items: KDSLiveItem[]) => reorderQueue(items));

    // Customer cancelled this item before the chef started — remove from KDS
    socket.on("item:cancelled", ({ itemId }: { itemId: number }) => removeItem(itemId));

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [chefId]); // eslint-disable-line react-hooks/exhaustive-deps

  return socketRef;
}
