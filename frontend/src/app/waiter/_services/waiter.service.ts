import type { TableData, CompletedOrder } from "@/types";
import { apiFetch, getAuthHeader } from "@/lib/api-client";

const BASE = "/api/v1/tables";

export const waiterService = {
  getLiveStatus: () => apiFetch<TableData[]>(`${BASE}/waiter-status`),

  getMyTables: () => apiFetch<TableData[]>(`${BASE}/my-tables`),

  // date is "YYYY-MM-DD" (local); omit to default to today
  getCompleted: (date?: string) =>
    apiFetch<CompletedOrder[]>(
      `${BASE}/completed${date ? `?date=${date}` : ""}`,
    ),

  markItemServed: (itemId: number) =>
    apiFetch<{ updated: number }>(`${BASE}/items/${itemId}/serve`, {
      method: "PATCH",
    }),

  markServed: (tableNumber: string | number) =>
    apiFetch<{ updated: number }>(`${BASE}/${tableNumber}/serve`, {
      method: "PATCH",
    }),

  confirmCounterPayment: (paymentId: number, amountTendered: number) =>
    apiFetch<{ ok: boolean; changeGiven: number }>(
      `/api/v1/payments/${paymentId}/confirm-counter`,
      {
        method: "POST",
        body: JSON.stringify({ amountTendered }),
      },
    ),
};
