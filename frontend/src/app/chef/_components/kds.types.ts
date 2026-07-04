export type Station       = "HOT" | "COLD" | "PASTRY";
export type KitchenSection = Station | "ALL";
export type KDSView       = "orders" | "stats" | "menu" | "profile";

export interface KDSOrderItem {
  name:   string;
  qty:    number;
  notes?: string;
}

export interface KDSOrder {
  id:         number;
  tableNum:   string;
  guest?:     string;
  items:      KDSOrderItem[];
  placedAt:   Date;
  station:    Station;
  chefId:     number;   // assigned chef — used for role-based filtering
  done:       boolean;
  allPending: boolean;  // true while every item is still PENDING (chef hasn't tapped yet)
  bumpedAt?:  Date;
}

export interface BatchedCard {
  batchKey:     string;   // "pending::STATION::name" | "cooking::STATION::name" | "pending_express::orderId::STATION::name" | "cooking_express::orderId::STATION::name" | "solo::itemId"
  menuItemName: string;
  totalQty:     number;
  notes:        string | null;
  tables:       string[];  // table numbers contributing to this batch
  itemIds:      number[];  // underlying KDSLiveItem IDs (for bumping)
  station:      Station;
  placedAt:     Date;      // earliest order time in the batch (for urgency)
  allPending:   boolean;   // true when every item is still PENDING
  done:         boolean;   // true when every item is READY or SERVED
  isExpress:    boolean;   // true when any item in the batch has express priority
}

export interface DrinkOrder {
  id:       number;
  tableNum: string;
  items:    string[];
  placedAt: Date;
  done:     boolean;
}

export interface WaiterCall {
  id:       number;
  tableNum: string;
  message:  string;
  time:     Date;
  resolved: boolean;
}

export interface ChefProfile {
  id:         number;      // matches KDSOrder.chefId
  name:       string;
  email:      string;
  section:    KitchenSection;
  initials:   string;
  shiftStart: Date;
}
