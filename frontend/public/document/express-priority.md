# Express Priority — Feature Documentation

Express Priority is a paid line-jumping feature: a customer can pay a flat
surcharge to have their order treated as top priority in the kitchen queue
instead of being served in normal chronological order. This document traces
the feature end-to-end through the frontend codebase — from the toggle in
the customer's cart to the visual indicators on the Chef (KDS) and Waiter
dashboards.

All paths are relative to `frontend/src/`.

---

## 1. Overview of the flow

1. **Customer** opens the cart, taps the "Express Priority" toggle, confirms
   a fee-disclosure dialog, and places the order with `isExpress: true`.
2. **useCartStore** attaches `isExpress` to every order line and adds the
   flat `expressFee` to the order total (once per order, not per item).
3. The order is emitted to the backend over the socket (`new_order` /
   `add_to_order`); the backend is the source of truth for persisting the
   flag and rebroadcasting it.
4. **Chef (KDS)** receives items with `isExpress: true` via socket events.
   `useKDSStore` sorts express items to the front of the queue, and
   `KDSDashboard` gives express items their own per-order card (they never
   batch with other orders) so they're visually pinned at the top of their
   station column.
5. **OrderCard** (the KDS card UI) renders a pulsing gold "Express" badge and
   an animated gold priority bar instead of the normal urgency-color bar.
6. **Waiter** dashboard shows a gold "Express Order — Priority Delivery"
   banner on any table with an express item, and tags individual express
   items inline.
7. **Checkout / receipt** screens recompute and display the express fee
   (split evenly across guests in a group order) and render a gold-accented
   receipt instead of the standard emerald one.
8. **Admin settings** exposes the express fee amount as a configurable flat
   fee (`expressFee`), fetched at runtime via `useStoreSettings`.

---

## 2. Relevant frontend files

| File | Role |
|---|---|
| `store/useCartStore.ts` | Owns `EXPRESS_FEE` fallback constant, attaches `isExpress` to order payloads, computes order total including the fee, decides whether the fee is charged again on "add to order". |
| `hooks/useStoreSettings.ts` | Fetches the admin-configured `expressFee` (and other store settings) from `/api/v1/store-settings`; falls back to defaults (`expressFee: 700`) on error. |
| `app/customer/menu/_components/CartModal.tsx` | Customer-facing UI: the Express toggle button, the `ExpressDialog` fee-disclosure confirmation modal, the cart summary line item, propagating `isExpress` through order placement and to the receipt screens, and the "inherit express from original order" logic when adding items to an already-placed order. |
| `app/customer/menu/_components/CheckoutScreen.tsx` | Computes/display the express fee on the bill, `buildGuestBills()` splits the fee evenly across guests in a group order, and the receipt (`PaidScreen`) switches to a gold color scheme (`ex` flag) when express is active. |
| `types/index.ts` | Declares `OrderItem.isExpress?: boolean` — the shared type used for order items across the app. |
| `store/useKDSStore.ts` | `KDSLiveItem.isExpress`; `sortByPriority()` sorts express items ahead of all non-express items (then by acceptance time) — this is the actual queue-jumping logic on the kitchen side. |
| `hooks/useKDSRealtime.ts` | Wires the KDS socket connection; receives `isExpress` on new items (`queue:new_item`) and listens for `queue:reordered` (emitted by the backend whenever an express flag is toggled, since that changes queue order). |
| `app/chef/_components/kds.types.ts` | `BatchedCard.isExpress` — true if any item in a batched card is express; documents the special `pending_express::` / `cooking_express::` batch-key convention. |
| `app/chef/_components/KDSDashboard.tsx` | Builds `batchedCards` from the live KDS queue. Express items are deliberately excluded from normal name-based batching — they get a unique per-order batch key so each express order renders as its own individual card instead of being merged with other tables' identical dishes. |
| `app/chef/_components/OrderCard.tsx` | Renders each KDS card. Shows an animated pulsing gold top bar (`Express priority bar — overrides urgency bar`) and a pulsing gold "Express" pill badge instead of the normal urgency-based coloring when `batch.isExpress` is true. |
| `app/chef/_components/StationColumn.tsx` | Renders the list of `OrderCard`s per kitchen station; no express-specific logic itself, but is the container that visually surfaces the pinned express cards at the top since `KDSDashboard` produces them as distinct, unbatched entries. |
| `app/waiter/_components/WaiterTableCard.tsx` | `hasExpress` flag per table; renders a gold "Express Order — Priority Delivery" banner on the table card, and an inline gold "Express" tag next to any express line item. |
| `app/admin/settings/_components/StoreSettingsClient.tsx` | Admin UI field ("Express Priority Fee") for configuring the flat surcharge amount that gets persisted to store settings and read back by `useStoreSettings`. |

---

## 3. Data model

`isExpress: boolean` is carried on individual order items (not just the
order as a whole) in every relevant type:

- `types/index.ts` → `OrderItem.isExpress?: boolean`
- `store/useCartStore.ts` → `OrderLinePayload.isExpress`, `OrderItemStatus.isExpress?`
- `store/useKDSStore.ts` → `KDSLiveItem.isExpress: boolean`
- `app/chef/_components/kds.types.ts` → `BatchedCard.isExpress: boolean` (derived: true if *any* item in the batch is express)

Carrying the flag per-item (rather than per-order) is what lets
"add to order" append new express items that match the original order's
express status (see §5), and lets the KDS treat each item independently
when building batches.

The fee itself is not part of the per-item data — it's a flat, per-order
(or per-order-in-a-group, split evenly) charge sourced from
`StoreSettings.expressFee`.

---

## 4. Customer side — toggling Express and paying the fee

### 4.1 The toggle (`CartModal.tsx`)

Inside `CartScreen`, a toggle button in the cart summary switches
`isExpress` state:

```tsx
<button
  onClick={() => isExpress ? onToggleExpress(false) : setShowExpressDialog(true)}
  ...
>
```

- Turning Express **off** is immediate (no confirmation needed).
- Turning Express **on** first opens `ExpressDialog` — a confirmation
  modal explaining the surcharge and showing the fee amount — and only
  calls `onToggleExpress(true)` if the customer taps "Add Express".

### 4.2 Fee disclosure dialog (`ExpressDialog` in `CartModal.tsx`)

A modal component that explains: *"Your order jumps to the top of the
kitchen queue — ideal when the restaurant is busy and you're short on
time,"* then shows the surcharge amount (`settings.expressFee`) and two
actions: "Add Express · +Rs. X" (confirm) or "No thanks" (decline).

### 4.3 Cart total calculation (`CartModal.tsx` → `CartScreen`)

```tsx
const expressFee = settings.expressFee;
const total = subtotal + serviceCharge + tax + (isExpress ? expressFee : 0);
```

The fee amount itself is pulled at runtime from `useStoreSettings()`
(`hooks/useStoreSettings.ts`), which fetches `/api/v1/store-settings` and
falls back to a hardcoded default of `700` if the request fails. A
duplicate constant `EXPRESS_FEE = 700` also exists in
`store/useCartStore.ts` as a fallback used inside the store itself (see
§4.4) — the store cannot call the `useStoreSettings` hook because it isn't
a React component, so it keeps its own default in sync with the admin
default.

### 4.4 Placing the order (`useCartStore.ts` → `placeOrder`)

```ts
placeOrder: (socket, isExpress = false) => {
  ...
  const items: OrderLinePayload[] = entries.map((e) => ({
    ...
    isExpress,
    ...
  }));

  const baseTotal = cartTotal(entries);
  // Never charge the express fee again on add-to-order (active order = appending to existing order)
  const hasActiveOrder = orderId && (orderStatus === "confirmed" || orderStatus === "checkout");
  const orderTotal = baseTotal + (isExpress && !hasActiveOrder ? EXPRESS_FEE : 0);
  ...
}
```

Key behavior:
- Every order line gets the same `isExpress` value (the whole order is
  express or not — there's no per-dish express selection from the
  customer's perspective).
- The express fee is charged **once per newly-placed order**, never again
  when appending more items to an order that's already confirmed
  (`hasActiveOrder` guard) — otherwise a customer adding a drink later would
  be charged the surcharge twice.

### 4.5 Adding items to an existing order (`CartModal.tsx` → `handlePlaceNewItems`)

```tsx
// Inherit express from the original order so add-to-order items join the same express queue
const inheritExpress = orderItems.some((oi: OrderItemStatus) => oi.isExpress === true);
handlePlaceOrder(inheritExpress);
```

If the original order was express, any new items added mid-meal
automatically inherit `isExpress: true` so they queue-jump alongside the
rest of the order (and, per §4.4, are not charged the fee a second time).

---

## 5. Checkout / receipt — fee display and splitting

`CheckoutScreen.tsx` recomputes the express fee independently of the cart
(since the customer may be viewing checkout well after placing the order):

```ts
// Detect express from orderItems if the prop isn't available
const expressActive = isExpress || orderItems.some((i) => i.isExpress);
const expressFee = expressActive ? settings.expressFee : 0;
```

### 5.1 Splitting across a group order (`buildGuestBills`)

```ts
// Express fee is split equally among the people who actually ordered.
const expressFeeEach = isExpress ? settings.expressFee / Math.max(1, map.size) : 0;
```

Each guest's individual bill (`GuestBill.expressFee`) gets an equal share
of the flat fee, based on the number of distinct guests who ordered
(`map.size`), not the live socket member count — so a guest disconnecting
after paying doesn't change the split for everyone else.

### 5.2 Receipt styling (`PaidScreen` in `CheckoutScreen.tsx`)

```ts
const ex = isExpress || displayExpressFee > 0;
/* colour tokens — gold (express) vs emerald (standard) */
const C = ex ? { accent: "#C9A84C", ... } : { ... };
```

The final receipt swaps its entire accent color scheme to gold when
express was active, and adds an "⚡ Express Fee" row to the itemized
breakdown.

---

## 6. Kitchen side — the actual queue-jumping logic

This is where "priority" is enforced, not just displayed.

### 6.1 Sorting (`useKDSStore.ts` → `sortByPriority`)

```ts
function sortByPriority(items: KDSLiveItem[]): KDSLiveItem[] {
  return [...items].sort((a, b) => {
    if (a.isExpress !== b.isExpress) return a.isExpress ? -1 : 1;
    const at = a.acceptedAt ? new Date(a.acceptedAt).getTime() : Infinity;
    const bt = b.acceptedAt ? new Date(b.acceptedAt).getTime() : Infinity;
    return at - bt;
  });
}
```

All express items sort before all non-express items, regardless of order
placement time. Within each group (express / non-express), items are then
sorted by `acceptedAt` (items not yet accepted sort last within their
group, via `Infinity`). This function runs on `setQueue`, `addItems`, and
`reorderQueue` — i.e. every time the live queue is rebuilt.

### 6.2 Re-sorting on toggle (`useKDSRealtime.ts`)

```ts
// Express flag toggled — server sends the fully re-sorted queue
socket.on("queue:reordered", (items: KDSLiveItem[]) => reorderQueue(items));
```

The backend owns the express toggle mutation and pushes a fully re-sorted
queue back down; the frontend never re-derives ordering itself from a
partial update for this event. (The hook's doc comment also notes the
imperative emit shape for toggling: `socket.emit("item:set_express", { itemId, isExpress })`.)

### 6.3 Batching behavior (`KDSDashboard.tsx` → `batchedCards`)

Normally, identical PENDING or COOKING dishes across multiple tables are
grouped ("batched") into one card so the chef can cook them together. Express
items are deliberately exempted from this:

```ts
// Express items never batch with other orders — give them a per-order key so
// they appear as individual cards pinned to the top of the queue.
batchKey = item.isExpress
  ? `pending_express::${item.orderId}::${station}::${item.menuItemName}`
  : `pending::${station}::${item.menuItemName}`;
```

(and the equivalent `cooking_express::${orderId}::...` key once the item
moves to QUEUED/COOKING). Including `orderId` in the key guarantees each
express order gets its own card even if two different tables order the same
express dish, so it can't get lost inside a shared batch card.

If any item within a batch is express, the whole batch is flagged express
(`if (item.isExpress) existing.isExpress = true;`), though in practice this
only matters for solo/notes-based cards since express items don't batch by
name.

### 6.4 Card UI (`OrderCard.tsx`)

```tsx
{/* Express priority bar — overrides urgency bar */}
{batch.isExpress ? (
  <motion.div className="h-[3px] w-full flex-shrink-0"
    style={{ background: "linear-gradient(90deg, #f59e0b, #fbbf24, #f59e0b)" }}
    animate={{ opacity: [1, 0.5, 1] }} ... />
) : urgency.barColor !== "transparent" && ( /* normal urgency bar */ )}
```

Express status visually **overrides** the normal age/urgency indicator bar
(which would otherwise turn amber → orange → red as a ticket ages). Express
cards always show the pulsing gold bar and a pulsing gold "⚡ Express" badge
in the card header, regardless of how old the ticket is.

`StationColumn.tsx` has no express-specific logic — it simply renders the
list of `OrderCard`s it's given, so express cards appear at the top of
their station because `useKDSStore`'s `sortByPriority` already ordered the
underlying queue before `KDSDashboard` grouped it into batches.

---

## 7. Waiter side — visibility only (no logic)

`WaiterTableCard.tsx` surfaces express status for front-of-house awareness;
it does not affect any ordering/priority logic itself:

```ts
const hasExpress = isOccupied && table.orderItems.some((i) => i.isExpress);
```

```tsx
{hasExpress && (
  <div className="... bg-gradient-to-r from-amber-400 to-yellow-400">
    <Zap .../><span>Express Order — Priority Delivery</span>
  </div>
)}
```

A gold banner appears on the whole table card if any item is express, and
individual express line items get an inline "Express" tag (hidden once
`isServed`, since urgency no longer matters at that point).

---

## 8. Admin configuration

`app/admin/settings/_components/StoreSettingsClient.tsx` exposes a single
numeric field, "Express Priority Fee" ("Flat fee charged when a customer
opts for express queue priority"), bound to `form.expressFee`. Saving
`POST`s it to the store-settings endpoint; `useStoreSettings.ts` is what
every customer-facing component reads it back through (with `700` as the
built-in default if the admin has never set one / the fetch fails).

---

## 9. Quick reference — key constants & functions

| Symbol | Location | Purpose |
|---|---|---|
| `EXPRESS_FEE = 700` | `store/useCartStore.ts` | Store-internal fallback fee (can't use the `useStoreSettings` hook outside a component). |
| `DEFAULTS.expressFee = 700` | `hooks/useStoreSettings.ts` | Fallback fee for all UI components. |
| `sortByPriority()` | `store/useKDSStore.ts` | The actual queue-jumping comparator: express-first, then by `acceptedAt`. |
| `buildGuestBills()` | `app/customer/menu/_components/CheckoutScreen.tsx` | Splits the flat express fee evenly across guests in a group order. |
| `pending_express::` / `cooking_express::` batch keys | `app/chef/_components/KDSDashboard.tsx` | Prevents express items from batching with other tables' orders. |
