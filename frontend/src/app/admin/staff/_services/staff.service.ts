import { apiFetch } from "@/lib/api-client";

export type Role = 'MANAGER' | 'CHEF' | 'WAITER';
export type KitchenSection = 'HOT' | 'COLD' | 'PASTRY';

export interface StaffMember {
  id: number;
  name: string;
  email: string;
  role: Role;
  phone: string | null;
  profilePic: string | null;
  kitchenSection: KitchenSection | null;
  isOnline: boolean;
  isSuspended: boolean;
  currentQueueTime: number;
  createdAt: string;
}

export interface ChefPerformance {
  name: string;
  chefId: number;
  completedItems: number;
  avgPrepTimeSeconds: number | null;
}

export interface ActivityLog {
  id: number;
  userId: number | null;
  action: string;
  details: string | null;
  createdAt: string;
  User: { id: number; name: string; role: string } | null;
}

const BASE = '/api/v1';

export const staffService = {
  getAll: () =>
    apiFetch<StaffMember[]>(`${BASE}/staff`),

  create: (data: { name: string; email: string; role: Role; phone?: string; kitchenSection?: KitchenSection }) =>
    apiFetch<StaffMember>(`${BASE}/staff`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: { name?: string; role?: Role; phone?: string; kitchenSection?: KitchenSection | null }) =>
    apiFetch<StaffMember>(`${BASE}/staff/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  suspend: (id: number) =>
    apiFetch<StaffMember>(`${BASE}/staff/${id}/suspend`, { method: 'PATCH' }),

  restore: (id: number) =>
    apiFetch<StaffMember>(`${BASE}/staff/${id}/restore`, { method: 'PATCH' }),

  remove: (id: number) =>
    apiFetch<{ success: boolean }>(`${BASE}/staff/${id}`, { method: 'DELETE' }),

  getPerformance: () =>
    apiFetch<ChefPerformance[]>(`${BASE}/staff/performance`),

  getLogs: (limit = 30) =>
    apiFetch<ActivityLog[]>(`${BASE}/audit-logs?limit=${limit}`),
};
