"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { TableData } from "@/types";
import { waiterService } from "../_services/waiter.service";

const POLL_INTERVAL_MS = 30_000;

export type FetchStatus = "loading" | "ready" | "error";

export interface WaiterLiveTablesResult {
  allTables:    TableData[];
  myTables:     TableData[];
  status:       FetchStatus;
  error:        string | null;
  /** Silent re-fetch — no loading spinner, used by socket events. */
  fetchOnce:    () => Promise<void>;
  /** Explicit refresh — shows loading state, used by pull-to-refresh. */
  refresh:      () => void;
}

export function useWaiterLiveTables(): WaiterLiveTablesResult {
  const [allTables, setAllTables] = useState<TableData[]>([]);
  const [myTables,  setMyTables]  = useState<TableData[]>([]);
  const [status,    setStatus]    = useState<FetchStatus>("loading");
  const [error,     setError]     = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const fetchOnce = useCallback(async () => {
    try {
      const [all, mine] = await Promise.all([
        waiterService.getLiveStatus(),
        waiterService.getMyTables(),
      ]);
      setAllTables(Array.isArray(all)  ? all  : []);
      setMyTables(Array.isArray(mine) ? mine : []);
      setStatus("ready");
      setError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load tables";
      setError(msg);
      setStatus("error");
    }
  }, []);

  const refresh = useCallback(() => {
    setStatus("loading");
    void fetchOnce();
  }, [fetchOnce]);

  useEffect(() => {
    void fetchOnce();
    timerRef.current = setInterval(fetchOnce, POLL_INTERVAL_MS);
    return () => clearInterval(timerRef.current);
  }, [fetchOnce]);

  return { allTables, myTables, status, error, fetchOnce, refresh };
}
