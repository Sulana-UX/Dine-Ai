// ─── Shared domain types ──────────────────────────────────────────────────────
// Imported via the @/* alias: import type { TableData } from "@/types"

// ── Menu ──────────────────────────────────────────────────────────────────────

export type MenuCategory =
  | "MAIN_COURSE"
  | "FAST_FOOD"
  | "APPETIZERS"
  | "DESSERTS"
  | "DRINKS";

export interface MenuItem {
  id:                number;
  name:              string;
  description?:      string;
  price:             number;
  imageUrl?:         string;
  category:          MenuCategory;
  estimatedPrepTime: number;
  aiTags:            string[];
  isAvailable:       boolean;
  isDeleted:         boolean;
  timeSlots:         string[];
  weatherTags:       string[];
}

export interface MenuItemFormData {
  name:              string;
  description:       string;
  price:             number;
  category:          MenuCategory | "";
  estimatedPrepTime: number;
  imageUrl:          string;
  aiTags:            string[];
  timeSlots:         string[];
  weatherTags:       string[];
  isAvailable:       boolean;
}

export interface AiGeneratedTags {
  aiTags:      string[];
  timeSlots:   string[];
  weatherTags: string[];
}

export type TableStatus =
  | "AVAILABLE"
  | "SEATED"
  | "ORDERED"
  | "PREPARING"
  | "READY"
  | "PAID";

export type ItemStatus = "PENDING" | "QUEUED" | "COOKING" | "READY" | "SERVED" | "CANCELLED";

export interface OrderItem {
  id?:            number;
  name:           string;
  quantity:       number;
  notes?:         string;
  status?:        ItemStatus;
  isExpress?:     boolean;
  guestNickname?: string;
}

export interface TableData {
  id:                   string;
  tableNumber:          string | number;
  seats:                number;
  status:               TableStatus;
  statusSince:          string;       // ISO 8601 — when this status began
  orderItems:           OrderItem[];
  waiterCall:           boolean;
  hasPaid?:             boolean;      // true = Payment record exists for this session
  orderId?:             string;
  assignedWaiterIds?:   number[];
  assignedWaiterNames?: string[];
}

export interface CompletedPayment {
  nickname:  string;
  amount:    number;
  method:    string;
  splitType: string;
}

// A fully-paid table session from a past day — returned by GET /tables/completed.
export interface CompletedOrder {
  id:          string;
  tableNumber: string | number;
  orderId?:    string;
  completedAt: string;       // ISO 8601 — TableSession.endedAt
  items:       OrderItem[];
  total:       number;
  members?:    string[];           // nicknames of everyone seated at the table
  payments?:   CompletedPayment[]; // per-guest payment breakdown
}
