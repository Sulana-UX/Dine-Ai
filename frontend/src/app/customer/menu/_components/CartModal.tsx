"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShoppingCart, X, Plus, Minus, ImageIcon, UtensilsCrossed, CheckCircle, XCircle, Loader2, AlertTriangle, MinusCircle, Zap, QrCode, ScanLine } from "lucide-react";
import type { Socket } from "socket.io-client";
import {
  useCartStore,
  cartTotal,
  cartCount,
  type CartEntry,
  type OrderConfirmedPayload,
  type OrderItemStatus,
} from "@/store/useCartStore";
import { useStoreSettings, type StoreSettings } from "@/hooks/useStoreSettings";
import { type ThemePalette, getThemePalette } from "@/lib/themePalettes";
import CheckoutScreen, { WaitingForWaiterScreen, PaidScreen, buildGuestBills, type SplitType, type FeedbackData } from "./CheckoutScreen";

// ── Per-item kitchen status display ───────────────────────────────────────────

const STATUS_META: Record<string, { dot: string; label: string; color: string; pulse?: boolean }> = {
  PENDING:   { dot: "rgba(100,116,139,0.80)", label: "Waiting",    color: "rgba(148,163,184,0.65)" },
  QUEUED:    { dot: "rgba(217,119,6,0.90)",   label: "Queued",     color: "rgba(251,191,36,0.80)" },
  COOKING:   { dot: "rgba(249,115,22,0.90)",  label: "In kitchen", color: "rgba(253,186,116,0.90)", pulse: true },
  READY:     { dot: "rgba(34,197,94,0.90)",   label: "Ready ✓",   color: "rgba(134,239,172,0.90)" },
  SERVED:    { dot: "rgba(100,116,139,0.45)", label: "Served",     color: "rgba(148,163,184,0.40)" },
  CANCELLED: { dot: "rgba(239,68,68,0.55)",   label: "Cancelled",  color: "rgba(252,165,165,0.55)" },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

const lkr = (n: number) => `Rs. ${n.toFixed(2)}`;

// ── Express confirmation dialog ───────────────────────────────────────────────

function ExpressDialog({ onAgree, onDecline, expressFee, theme }: { onAgree: () => void; onDecline: () => void; expressFee: number; theme: ThemePalette }) {
  return (
    <motion.div
      className="absolute inset-0 z-10 flex items-end sm:items-center justify-center p-4 font-poppins"
      style={{ background: "rgba(0,0,0,0.70)", backdropFilter: "blur(6px)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      <motion.div
        className="w-full max-w-sm rounded-3xl p-6 flex flex-col gap-5"
        style={{
          background: theme.isLight ? "rgba(255,255,255,0.98)" : (theme.bodyBg === "#0a0806" ? "rgba(18,16,12,0.98)" : theme.bodyBg),
          border:     `1px solid ${theme.primary}40`,
          boxShadow:  `0 24px 60px rgba(0,0,0,0.80), 0 0 30px ${theme.glowColor}`,
        }}
        initial={{ y: 40, scale: 0.94, opacity: 0 }}
        animate={{ y: 0,  scale: 1,    opacity: 1 }}
        exit={{    y: 40, scale: 0.94, opacity: 0 }}
        transition={{ type: "spring", stiffness: 340, damping: 28 }}
      >
        {/* Icon */}
        <div className="flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
            style={{ background: theme.lightBg, border: `1px solid ${theme.primary}45` }}
          >
            <Zap className="w-5 h-5" style={{ color: theme.primary }} strokeWidth={2.5} />
          </div>
          <h3 className="text-[17px] font-black" style={{ color: theme.headingColor }}>
            Express Priority
          </h3>
        </div>

        {/* Explanation */}
        <p className="text-[13px] leading-relaxed" style={{ color: theme.subtextColor }}>
          Your order jumps to the <span style={{ color: theme.textColor, fontWeight: 700 }}>top of the kitchen queue</span> — ideal when the restaurant is busy and you&apos;re short on time.
        </p>

        {/* Fee callout */}
        <div
          className="flex items-center justify-between px-4 py-3 rounded-2xl"
          style={{ background: theme.lightBg, border: `1px solid ${theme.primary}30` }}
        >
          <span className="text-[12px] font-semibold" style={{ color: theme.textColor }}>
            Express surcharge
          </span>
          <span className="text-[15px] font-black" style={{ color: theme.textColor }}>+{lkr(expressFee)}</span>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2.5">
          <button
            onClick={onAgree}
            className="w-full py-3.5 rounded-2xl text-[14px] font-black text-white active:scale-[0.98] transition-transform"
            style={{
              background: `linear-gradient(135deg, ${theme.secondary}, ${theme.primary})`,
              boxShadow:  `0 4px 16px ${theme.glowColor}`,
            }}
          >
            Add Express · +{lkr(expressFee)}
          </button>
          <button
            onClick={onDecline}
            className="w-full py-2.5 text-[13px] font-semibold"
            style={{ color: theme.mutedColor }}
          >
            No thanks
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Order-flow screens ────────────────────────────────────────────────────────

function CartScreen({
  onClose, onPlace,
  groupEntries, onGroupInc, onGroupDec, onGroupRemove,
  groupOrderingBy,
  isExpress, onToggleExpress, showExpressDialog, setShowExpressDialog,
  settings,
  theme,
}: {
  onClose:              () => void;
  onPlace:              () => void;
  groupEntries?:        CartEntry[];
  onGroupInc?:          (itemId: number, addedBy?: string) => void;
  onGroupDec?:          (itemId: number, addedBy?: string) => void;
  onGroupRemove?:       (itemId: number, addedBy?: string) => void;
  groupOrderingBy?:     string | null;
  isExpress:            boolean;
  onToggleExpress:      (v: boolean) => void;
  showExpressDialog:    boolean;
  setShowExpressDialog: (v: boolean) => void;
  settings:             StoreSettings;
  theme:                ThemePalette;
}) {
  const { entries: storeEntries, incrementItem, decrementItem, removeItem } = useCartStore();
  const [minOrderError, setMinOrderError] = useState("");
  const entries        = groupEntries ?? storeEntries;
  const subtotal       = cartTotal(entries);
  const serviceCharge  = subtotal * (settings.serviceCharge / 100);
  const tax            = subtotal * (settings.taxRate / 100);
  const expressFee     = settings.expressFee;
  const total          = subtotal + serviceCharge + tax + (isExpress ? expressFee : 0);
  const qty            = cartCount(entries);

  function handlePlace() {
    if (subtotal < settings.minimumOrderAmount && settings.minimumOrderAmount > 0) {
      setMinOrderError(
        `Minimum order is ${lkr(settings.minimumOrderAmount)}. Add ${lkr(settings.minimumOrderAmount - subtotal)} more to proceed.`
      );
      return;
    }
    setMinOrderError("");
    onPlace();
  }

  return (
    <motion.div
      key="cart"
      className="flex flex-col min-h-0 font-poppins"
      style={{ height: "100%", flex: "1 1 0" }}
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 pt-5 pb-4 flex-shrink-0"
        style={{ borderBottom: `1px solid ${theme.isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.07)"}` }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: theme.lightBg, border: `1px solid ${theme.primary}40` }}
          >
            <ShoppingCart className="w-4 h-4" style={{ color: theme.primary }} strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-[15px] font-black leading-none" style={{ color: theme.headingColor }}>
              Your Order
            </h2>
            {qty > 0 && (
              <p className="text-[10px] mt-0.5" style={{ color: theme.mutedColor }}>
                {qty} item{qty > 1 ? "s" : ""} selected
              </p>
            )}
          </div>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
          style={{ background: theme.pillBg, color: theme.mutedColor }}
        >
          <X className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5 min-h-0">
        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
            <UtensilsCrossed className="w-14 h-14" style={{ color: theme.mutedColor, opacity: 0.4 }} strokeWidth={1.5} />
            <p className="text-[14px] font-bold" style={{ color: theme.mutedColor }}>
              Your cart is empty
            </p>
            <p className="text-[12px]" style={{ color: theme.mutedColor, opacity: 0.7 }}>
              Browse the menu and add something delicious
            </p>
          </div>
        ) : (
          entries.map((entry) => {
            const { item, qty: q, addedBy } = entry;
            const rowKey = `${item.id}-${addedBy ?? "solo"}`;
            const handleInc = onGroupInc
              ? () => onGroupInc(item.id, addedBy)
              : () => incrementItem(item.id);
            const handleDec = onGroupDec
              ? () => onGroupDec(item.id, addedBy)
              : () => decrementItem(item.id);
            const handleRem = onGroupRemove
              ? () => onGroupRemove(item.id, addedBy)
              : () => removeItem(item.id);

            return (
              <div
                key={rowKey}
                className="flex items-center gap-3 p-2.5 rounded-2xl"
                style={{
                  background: theme.isLight ? "rgba(0,0,0,0.02)" : "rgba(255,255,255,0.03)",
                  border:     `1px solid ${theme.isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)"}`,
                }}
              >
                <div
                  className="rounded-xl overflow-hidden flex-shrink-0"
                  style={{ width: 52, height: 52, background: theme.isLight ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.05)" }}
                >
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-5 h-5" style={{ color: theme.mutedColor }} />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-[13px] font-bold truncate" style={{ color: theme.headingColor }}>
                      {item.name}
                    </p>
                    {addedBy && (
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0"
                        style={{
                          background: theme.lightBg,
                          color:      theme.textColor,
                          border:     `1px solid ${theme.primary}30`,
                        }}
                      >
                        {addedBy}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] mt-0.5" style={{ color: theme.mutedColor }}>
                    {lkr(item.price)} each
                  </p>
                  <p className="text-[13px] font-black mt-0.5" style={{ color: theme.textColor }}>
                    {lkr(item.price * q)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <div
                    className="flex items-center rounded-xl overflow-hidden"
                    style={{ background: theme.pillBg }}
                  >
                    <button
                      onClick={handleDec}
                      className="w-8 h-8 flex items-center justify-center active:scale-75 transition-transform"
                      style={{ color: theme.mutedColor }}
                    >
                      <Minus className="w-3 h-3" strokeWidth={2.5} />
                    </button>
                    <span className="w-6 text-center text-[13px] font-black select-none" style={{ color: theme.headingColor }}>
                      {q}
                    </span>
                    <button
                      onClick={handleInc}
                      className="w-8 h-8 flex items-center justify-center active:scale-75 transition-transform"
                      style={{ color: theme.mutedColor }}
                    >
                      <Plus className="w-3 h-3" strokeWidth={2.5} />
                    </button>
                  </div>
                  <button
                    onClick={handleRem}
                    className="w-8 h-8 flex items-center justify-center rounded-xl active:scale-90 transition-transform"
                    style={{ color: "rgba(239,68,68,0.65)" }}
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Summary + CTA */}
      {entries.length > 0 && (
        <div
          className="px-5 pt-4 pb-5 flex-shrink-0 space-y-4"
          style={{ borderTop: `1px solid ${theme.isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.07)"}` }}
        >
          {/* Express toggle */}
          <button
            onClick={() => isExpress ? onToggleExpress(false) : setShowExpressDialog(true)}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all active:scale-[0.98]"
            style={isExpress ? {
              background: theme.lightBg,
              border:     `1px solid ${theme.primary}50`,
            } : {
              background: theme.pillBg,
              border:     `1px solid ${theme.isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.08)"}`,
            }}
          >
            <Zap
              className="w-4 h-4 flex-shrink-0"
              strokeWidth={2.5}
              style={{ color: isExpress ? theme.primary : theme.mutedColor }}
            />
            <div className="flex-1 text-left">
              <p className="text-[12px] font-black" style={{ color: isExpress ? theme.textColor : theme.subtextColor }}>
                Express Priority
              </p>
              <p className="text-[10px]" style={{ color: isExpress ? `${theme.primary}bb` : theme.mutedColor }}>
                {isExpress ? "Top of the queue · tap to remove" : `Jump the kitchen queue · +${lkr(expressFee)}`}
              </p>
            </div>
            <div
              className="w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all"
              style={isExpress ? {
                background:   theme.primary,
                borderColor:  theme.primary,
              } : {
                background:   "transparent",
                borderColor:  theme.isLight ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.20)",
              }}
            >
              {isExpress && <div className="w-2 h-2 rounded-full bg-white" />}
            </div>
          </button>

          <div className="space-y-2">
            <div className="flex justify-between text-[12px]" style={{ color: theme.mutedColor }}>
              <span>Subtotal</span><span>{lkr(subtotal)}</span>
            </div>
            {settings.serviceCharge > 0 && (
              <div className="flex justify-between text-[12px]" style={{ color: theme.mutedColor }}>
                <span>Service Charge ({settings.serviceCharge}%)</span><span>{lkr(serviceCharge)}</span>
              </div>
            )}
            {settings.taxRate > 0 && (
              <div className="flex justify-between text-[12px]" style={{ color: theme.mutedColor }}>
                <span>Tax / VAT ({settings.taxRate}%)</span><span>{lkr(tax)}</span>
              </div>
            )}
            {isExpress && (
              <div className="flex justify-between text-[12px]" style={{ color: theme.textColor }}>
                <span>Express Priority</span><span>+{lkr(expressFee)}</span>
              </div>
            )}
            <div
              className="flex justify-between text-[16px] font-black pt-2.5"
              style={{ borderTop: `1px solid ${theme.isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.07)"}`, color: theme.headingColor }}
            >
              <span>Total</span>
              <span style={{ color: theme.textColor }}>{lkr(total)}</span>
            </div>
          </div>

          {groupOrderingBy && (
            <div
              className="flex items-center gap-2.5 px-4 py-3 rounded-2xl"
              style={{ background: theme.lightBg, border: `1px solid ${theme.primary}30` }}
            >
              <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" style={{ color: theme.primary }} strokeWidth={2} />
              <p className="text-[12px] font-semibold" style={{ color: theme.textColor }}>
                {groupOrderingBy} is placing the order…
              </p>
            </div>
          )}
          {minOrderError && (
            <div
              className="flex items-start gap-2.5 px-4 py-3 rounded-2xl"
              style={{ background: "rgba(239,68,68,0.10)", border: "1px solid rgba(239,68,68,0.25)" }}
            >
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" strokeWidth={2} />
              <p className="text-[12px] font-semibold" style={{ color: "rgba(252,165,165,0.90)" }}>
                {minOrderError}
              </p>
            </div>
          )}
          <button
            onClick={handlePlace}
            disabled={!!groupOrderingBy}
            className="w-full py-4 rounded-2xl text-[15px] font-black text-white active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: `linear-gradient(135deg, ${theme.secondary}, ${theme.primary})`,
              boxShadow:  groupOrderingBy ? "none" : `0 6px 28px ${theme.glowColor}`,
            }}
          >
            {groupOrderingBy ? `${groupOrderingBy} is placing…` : `Place Order · ${lkr(total)}`}
          </button>
          <p className="text-center text-[10px]" style={{ color: theme.mutedColor }}>
            Pre-payment model · Your order is live the moment you confirm
          </p>
        </div>
      )}

      {/* Express confirmation dialog */}
      <AnimatePresence>
        {showExpressDialog && (
          <ExpressDialog
            theme={theme}
            onAgree={() => { onToggleExpress(true); setShowExpressDialog(false); }}
            onDecline={() => setShowExpressDialog(false)}
            expressFee={expressFee}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function PendingScreen({ theme: customTheme }: { theme?: ThemePalette }) {
  const theme = customTheme ?? getThemePalette("SUNSET_ORANGE");
  return (
    <motion.div
      key="pending"
      className="flex flex-col items-center justify-center flex-1 gap-6 px-8 py-12 font-poppins"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      {/* Pulsing rings */}
      <div className="relative flex items-center justify-center">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute rounded-full border"
            style={{
              width:        64 + i * 32,
              height:       64 + i * 32,
              borderColor:  `${theme.primary}${Math.round((0.35 - i * 0.10) * 255).toString(16)}`,
            }}
            animate={{ scale: [1, 1.12, 1], opacity: [0.6, 0.15, 0.6] }}
            transition={{
              duration:   1.8,
              ease:       "easeInOut",
              repeat:     Infinity,
              delay:      i * 0.28,
            }}
          />
        ))}
        <div
          className="relative z-10 w-16 h-16 rounded-full flex items-center justify-center"
          style={{ background: theme.lightBg, border: `1px solid ${theme.primary}35` }}
        >
          <Loader2 className="w-7 h-7 animate-spin" style={{ color: theme.primary }} strokeWidth={2} />
        </div>
      </div>

      <div className="text-center space-y-2">
        <h3 className="text-[17px] font-black" style={{ color: theme.headingColor }}>
          Sending your order…
        </h3>
        <p className="text-[12px]" style={{ color: theme.mutedColor }}>
          Confirming with the kitchen · Please wait
        </p>
      </div>
    </motion.div>
  );
}

function ConfirmedScreen({
  onClose, cancelError, onClearCancelError, onCancelItem, onOrderMore, onPlaceNewItems, onCheckout,
  groupEntries, isAddingToOrder, settings, theme,
}: {
  onClose:            () => void;
  cancelError:        string | null;
  onClearCancelError: () => void;
  onCancelItem:       (orderItemId: number) => void;
  onOrderMore:        () => void;
  onPlaceNewItems:    () => void;
  onCheckout:         () => void;
  groupEntries?:      CartEntry[];
  isAddingToOrder?:   boolean;
  settings:           StoreSettings;
  theme:              ThemePalette;
}) {
  const { orderId, estimatedWait, tableNumber, confirmedEntries, orderItems, entries, guestNickname } = useCartStore();

  const rateMultiplier = 1 + (settings.taxRate + settings.serviceCharge) / 100;

  const grandSubtotal = cartTotal(confirmedEntries);
  const grandTotal    = grandSubtotal * rateMultiplier;

  // In group mode, "new items to add" come from the group cart; fall back to solo Zustand entries
  const pendingEntries  = (groupEntries && groupEntries.length > 0) ? groupEntries : entries;
  const newSubtotal     = cartTotal(pendingEntries);
  const newTotal        = newSubtotal * rateMultiplier;

  // Checkout is only allowed once every active item is SERVED or CANCELLED
  const activeOrderItems  = orderItems.filter((oi) => oi.status !== "CANCELLED");
  const servedCount       = activeOrderItems.filter((oi) => oi.status === "SERVED").length;
  const allServed         = activeOrderItems.length > 0 && servedCount === activeOrderItems.length;

  // Hoist matchedOis so we can compute paid totals alongside item rendering
  const matchedOis = (() => {
    const remaining = [...orderItems];
    return confirmedEntries.map(({ item, addedBy }) => {
      const byNick = remaining.findIndex(
        (o) => o.menuItemId === item.id &&
                (!addedBy || !o.guestNickname || o.guestNickname === addedBy),
      );
      const idx = byNick !== -1 ? byNick : remaining.findIndex((o) => o.menuItemId === item.id);
      return idx !== -1 ? remaining.splice(idx, 1)[0] : undefined;
    });
  })();

  const paidSubtotal   = confirmedEntries.reduce(
    (s, e, i) => (matchedOis[i]?.isPaid ? s + e.item.price * e.qty : s), 0,
  );
  const paidTotal      = paidSubtotal * rateMultiplier;
  const remainingTotal = Math.max(0, grandTotal - paidTotal);
  const hasPaidItems   = paidTotal > 0;

  return (
    <motion.div
      key="confirmed"
      className="flex flex-col flex-1 min-h-0 font-poppins"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Success hero */}
      <div className="flex flex-col items-center pt-8 pb-6 px-8 gap-4">
        <div className="relative flex items-center justify-center">
          <div
            className="absolute w-24 h-24 rounded-full"
            style={{ background: "radial-gradient(circle, rgba(34,197,94,0.20) 0%, transparent 70%)" }}
          />
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 22, delay: 0.1 }}
          >
            <CheckCircle className="w-16 h-16 text-emerald-400" strokeWidth={1.5} />
          </motion.div>
        </div>

        <div className="text-center space-y-1">
          <h3 className="text-[20px] font-black" style={{ color: theme.headingColor }}>
            Order Confirmed!
          </h3>
          {orderId && (
            <p className="text-[12px] font-semibold" style={{ color: theme.textColor }}>
              #{orderId} · Table {tableNumber}
            </p>
          )}
        </div>

        {estimatedWait !== null && (
          <div
            className="px-4 py-2 rounded-xl"
            style={{ background: "rgba(34,197,94,0.10)", border: "1px solid rgba(34,197,94,0.20)" }}
          >
            <span className="text-[12px] font-bold" style={{ color: "rgba(134,239,172,0.90)" }}>
              Estimated wait: ~{estimatedWait} min
            </span>
          </div>
        )}
      </div>

      {/* All orders — current (live status) + new pending items */}
      <div
        className="flex-1 overflow-y-auto px-5 pb-2 min-h-0"
        style={{ borderTop: `1px solid ${theme.isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)"}` }}
      >
        {/* ── Current order (live status badges + cancel) ── */}
        <div className="pt-3 pb-3 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.mutedColor }}>
            {orderId ? `Order #${orderId}` : "Current Order"}
          </p>
          <AnimatePresence initial={false}>
          {confirmedEntries.map(({ item, qty, addedBy }, idx) => {
            const oi        = matchedOis[idx];
            const isPaid    = oi?.isPaid === true;
            const status    = oi?.status ?? "PENDING";
            const isOwn     = !addedBy || addedBy === guestNickname;
            const canCancel = status === "PENDING" && oi != null && isOwn && !isPaid;
            const meta      = STATUS_META[status] ?? STATUS_META["PENDING"];
            return (
              <motion.div
                key={`${addedBy ?? "solo"}-${item.id}-${idx}`}
                className="flex items-start gap-3 rounded-xl px-2 py-1 -mx-2"
                style={isPaid ? { background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.14)" } : undefined}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="text-[12px] font-medium leading-snug"
                      style={{ color: isPaid ? "rgba(134,239,172,0.75)" : theme.headingColor }}
                    >
                      {qty}× {item.name}
                    </span>
                    {oi?.isExpress && (
                      <span
                        className="flex items-center gap-0.5 text-[9px] font-black px-1.5 py-0.5 rounded-full flex-shrink-0"
                        style={{
                          background: theme.lightBg,
                          color:      theme.textColor,
                          border:     `1px solid ${theme.primary}40`,
                        }}
                      >
                        <Zap className="w-2.5 h-2.5" strokeWidth={2.5} />
                        Express
                      </span>
                    )}
                    {addedBy && (
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0"
                        style={{
                          background: theme.lightBg,
                          color:      theme.textColor,
                          border:     `1px solid ${theme.primary}30`,
                        }}
                      >
                        {addedBy}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {isPaid ? (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: "rgba(34,197,94,0.90)" }} />
                        <span className="text-[10px] font-semibold" style={{ color: "rgba(134,239,172,0.90)" }}>Paid ✓</span>
                      </>
                    ) : (
                      <>
                        <span
                          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${meta.pulse ? "animate-pulse" : ""}`}
                          style={{ background: meta.dot }}
                        />
                        <span className="text-[10px] font-semibold" style={{ color: meta.color }}>{meta.label}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <span
                    className="text-[12px] font-bold tabular-nums"
                    style={{ color: isPaid ? "rgba(134,239,172,0.70)" : theme.textColor }}
                  >
                    {lkr(item.price * qty)}
                  </span>
                  {canCancel && (
                    <button
                      onClick={() => oi && onCancelItem(oi.orderItemId)}
                      title="Cancel 1 unit"
                      className="w-6 h-6 flex items-center justify-center rounded-lg active:scale-90 transition-transform"
                      style={{ color: "rgba(239,68,68,0.65)" }}
                    >
                      <MinusCircle className="w-4 h-4" strokeWidth={2} />
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
          </AnimatePresence>
        </div>

        {/* ── New items pending placement ── */}
        {pendingEntries.length > 0 && (
          <div className="pt-3 pb-2 space-y-2" style={{ borderTop: `1px solid ${theme.primary}30` }}>
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.textColor }}>
              New items to add
            </p>
            {pendingEntries.map(({ item, qty, addedBy }, idx) => (
              <div key={`${item.id}-${addedBy ?? idx}`} className="flex items-center gap-2">
                <span className="flex-1 text-[12px] font-medium" style={{ color: theme.subtextColor }}>
                  {qty}× {item.name}
                </span>
                {addedBy && (
                  <span
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0"
                    style={{
                      background: theme.lightBg,
                      color:      theme.textColor,
                      border:     `1px solid ${theme.primary}30`,
                    }}
                  >
                    {addedBy}
                  </span>
                )}
                <span className="text-[12px] font-bold tabular-nums flex-shrink-0" style={{ color: theme.textColor }}>{lkr(item.price * qty)}</span>
              </div>
            ))}
            <div className="flex justify-between pt-1" style={{ borderTop: `1px solid ${theme.isLight ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"}` }}>
              <span className="text-[11px]" style={{ color: theme.mutedColor }}>New order total (incl. tax)</span>
              <span className="text-[11px] font-bold" style={{ color: theme.textColor }}>{lkr(newTotal)}</span>
            </div>
          </div>
        )}

        {/* ── Grand total / remaining ── */}
        <div className="py-3 mt-2 space-y-1.5" style={{ borderTop: `2px solid ${theme.primary}40` }}>
          {hasPaidItems ? (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[12px]" style={{ color: theme.mutedColor }}>Total Bill</span>
                <span className="text-[12px]" style={{ color: theme.mutedColor }}>{lkr(grandTotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold" style={{ color: "rgba(134,239,172,0.80)" }}>Paid</span>
                <span className="text-[12px] font-semibold" style={{ color: "rgba(134,239,172,0.80)" }}>−{lkr(paidTotal)}</span>
              </div>
              <div className="flex items-center justify-between pt-1" style={{ borderTop: `1px solid ${theme.primary}30` }}>
                <div>
                  <span className="text-[14px] font-black" style={{ color: theme.headingColor }}>Remaining</span>
                  <p className="text-[10px]" style={{ color: theme.mutedColor }}>
                    incl. {settings.taxRate}% tax{settings.serviceCharge > 0 ? ` + ${settings.serviceCharge}% service` : ""}
                  </p>
                </div>
                <span className="text-[18px] font-black" style={{ color: theme.textColor }}>{lkr(remainingTotal)}</span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[14px] font-black" style={{ color: theme.headingColor }}>Total Bill</span>
                <p className="text-[10px]" style={{ color: theme.mutedColor }}>
                  all orders · incl. {settings.taxRate}% tax{settings.serviceCharge > 0 ? ` + ${settings.serviceCharge}% service` : ""}
                </p>
              </div>
              <span className="text-[18px] font-black" style={{ color: theme.textColor }}>{lkr(grandTotal)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Cancel error banner */}
      <AnimatePresence>
        {cancelError && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.22 }}
            className="mx-5 mb-3 px-4 py-3 rounded-2xl flex items-start gap-3 flex-shrink-0"
            style={{ background: "rgba(239,68,68,0.10)", border: "1px solid rgba(239,68,68,0.25)" }}
          >
            <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" strokeWidth={2} />
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-bold text-red-300 leading-snug">{cancelError}</p>
            </div>
            <button
              onClick={onClearCancelError}
              className="flex-shrink-0 w-5 h-5 flex items-center justify-center"
              style={{ color: "rgba(239,68,68,0.50)" }}
            >
              <X className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Actions */}
      <div className="px-5 py-5 flex-shrink-0 space-y-2.5">
        {pendingEntries.length > 0 ? (
          <button
            onClick={onPlaceNewItems}
            disabled={!!isAddingToOrder}
            className="w-full py-4 rounded-2xl text-[15px] font-black text-white active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              background: `linear-gradient(135deg, ${theme.secondary}, ${theme.primary})`,
              boxShadow:  isAddingToOrder ? "none" : `0 6px 28px ${theme.glowColor}`,
            }}
          >
            {isAddingToOrder ? "Adding to order…" : `Add to Order · ${lkr(newTotal)}`}
          </button>
        ) : (
          <>
            {!allServed && pendingEntries.length === 0 && (
              <div
                className="flex items-center gap-2.5 px-4 py-3 rounded-2xl"
                style={{ background: theme.lightBg, border: `1px solid ${theme.primary}30` }}
              >
                <UtensilsCrossed className="w-4 h-4 flex-shrink-0" style={{ color: theme.primary }} strokeWidth={2} />
                <p className="text-[12px] font-semibold" style={{ color: theme.textColor }}>
                  {servedCount} of {activeOrderItems.length} item{activeOrderItems.length !== 1 ? "s" : ""} served · Checkout unlocks when all are served
                </p>
              </div>
            )}
            <button
              onClick={onCheckout}
              disabled={!allServed}
              className="w-full py-4 rounded-2xl text-[15px] font-black text-white active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: `linear-gradient(135deg, ${theme.secondary}, ${theme.primary})`,
                boxShadow:  allServed ? `0 6px 28px ${theme.glowColor}` : "none",
              }}
            >
              Checkout · {lkr(hasPaidItems ? remainingTotal : grandTotal)}
            </button>
            <button
              onClick={onOrderMore}
              className="w-full py-3 rounded-2xl text-[13px] font-semibold active:scale-[0.98] transition-all"
              style={{
                background: theme.pillBg,
                border:     `1px solid ${theme.isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.08)"}`,
                color:      theme.headingColor,
              }}
            >
              Add More Items
            </button>
          </>
        )}
        <button
          onClick={onClose}
          className="w-full py-2 text-[12px] font-semibold"
          style={{ color: theme.mutedColor }}
        >
          Continue Browsing
        </button>
      </div>
    </motion.div>
  );
}

function CancelledScreen({ onClose, selfCancelled, theme }: { onClose: () => void; selfCancelled?: boolean; theme: ThemePalette }) {
  const { resetOrder } = useCartStore();

  function handleNewOrder() {
    resetOrder();
    onClose();
  }

  return (
    <motion.div
      key="cancelled"
      className="flex flex-col items-center justify-center flex-1 gap-6 px-8 py-12 font-poppins"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      <div className="relative flex items-center justify-center">
        <div
          className="absolute w-24 h-24 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(239,68,68,0.18) 0%, transparent 70%)" }}
        />
        <motion.div
          initial={{ scale: 0, rotate: 20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 22, delay: 0.1 }}
        >
          <XCircle className="w-16 h-16 text-red-400" strokeWidth={1.5} />
        </motion.div>
      </div>

      <div className="text-center space-y-2">
        <h3 className="text-[18px] font-black" style={{ color: theme.headingColor }}>
          Order Cancelled
        </h3>
        <p className="text-[12px]" style={{ color: theme.mutedColor }}>
          {selfCancelled
            ? "All items have been cancelled. Ready to start fresh?"
            : "Your cancellation was approved by the manager"}
        </p>
      </div>

      <div className="w-full space-y-3">
        <button
          onClick={handleNewOrder}
          className="w-full py-3.5 rounded-2xl text-[14px] font-black text-white active:scale-[0.98] transition-all"
          style={{
            background: `linear-gradient(135deg, ${theme.secondary}, ${theme.primary})`,
            boxShadow:  `0 6px 28px ${theme.glowColor}`,
          }}
        >
          Place a New Order
        </button>
        <button
          onClick={onClose}
          className="w-full py-2 text-[12px] font-semibold"
          style={{ color: theme.mutedColor }}
        >
          Close
        </button>
      </div>
    </motion.div>
  );
}

// ── SessionEndedScreen ────────────────────────────────────────────────────────

function SessionEndedScreen({ onClose, theme }: { onClose: () => void; theme: ThemePalette }) {
  return (
    <motion.div
      key="session-ended"
      className="flex flex-col items-center justify-center flex-1 gap-7 px-8 py-12 font-poppins"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Scanning animation */}
      <div className="relative flex items-center justify-center">
        <div
          className="absolute w-36 h-36 rounded-3xl"
          style={{ background: `radial-gradient(circle, ${theme.glowColor} 0%, transparent 70%)` }}
        />
        <div
          className="relative w-24 h-24 rounded-3xl flex items-center justify-center"
          style={{ background: theme.lightBg, border: `1px solid ${theme.primary}35` }}
        >
          <QrCode className="w-12 h-12" style={{ color: theme.primary }} strokeWidth={1.5} />
          <motion.div
            className="absolute left-2 right-2"
            style={{ height: 2, background: `linear-gradient(90deg, transparent, ${theme.primary}, transparent)` }}
            animate={{ top: ["20%", "80%", "20%"] }}
            transition={{ duration: 2.2, ease: "easeInOut", repeat: Infinity }}
          />
        </div>
      </div>

      <div className="text-center space-y-2.5">
        <div
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mb-2"
          style={{ background: theme.lightBg, border: `1px solid ${theme.primary}35` }}
        >
          <ScanLine className="w-3 h-3" style={{ color: theme.primary }} strokeWidth={2} />
          <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: theme.textColor }}>Session Ended</span>
        </div>
        <h3 className="text-[20px] font-black" style={{ color: theme.headingColor }}>
          Want to order again?
        </h3>
        <p className="text-[13px] leading-relaxed" style={{ color: theme.subtextColor }}>
          Scan the QR code on your table<br />to start a new session.
        </p>
      </div>

      <button
        onClick={onClose}
        className="w-full py-4 rounded-2xl text-[15px] font-black text-white active:scale-[0.98] transition-all"
        style={{
          background: `linear-gradient(135deg, ${theme.secondary}, ${theme.primary})`,
          boxShadow:  `0 6px 28px ${theme.glowColor}`,
        }}
      >
        Close
      </button>
    </motion.div>
  );
}

// ── CartModal ─────────────────────────────────────────────────────────────────

interface CartModalProps {
  theme?:                 ThemePalette;
  open:                   boolean;
  origin:                 string;
  socket:                 Socket | null;
  onClose:                () => void;
  // Group order
  groupEntries?:          CartEntry[];
  groupMemberCount?:      number;
  onGroupInc?:            (itemId: number, addedBy?: string) => void;
  onGroupDec?:            (itemId: number, addedBy?: string) => void;
  onGroupRemove?:         (itemId: number, addedBy?: string) => void;
  onGroupCartClear?:      () => void;
  onGroupOrderConfirmed?: (payload: OrderConfirmedPayload) => void;
  onGroupItemsAdded?:     (orderItems: OrderItemStatus[]) => void;
  onGroupItemCancelled?:  (orderItemId: number, menuItemId: number, guestNickname: string, remainingQuantity: number) => void;
  onBeforePlaceOrder?:    () => void;
  groupOrderingBy?:       string | null;
  onSessionEnd?:          () => void;
  // Fired when a peer at the table pays the FULL bill on their own phone —
  // lets the parent surface a "download your bill?" prompt even while this
  // customer's cart is closed.
  onTablePaidByOther?:    (payerNickname: string) => void;
  // Set by the parent after the customer confirms the download prompt so
  // PaidScreen auto-triggers the receipt download once it mounts.
  autoDownloadReceipt?:   boolean;
  onAutoDownloadHandled?: () => void;
  groupIsExpress?:        boolean;
  onToggleGroupExpress?:  (isExpress: boolean) => void;
}

export default function CartModal({
  theme: customTheme,
  open, origin, socket, onClose,
  groupEntries, groupMemberCount,
  onGroupInc, onGroupDec, onGroupRemove, onGroupCartClear, onGroupOrderConfirmed,
  onGroupItemsAdded, onGroupItemCancelled, onBeforePlaceOrder, groupOrderingBy, onSessionEnd,
  onTablePaidByOther, autoDownloadReceipt, onAutoDownloadHandled,
  groupIsExpress, onToggleGroupExpress,
}: CartModalProps) {
  const theme = customTheme ?? getThemePalette("SUNSET_ORANGE");
  const {
    orderStatus, orderId, guestToken, guestNickname, entries, tableNumber,
    confirmedEntries, orderItems, placeOrder, confirmOrder,
    setOrderStatus, updateItemStatus, setOrderItems, appendConfirmedItems,
    processAddedItems, removeOrderItem, partialCancelOrderItem, endSession,
  } = useCartStore();
  const settings                               = useStoreSettings();
  const [cancelError,        setCancelError]        = useState<string | null>(null);
  const [isMobile,           setIsMobile]           = useState(false);
  const [isAddingToOrder,    setIsAddingToOrder]     = useState(false);
  const [isExpress,          setIsExpress]           = useState(false);
  const [showExpressDialog,  setShowExpressDialog]   = useState(false);
  const [counterPaymentId,   setCounterPaymentId]    = useState<number | null>(null);
  const [splitType,          setSplitType]           = useState<SplitType>("FULL");
  const [sessionEnded,       setSessionEnded]        = useState(false);

  const isGroup = (groupMemberCount ?? 1) > 1 || Boolean(groupEntries && groupEntries.length > 0);
  const activeIsExpress = isGroup && typeof groupIsExpress === "boolean" ? groupIsExpress : isExpress;

  const handleToggleExpress = (val: boolean) => {
    setIsExpress(val);
    onToggleGroupExpress?.(val);
  };

  // Stable refs for group callbacks — never enter the socket useEffect dep array
  const onGroupCartClearRef       = useRef(onGroupCartClear);
  const onGroupOrderConfirmedRef  = useRef(onGroupOrderConfirmed);
  const onGroupItemsAddedRef      = useRef(onGroupItemsAdded);
  const onGroupItemCancelledRef   = useRef(onGroupItemCancelled);
  const onTablePaidByOtherRef     = useRef(onTablePaidByOther);
  // Snapshot of the group cart captured at the moment "Add to Order" is clicked,
  // so onItemsAdded can use it regardless of how groupEntries changes afterwards.
  const pendingGroupEntriesRef    = useRef<CartEntry[]>([]);
  useEffect(() => {
    onGroupCartClearRef.current      = onGroupCartClear;
    onGroupOrderConfirmedRef.current = onGroupOrderConfirmed;
    onGroupItemsAddedRef.current     = onGroupItemsAdded;
    onGroupItemCancelledRef.current  = onGroupItemCancelled;
    onTablePaidByOtherRef.current    = onTablePaidByOther;
  });

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  function handleClose() {
    if (sessionEnded) {
      endSession();
      setSplitType("FULL");
      setSessionEnded(false);
      if (onSessionEnd) { onSessionEnd(); } else { onClose(); }
      return;
    }
    setIsExpress(false);
    setShowExpressDialog(false);
    onClose();
  }

  function handleSessionEndClose() {
    endSession();
    setSplitType("FULL");
    setSessionEnded(false);
    if (onSessionEnd) { onSessionEnd(); } else { onClose(); }
  }

  function handleFeedbackDone(feedback: FeedbackData | null) {
    if (feedback && orderId) {
      fetch("/api/v1/feedback", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          rating:      feedback.rating ?? 5,
          comment:     feedback.comment ?? "",
          orderId,
          tableNumber,
          nickname:    guestNickname,
          itemRatings: feedback.itemRatings ?? [],
        }),
      }).catch(() => {}); // fire-and-forget
    }
    setSessionEnded(true);
  }

  // Join the order tracking room for any active order state — NOT gated on
  // the cart being open, so payment/session events (e.g. counter payment confirmation)
  // reach this customer even while waiting or browsing.
  useEffect(() => {
    if (!socket || !orderId || orderStatus === "idle" || orderStatus === "cancelled") return;
    socket.emit("order:track", { orderId });

    const onReconnect = () => {
      const { orderId: oid, orderStatus: st } = useCartStore.getState();
      if (oid && st !== "idle" && st !== "cancelled") socket.emit("order:track", { orderId: oid });
    };
    socket.on("connect", onReconnect);
    return () => { socket.off("connect", onReconnect); };
  }, [socket, orderStatus, orderId]);

  // Wire up all socket responses
  useEffect(() => {
    if (!socket) return;

    const onConfirmed      = (payload: OrderConfirmedPayload) => {
      confirmOrder(payload);
      // Broadcast to all table members BEFORE clearing the cart (snapshot still valid)
      onGroupOrderConfirmedRef.current?.(payload);
      onGroupCartClearRef.current?.();
    };
    const onCancelApproved = () => setOrderStatus("cancelled");
    const onCancelRejected = (data: { message: string }) => setCancelError(data.message);

    // Chef changed an item's status → update the per-item badge
    const onItemUpdated = ({ itemId, status }: { itemId: number; status: string }) =>
      updateItemStatus(itemId, status);

    // Our own cancel_item was confirmed.
    // remainingQuantity > 0 → partial cancel (decrement qty only)
    // remainingQuantity === 0 → full cancel (remove the row entirely)
    const onItemCancelled = ({ itemId, remainingQuantity }: { itemId: number; remainingQuantity: number }) => {
      // Capture target BEFORE the store update removes it from orderItems
      const target = useCartStore.getState().orderItems.find((oi) => oi.orderItemId === itemId);

      if (remainingQuantity > 0) {
        partialCancelOrderItem(itemId, remainingQuantity);
      } else {
        removeOrderItem(itemId);
      }

      // Broadcast to other table members so their confirmed screens update too
      if (target) {
        onGroupItemCancelledRef.current?.(
          itemId,
          target.menuItemId,
          target.guestNickname ?? "",
          remainingQuantity,
        );
      }
    };

    // New items were appended (or merged) to the existing order
    const onItemsAdded = ({ items }: { orderId: number; items: OrderItemStatus[] }) => {
      setIsAddingToOrder(false);
      processAddedItems(pendingGroupEntriesRef.current, items);
      pendingGroupEntriesRef.current = [];
      onGroupItemsAddedRef.current?.(items); // broadcast to other table members BEFORE clearing
      onGroupCartClearRef.current?.();
    };

    // Rejected item cancel attempt
    const onCancelItemRejected = (data: { message?: string }) =>
      setCancelError(data.message ?? "Could not cancel that item.");

    // Failed to add items to existing order
    const onAddToOrderRejected = (data: { message?: string }) => {
      setIsAddingToOrder(false);
      setCancelError(data.message ?? "Could not add items. Please try again.");
    };

    // Re-hydrate item statuses after joining the tracking room (handles page refresh)
    const onTrackingStarted = ({ items }: { items: OrderItemStatus[] }) =>
      setOrderItems(items);

    // Payment events
    const onPaymentConfirmed = ({ payerNickname, splitType: paidSplitType }: { payerNickname: string; splitType: string }) => {
      const myNickname = useCartStore.getState().guestNickname;
      const isMe = (payerNickname || "").trim().toLowerCase() === (myNickname || "").trim().toLowerCase();
      if (paidSplitType === "FULL" || isMe) {
        // Full bill paid, or I am the payer — go to paid screen.
        setOrderStatus("paid");
        setSessionEnded(false);
        setCounterPaymentId(null);
        onGroupCartClearRef.current?.();
        // A peer paid the whole table's bill on their phone — let them know they
        // can download their own copy, even if their cart happens to be closed.
        if (paidSplitType === "FULL" && !isMe) {
          onTablePaidByOtherRef.current?.(payerNickname);
        }
      } else {
        // A peer paid their items — highlight them as paid; I stay on ConfirmedScreen
        useCartStore.getState().markItemsPaidByNickname(payerNickname);
      }
    };
    const onPaymentFailed    = () => {
      setOrderStatus("checkout");
      setCancelError("Payment failed. Please try again.");
    };
    const onSessionEnded = () => {
      const { orderStatus: currentStatus, guestNickname: myNick, orderItems: ois } = useCartStore.getState();
      if (currentStatus === "paid") return;
      const myUnpaidItems = ois.filter((oi) =>
        (oi.guestNickname || "").trim().toLowerCase() === (myNick || "").trim().toLowerCase() && !oi.isPaid,
      );
      if (myUnpaidItems.length === 0 && currentStatus !== "idle") {
        setOrderStatus("paid");
        setSessionEnded(false);
        setCounterPaymentId(null);
      } else if (currentStatus !== "idle") {
        setSessionEnded(true);
      }
    };

    socket.on("order_confirmed",        onConfirmed);
    socket.on("order_cancelled",        onCancelApproved);
    socket.on("cancel_rejected",        onCancelRejected);
    socket.on("order:item_updated",     onItemUpdated);
    socket.on("item_cancelled",         onItemCancelled);
    socket.on("items_added",            onItemsAdded);
    socket.on("cancel_item_rejected",   onCancelItemRejected);
    socket.on("add_to_order_rejected",  onAddToOrderRejected);
    socket.on("order:tracking_started", onTrackingStarted);
    socket.on("payment:confirmed",      onPaymentConfirmed);
    socket.on("payment:failed",         onPaymentFailed);
    socket.on("session:ended",          onSessionEnded);

    return () => {
      socket.off("order_confirmed",        onConfirmed);
      socket.off("order_cancelled",        onCancelApproved);
      socket.off("cancel_rejected",        onCancelRejected);
      socket.off("order:item_updated",     onItemUpdated);
      socket.off("item_cancelled",         onItemCancelled);
      socket.off("items_added",            onItemsAdded);
      socket.off("cancel_item_rejected",   onCancelItemRejected);
      socket.off("add_to_order_rejected",  onAddToOrderRejected);
      socket.off("order:tracking_started", onTrackingStarted);
      socket.off("payment:confirmed",      onPaymentConfirmed);
      socket.off("payment:failed",         onPaymentFailed);
      socket.off("session:ended",          onSessionEnded);
    };
  }, [socket, confirmOrder, setOrderStatus, updateItemStatus, setOrderItems, appendConfirmedItems, processAddedItems, removeOrderItem, partialCancelOrderItem]);

  // Lock body scroll while modal is open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  function handlePlaceOrder(expressOverride?: boolean) {
    if (!socket) return;
    const express = expressOverride ?? activeIsExpress;

    // Signal other table members that an order is being placed
    onBeforePlaceOrder?.();

    if (groupEntries && groupEntries.length > 0) {
      // Keep per-person entries intact — addedBy flows through to guestNickname in DB
      useCartStore.setState({ entries: [...groupEntries] });
    }

    placeOrder(socket, express);
  }

  function handleCancelItem(orderItemId: number) {
    if (!socket || !orderId || !guestToken) return;
    // Always cancel 1 unit — the UI shows a [-] button so the customer clicks once per unit.
    // guestNickname is sent for ownership verification: in a group order the guestToken stored
    // on each OrderItem is the placer's token (not each member's), so guestNickname is the
    // correct per-person identifier on the backend.
    socket.emit("cancel_item", { itemId: orderItemId, orderId, guestToken, guestNickname, quantity: 1 });
  }

  function handlePlaceNewItems() {
    if (!socket || isAddingToOrder) return;
    const cartLen = groupEntries ? groupEntries.length : entries.length;
    if (cartLen === 0) return;
    // Snapshot the group cart now — onItemsAdded uses this to look up full item data
    pendingGroupEntriesRef.current = [...(groupEntries ?? [])];
    setIsAddingToOrder(true);
    // Inherit express from the original order so add-to-order items join the same express queue
    const inheritExpress = orderItems.some((oi: OrderItemStatus) => oi.isExpress === true);
    handlePlaceOrder(inheritExpress);
  }

  function handleOrderMore() {
    onClose(); // customer goes back to browse the menu and add items
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Glassmorphic backdrop */}
          <motion.div
            className="fixed inset-0 z-40"
            style={{
              background:           "rgba(0,0,0,0.55)",
              backdropFilter:       "blur(14px)",
              WebkitBackdropFilter: "blur(14px)",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            onClick={handleClose}
          />

          {/* Modal — bottom sheet on mobile, centered dialog on desktop */}
          <motion.div
            className="fixed z-50 flex flex-col overflow-hidden font-poppins"
            style={isMobile ? {
              bottom:       0,
              left:         0,
              right:        0,
              width:        "100%",
              height:       "92dvh",
              borderRadius: "24px 24px 0 0",
              background:   theme.isLight ? "rgba(255,255,255,0.98)" : (theme.bodyBg === "#0a0806" ? "rgba(11,10,8,0.97)" : theme.bodyBg),
              borderTop:    `1px solid ${theme.isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.09)"}`,
              borderLeft:   `1px solid ${theme.isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.09)"}`,
              borderRight:  `1px solid ${theme.isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.09)"}`,
              borderBottom: "none",
              boxShadow:    `0 -24px 80px rgba(0,0,0,0.70), 0 0 40px ${theme.glowColor}`,
            } : {
              top:             "50%",
              left:            "50%",
              x:               "-50%",
              y:               "-50%",
              width:           "min(460px, calc(100vw - 32px))",
              height:          "min(84dvh, calc(100dvh - 48px))",
              maxHeight:       "min(84dvh, calc(100dvh - 48px))",
              borderRadius:    "24px",
              transformOrigin: origin,
              background:      theme.isLight ? "rgba(255,255,255,0.98)" : (theme.bodyBg === "#0a0806" ? "rgba(11,10,8,0.97)" : theme.bodyBg),
              border:          `1px solid ${theme.isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.09)"}`,
              boxShadow:       `0 40px 100px rgba(0,0,0,0.80), 0 0 50px ${theme.glowColor}`,
            }}
            initial={isMobile ? { y: "100%" }  : { scale: 0.1, opacity: 0 }}
            animate={isMobile ? { y: 0 }        : { scale: 1,   opacity: 1 }}
            exit={isMobile    ? { y: "100%" }   : { scale: 0.1, opacity: 0 }}
            transition={isMobile
              ? { type: "spring", stiffness: 320, damping: 34 }
              : { type: "spring", stiffness: 300, damping: 25 }
            }
          >
            {/* Dynamic theme top rule */}
            <div
              className="absolute top-0 inset-x-0 h-px pointer-events-none z-10"
              style={{
                background:
                  `linear-gradient(90deg, transparent 0%, ${theme.primary}40 20%, ${theme.accent} 50%, ${theme.primary}40 80%, transparent 100%)`,
              }}
            />

            {/* Drag handle — mobile only */}
            {isMobile && (
              <div
                className="absolute top-3 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full pointer-events-none z-10"
                style={{ background: theme.isLight ? "rgba(0,0,0,0.18)" : "rgba(255,255,255,0.20)" }}
              />
            )}

            {/* Screen router — AnimatePresence drives transitions between states */}
            <AnimatePresence mode="wait">
              {orderStatus === "idle" && (
                <CartScreen
                  key="cart"
                  onClose={handleClose}
                  onPlace={() => handlePlaceOrder()}
                  groupEntries={groupEntries}
                  onGroupInc={onGroupInc}
                  onGroupDec={onGroupDec}
                  onGroupRemove={onGroupRemove}
                  groupOrderingBy={groupOrderingBy}
                  isExpress={activeIsExpress}
                  onToggleExpress={handleToggleExpress}
                  showExpressDialog={showExpressDialog}
                  setShowExpressDialog={setShowExpressDialog}
                  settings={settings}
                  theme={theme}
                />
              )}
              {orderStatus === "pending_confirmation" && (
                <PendingScreen key="pending" theme={theme} />
              )}
              {orderStatus === "confirmed" && (
                <ConfirmedScreen
                  key="confirmed"
                  onClose={handleClose}
                  cancelError={cancelError}
                  onClearCancelError={() => setCancelError(null)}
                  onCancelItem={handleCancelItem}
                  onOrderMore={handleOrderMore}
                  onPlaceNewItems={handlePlaceNewItems}
                  onCheckout={() => setOrderStatus("checkout")}
                  groupEntries={groupEntries}
                  isAddingToOrder={isAddingToOrder}
                  settings={settings}
                  theme={theme}
                />
              )}
              {orderStatus === "checkout" && orderId && (
                <CheckoutScreen
                  key="checkout"
                  theme={theme}
                  onBack={() => setOrderStatus("confirmed")}
                  onCounterRequested={(paymentId) => {
                    setCounterPaymentId(paymentId);
                    setOrderStatus("payment_processing");
                  }}
                  onProcessing={() => setOrderStatus("payment_processing")}
                  onPaymentComplete={() => setOrderStatus("paid")}
                  confirmedEntries={confirmedEntries}
                  orderItems={orderItems}
                  orderId={orderId}
                  guestToken={guestToken}
                  guestNickname={guestNickname}
                  tableNumber={tableNumber}
                  isExpress={activeIsExpress}
                  settings={settings}
                  isGroupOrder={
                    (groupMemberCount ?? 1) > 1 ||
                    confirmedEntries.some((e) => e.addedBy && e.addedBy !== guestNickname) ||
                    orderItems.some((oi) => oi.guestNickname && oi.guestNickname !== guestNickname)
                  }
                  memberCount={Math.max(
                    groupMemberCount ?? 1,
                    new Set([
                      guestNickname,
                      ...confirmedEntries.map((e) => e.addedBy).filter(Boolean),
                      ...orderItems.map((oi) => oi.guestNickname).filter(Boolean),
                    ]).size,
                  )}
                  splitType={splitType}
                  onSplitTypeChange={setSplitType}
                />
              )}
              {orderStatus === "payment_processing" && (
                counterPaymentId !== null ? (
                  <WaitingForWaiterScreen
                    key="waiting"
                    theme={theme}
                    orderId={orderId}
                    paymentId={counterPaymentId}
                    guestNickname={guestNickname}
                    onPaid={() => {
                      setOrderStatus("paid");
                      setSessionEnded(false);
                      setCounterPaymentId(null);
                    }}
                    onCancel={() => {
                      setCounterPaymentId(null);
                      setOrderStatus("checkout");
                    }}
                  />
                ) : (
                  <PendingScreen key="payment-processing" theme={theme} />
                )
              )}
              {orderStatus === "paid" && orderId && !sessionEnded && (() => {
                const isGroupOrder =
                  (groupMemberCount ?? 1) > 1 ||
                  confirmedEntries.some((e) => e.addedBy && e.addedBy !== guestNickname) ||
                  orderItems.some((oi) => oi.guestNickname && oi.guestNickname !== guestNickname);
                // Derive express from orderItems (server-authoritative) so the receipt
                // is correct even if CartModal's local isExpress toggle was never set
                const expressForReceipt = activeIsExpress || orderItems.some((oi) => oi.isExpress);
                const guestBills        = buildGuestBills(confirmedEntries, settings, expressForReceipt, guestNickname);
                const myBill            = guestBills.find((b) => b.nickname === guestNickname) ?? guestBills[0];
                return (
                  <PaidScreen
                    key="paid"
                    theme={theme}
                    orderId={orderId}
                    tableNumber={tableNumber}
                    confirmedEntries={confirmedEntries}
                    orderItems={orderItems}
                    settings={settings}
                    isExpress={expressForReceipt}
                    guestNickname={guestNickname}
                    isGroupOrder={isGroupOrder}
                    splitType={splitType}
                    myBill={myBill}
                    onDone={handleFeedbackDone}
                    autoDownload={autoDownloadReceipt}
                    onAutoDownloadHandled={onAutoDownloadHandled}
                  />
                );
              })()}
              {sessionEnded && (
                <SessionEndedScreen
                  key="session-ended"
                  theme={theme}
                  onClose={handleSessionEndClose}
                />
              )}
              {(orderStatus === "cancelled" || orderStatus === "self_cancelled") && (
                <CancelledScreen
                  key="cancelled"
                  theme={theme}
                  onClose={handleClose}
                  selfCancelled={orderStatus === "self_cancelled"}
                />
              )}
            </AnimatePresence>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
