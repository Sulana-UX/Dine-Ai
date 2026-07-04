"use client";

import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";

export interface StatusPayload {
  userId: number;
  isOnline: boolean;
}

function getToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Connects to the NestJS Socket.io server using the JWT from the dineai_token
 * cookie. Calls `onStatusChange` whenever the server emits `statusUpdated`.
 *
 * The socket is established once on mount and torn down on unmount.
 * The callback is kept fresh via a ref so the socket never needs to reconnect
 * when the parent component re-renders.
 */
export function useSocket(onStatusChange: (payload: StatusPayload) => void): void {
  // Keep the latest callback in a ref — avoids stale closures without reconnecting
  const handlerRef = useRef(onStatusChange);
  handlerRef.current = onStatusChange;

  useEffect(() => {
    const token = getToken();
    if (!token) return; // not authenticated — skip connection

    const wsUrl =
      process.env.NEXT_PUBLIC_WS_URL ??
      (typeof window !== "undefined" ? `http://${window.location.hostname}:3001` : "http://localhost:3001");

    const socket: Socket = io(`${wsUrl}/staff`, {
      auth: { token },
      transports: ["polling", "websocket"],
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionAttempts: 10,
    });

    socket.on("connect", () => {
      if (process.env.NODE_ENV === "development") {
        console.debug("[useSocket] connected:", socket.id);
      }
    });

    socket.on("statusUpdated", (payload: StatusPayload) => {
      handlerRef.current(payload);
    });

    socket.on("connect_error", (err) => {
      if (process.env.NODE_ENV === "development") {
        console.warn("[useSocket] connection error:", err.message);
      }
    });

    socket.on("disconnect", (reason) => {
      if (process.env.NODE_ENV === "development") {
        console.debug("[useSocket] disconnected:", reason);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Intentional: the socket lifecycle is tied to component mount/unmount only.
  // `handlerRef` is a stable ref — updating it doesn't require reconnecting.
}
