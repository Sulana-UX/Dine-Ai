import { apiFetch } from "@/lib/api-client";

export interface FeedbackEntry {
  id:           number;
  rating:       number;
  comment:      string;
  orderId:      number | null;
  tableNumber:  string | null;
  customerName: string;
  chefNames:    string[];
  createdAt:    string;
}

const BASE = '/api/v1';

export const feedbackService = {
  getAll: () =>
    apiFetch<FeedbackEntry[]>(`${BASE}/feedback`),
};
