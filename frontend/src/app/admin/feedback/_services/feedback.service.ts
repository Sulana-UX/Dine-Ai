import { apiFetch } from "@/lib/api-client";

export interface ItemRating {
  menuItemId: number;
  name?:      string;
  rating:     number;
}

export interface FeedbackEntry {
  id:           number;
  rating:       number;
  comment:      string;
  orderId:      number | null;
  tableNumber:  string | null;
  customerName: string;
  chefNames:    string[];
  itemRatings?: ItemRating[];
  createdAt:    string;
}

const BASE = '/api/v1';

export const feedbackService = {
  getAll: () =>
    apiFetch<FeedbackEntry[]>(`${BASE}/feedback`),
};
