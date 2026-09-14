"use client";

import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import { getWsUrl } from "@/lib/socket-url";
import { requestNotificationPermission, sendStaffNotification } from "@/lib/notifications";

function getToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export interface CallRequest {
  id:          string;
  tableNumber: string;
  nickname?:   string;
  timestamp:   number;
}

export interface BillRequest {
  tableNumber: string;
  orderId:     number;
  paymentId:   number;
  amount:      string;
}

interface UseWaiterSocketOptions {
  onRefresh:      () => void;
  onCall?:        (req: CallRequest) => void;
  onItemReady?:   (tableNumber: string) => void;
  onBillRequest?: (req: BillRequest) => void;
}

export function useWaiterSocket(options: UseWaiterSocketOptions): {
  respondToCall: (tableNumber: string) => void;
  respondToBill: (tableNumber: string, paymentId: number) => void;
} {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const wsUrl  = getWsUrl();
    const token  = getToken();

    // Automatically ask for notification permission on staff device
    requestNotificationPermission().catch(() => {});

    const socket = io(`${wsUrl}/waiter`, {
      auth:         token ? { token } : {},
      transports:   ["polling", "websocket"],
      reconnection: true,
    });
    socketRef.current = socket;

    socket.on("waiter:refresh", () => {
      optionsRef.current.onRefresh();
    });

    socket.on("waiter:incoming_call", (payload: { tableNumber: string; nickname?: string; timestamp?: number }) => {
      const callReq: CallRequest = {
        id:          `${payload.tableNumber}-${payload.timestamp ?? Date.now()}`,
        tableNumber: payload.tableNumber,
        nickname:    payload.nickname,
        timestamp:   payload.timestamp ?? Date.now(),
      };

      // Send device notification with distinctive vibration
      const callerText = payload.nickname ? ` (${payload.nickname})` : "";
      sendStaffNotification({
        title: `🛎️ Table ${payload.tableNumber}${callerText} is Calling!`,
        body: `Customer at Table ${payload.tableNumber} requested assistance.`,
        tag: `waiter-call-${payload.tableNumber}`,
        url: "/waiter",
        vibrate: [350, 150, 350, 150, 600],
        requireInteraction: true,
      });
      optionsRef.current.onCall?.(callReq);
    });

    socket.on("waiter:item_ready", ({ tableNumber }: { tableNumber: string }) => {
      const audio = new Audio("/mixkit-correct-answer-tone-2870.wav");
      audio.volume = 0.85;
      audio.play().catch(() => {});

      sendStaffNotification({
        title: `🍲 Dish Ready: Table ${tableNumber}`,
        body: `A kitchen item for Table ${tableNumber} is ready to serve.`,
        tag: `item-ready-${tableNumber}`,
        url: "/waiter",
        vibrate: [200, 100, 200],
      });
      optionsRef.current.onItemReady?.(tableNumber);
    });

    socket.on("waiter:bill_requested", (payload: BillRequest) => {
      const audio = new Audio("/mixkit-happy-bells-notification-937.wav");
      audio.volume = 0.85;
      audio.play().catch(() => {});

      sendStaffNotification({
        title: `💳 Bill Request: Table ${payload.tableNumber}`,
        body: `Guest requested the bill for Table ${payload.tableNumber} (Rs. ${payload.amount})`,
        tag: `bill-req-${payload.tableNumber}`,
        url: "/waiter",
        vibrate: [250, 100, 250, 100, 400],
      });
      optionsRef.current.onBillRequest?.(payload);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  return {
    respondToCall: (tableNumber: string) => {
      socketRef.current?.emit("waiter:respond_call", { tableNumber });
    },
    respondToBill: (tableNumber: string, paymentId: number) => {
      socketRef.current?.emit("waiter:respond_bill", { tableNumber, paymentId });
    },
  };
}
