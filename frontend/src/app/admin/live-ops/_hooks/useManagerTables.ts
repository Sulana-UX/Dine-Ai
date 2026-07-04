"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import type { TableData } from "@/types";

function getAuthHeaders(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const match = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  const token = match ? decodeURIComponent(match[1]) : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function getToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export interface UseManagerTablesReturn {
  tables:               TableData[];
  loading:              boolean;
  lastUpdated:          Date | null;
  refetch:              () => void;
  allWaitersOffline:    boolean;
  dismissWaitersAlert:  () => void;
}

const POLL_INTERVAL_MS = 15_000;

export function useManagerTables(): UseManagerTablesReturn {
  const [tables,            setTables]            = useState<TableData[]>([]);
  const [loading,           setLoading]           = useState(true);
  const [lastUpdated,       setLastUpdated]       = useState<Date | null>(null);
  const [allWaitersOffline, setAllWaitersOffline] = useState(false);

  const isMounted = useRef(true);

  const fetch_ = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/tables/live-ops", {
        headers: getAuthHeaders(),
      });
      if (!isMounted.current) return;
      if (res.ok) {
        const data = await res.json() as TableData[];
        setTables(data);
        setLastUpdated(new Date());
      }
    } catch {
      // silently keep stale data
    } finally {
      if (isMounted.current) setLoading(false);
    }
  }, []);

  // Polling — initial fetch deferred into a callback so it isn't a direct setState in effect body
  useEffect(() => {
    isMounted.current = true;
    const initId  = setTimeout(() => void fetch_(), 0);
    const pollId  = setInterval(() => void fetch_(), POLL_INTERVAL_MS);
    return () => {
      isMounted.current = false;
      clearTimeout(initId);
      clearInterval(pollId);
    };
  }, [fetch_]);

  // Real-time: refetch immediately when a table becomes seated
  useEffect(() => {
    const token = getToken();
    if (!token) return;

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL ?? `http://${window.location.hostname}:3001`;
    const socket: Socket = io(`${wsUrl}/staff`, {
      auth:       { token },
      transports: ["polling", "websocket"],
    });

    socket.on("table:seated", () => {
      void fetch_();
    });

    socket.on("manager:all_waiters_offline", () => {
      setAllWaitersOffline(true);
      const audio = new Audio("/notification.mp3");
      void audio.play().catch(() => {});
    });

    return () => {
      socket.disconnect();
    };
  }, [fetch_]);

  return {
    tables,
    loading,
    lastUpdated,
    refetch: fetch_,
    allWaitersOffline,
    dismissWaitersAlert: () => setAllWaitersOffline(false),
  };
}
