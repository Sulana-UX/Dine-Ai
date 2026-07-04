import { apiFetch } from "@/lib/api-client";

export interface RestaurantTable {
  id: number;
  tableNumber: string;
  qrCodeUrl: string | null;
  isActive: boolean;
  createdAt: string;
}

const BASE = "/api/v1/tables";

export const tablesService = {
  getAll: () => apiFetch<RestaurantTable[]>(BASE),

  create: (tableNumber: string) =>
    apiFetch<RestaurantTable>(BASE, {
      method: "POST",
      body: JSON.stringify({ tableNumber }),
    }),

  updateQr: (id: number, qrCodeUrl: string) =>
    apiFetch<RestaurantTable>(`${BASE}/${id}/qr`, {
      method: "PATCH",
      body: JSON.stringify({ qrCodeUrl }),
    }),

  deactivate: (id: number) =>
    apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" }),
};
