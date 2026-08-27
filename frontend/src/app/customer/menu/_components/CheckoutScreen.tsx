"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, CreditCard, Smartphone, UtensilsCrossed, Zap,
  Loader2, CheckCircle, Clock, Download, ChevronRight, Star, Users,
} from "lucide-react";
import type { CartEntry, OrderItemStatus } from "@/store/useCartStore";
import type { StoreSettings } from "@/hooks/useStoreSettings";
import { type ThemePalette, getThemePalette } from "@/lib/themePalettes";

// ── Types ─────────────────────────────────────────────────────────────────────

type PaymentMethod = "COUNTER" | "CARD" | "WALLET";
export type SplitType = "FULL" | "ITEMIZED" | "PROPORTIONAL";

export interface ItemRating {
  menuItemId: number;
  name: string;
  rating: number;
}

export interface FeedbackData {
  rating?:      number;
  comment?:     string;
  itemRatings?: ItemRating[];
}

export interface GuestBill {
  nickname:      string;
  entries:       CartEntry[];
  subtotal:      number;
  serviceCharge: number;
  tax:           number;
  expressFee:    number;
  total:         number;
}

declare global {
  interface Window {
    payhere?: {
      onCompleted:  (orderId: string) => void;
      onDismissed:  () => void;
      onError:      (error: string) => void;
      startPayment: (params: Record<string, string | boolean>) => void;
    };
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const lkr = (n: number) => `Rs. ${n.toFixed(2)}`;

export function buildGuestBills(
  confirmedEntries: CartEntry[],
  settings:         StoreSettings,
  isExpress:        boolean,
  guestNickname:    string,
): GuestBill[] {
  const map = new Map<string, CartEntry[]>();
  for (const e of confirmedEntries) {
    const key = e.addedBy ?? guestNickname ?? "You";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(e);
  }

  // Express fee is split equally among the people who actually ordered.
  // Use map.size (stable — derived from confirmedEntries, never changes when
  // members disconnect after paying) rather than the live socket member count.
  const expressFeeEach = isExpress ? settings.expressFee / Math.max(1, map.size) : 0;

  return Array.from(map.entries()).map(([nickname, entries]) => {
    const subtotal      = entries.reduce((s, e) => s + e.item.price * e.qty, 0);
    const serviceCharge = subtotal * (settings.serviceCharge / 100);
    const tax           = subtotal * (settings.taxRate / 100);
    const expressFee    = expressFeeEach;
    const total         = subtotal + serviceCharge + tax + expressFee;
    return { nickname, entries, subtotal, serviceCharge, tax, expressFee, total };
  });
}

function wirePayhereCallbacks(
  onCompleted: (orderId: string) => void,
  onDismissed: () => void,
  onError: (error: string) => void,
) {
  if (!window.payhere) return;
  window.payhere.onCompleted = onCompleted;
  window.payhere.onDismissed = onDismissed;
  window.payhere.onError = onError;
}

function loadPayhereScript(): Promise<void> {
  const src = "https://www.payhere.lk/lib/payhere.js";

  return new Promise((resolve, reject) => {
    const existing = document.getElementById("payhere-sdk") as HTMLScriptElement | null;
    if (existing) {
      if (window.payhere) { resolve(); return; }
      existing.addEventListener("load",  () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load PayHere SDK")));
      return;
    }
    if (window.payhere) { resolve(); return; }

    const script    = document.createElement("script");
    script.id       = "payhere-sdk";
    script.src      = src;
    script.onload   = () => resolve();
    script.onerror  = () => reject(new Error("Failed to load PayHere SDK"));
    document.head.appendChild(script);
  });
}

// ── Sub-components ────────────────────────────────────────────────────────────

function MethodCard({
  icon, label, description, selected, onClick, theme,
}: {
  icon:        React.ReactNode;
  label:       string;
  description: string;
  selected:    boolean;
  onClick:     () => void;
  theme:       ThemePalette;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all active:scale-[0.98] text-left font-poppins"
      style={selected ? {
        background:  theme.lightBg,
        border:      `1.5px solid ${theme.primary}60`,
        boxShadow:   `0 0 18px ${theme.glowColor}`,
      } : {
        background:  theme.pillBg,
        border:      `1.5px solid ${theme.isLight ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.08)"}`,
      }}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{
          background: selected ? theme.lightBg : (theme.isLight ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.07)"),
        }}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-black" style={{ color: selected ? theme.textColor : theme.headingColor }}>
          {label}
        </p>
        <p className="text-[11px] mt-0.5" style={{ color: selected ? theme.subtextColor : theme.mutedColor }}>
          {description}
        </p>
      </div>
      <div
        className="w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all"
        style={selected ? {
          background:  theme.primary,
          borderColor: theme.primary,
        } : {
          background:  "transparent",
          borderColor: theme.isLight ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.22)",
        }}
      >
        {selected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
      </div>
    </button>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function CheckoutScreen({
  onBack,
  onCounterRequested,
  onProcessing,
  onPaymentComplete,
  confirmedEntries,
  orderItems,
  orderId,
  guestToken,
  guestNickname,
  tableNumber,
  isExpress,
  settings,
  isGroupOrder,
  memberCount = 1,
  onSplitTypeChange,
  theme: customTheme,
}: {
  onBack:               () => void;
  onCounterRequested:   (paymentId: number) => void;
  onProcessing:         () => void;
  onPaymentComplete:    () => void;
  confirmedEntries:     CartEntry[];
  orderItems:           OrderItemStatus[];
  orderId:              number;
  guestToken:           string;
  guestNickname:        string;
  tableNumber:          string;
  isExpress:            boolean;
  settings:             StoreSettings;
  isGroupOrder:         boolean;
  memberCount?:         number;
  onSplitTypeChange?:   (v: SplitType) => void;
  theme?:               ThemePalette;
}) {
  const theme = customTheme ?? getThemePalette("SUNSET_ORANGE");
  const [method,    setMethod]    = useState<PaymentMethod>("COUNTER");
  const [splitType, setSplitTypeState] = useState<SplitType>("FULL");
  function setSplitType(v: SplitType) { setSplitTypeState(v); onSplitTypeChange?.(v); }
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  // Detect express from orderItems if the prop isn't available
  const expressActive = isExpress || orderItems.some((i) => i.isExpress);

  const totalSubtotal   = confirmedEntries.reduce((s, e) => s + e.item.price * e.qty, 0);
  const serviceCharge   = totalSubtotal * (settings.serviceCharge / 100);
  const tax             = totalSubtotal * (settings.taxRate / 100);
  const expressFee      = expressActive ? settings.expressFee : 0;
  const grandTotal      = totalSubtotal + serviceCharge + tax + expressFee;

  const effectiveMemberCount = Math.max(1, memberCount);
  const guestBills       = buildGuestBills(confirmedEntries, settings, expressActive, guestNickname);
  const myBill           = guestBills.find((b) => b.nickname === guestNickname) ?? guestBills[0];

  // Use guestBills as the source of truth: each bill already includes the correct
  // food + tax + service + equal express share. Sum totals for fully-paid members only.
  const paidBills = guestBills.filter((bill) => {
    const theirOis = orderItems.filter((oi) => oi.guestNickname === bill.nickname);
    return theirOis.length > 0 && theirOis.every((oi) => oi.isPaid);
  });
  const alreadyPaid      = paidBills.reduce((sum, bill) => sum + bill.total, 0);
  const paidMemberCount  = paidBills.length;
  // Stable denominator: derived from confirmed entries, not live socket count
  const remainingMemberCount = Math.max(1, guestBills.length - paidMemberCount);
  const remainingGrandTotal  = Math.max(0, grandTotal - alreadyPaid);
  const hasAlreadyPaid       = alreadyPaid > 0;

  const amountDue =
    isGroupOrder && splitType === "ITEMIZED"       ? (myBill?.total ?? remainingGrandTotal)
    : isGroupOrder && splitType === "PROPORTIONAL" ? remainingGrandTotal / remainingMemberCount
    : remainingGrandTotal;

  async function handlePay() {
    setError(null);
    setLoading(true);

    try {
      const res  = await fetch("/api/v1/payments/initiate", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          orderId,
          amount:        amountDue,
          currency:      "LKR",
          guestToken,
          splitType:     isGroupOrder ? splitType : "FULL",
          paymentMethod: method,
          guestNickname,
          tableNumber,
        }),
      });

      if (!res.ok) throw new Error(await res.text());
      const data = await res.json() as Record<string, unknown>;

      if (method === "COUNTER") {
        onCounterRequested(data.paymentId as number);
        return;
      }

      // Online payment — launch PayHere popup
      await loadPayhereScript();
      if (!window.payhere) throw new Error("PayHere SDK not loaded");

      onProcessing(); // transition to payment_processing in parent

      const paymentId = data.paymentId as number;

      wirePayhereCallbacks(
        () => {
          // Transition the UI immediately — don't wait for the server round-trip.
          onPaymentComplete();

          // Notify the backend via the client-confirm endpoint.
          // This is the primary path in dev/sandbox where the PayHere webhook
          // can't reach localhost. In production the webhook fires first and
          // client-confirm is a safe idempotent no-op.
          fetch(`/api/v1/payments/${paymentId}/client-confirm`, { method: "POST" })
            .catch(() => {});
        },
        () => {
          // Customer closed the popup without completing — go back to checkout
          onBack();
        },
        () => {
          setError("Payment failed. Please try again.");
          setLoading(false);
          onBack();
        },
      );

      window.payhere.startPayment({
        sandbox:      Boolean(data.sandbox),
        merchant_id:  String(data.merchant_id),
        return_url:   window.location.href,
        cancel_url:   window.location.href,
        notify_url:   String(data.notify_url),
        order_id:     String(data.order_id),
        items:        String(data.items),
        amount:       String(data.amount),
        currency:     String(data.currency),
        hash:         String(data.hash),
        first_name:   guestNickname || "Guest",
        last_name:    "",
        email:        "guest@dineai.lk",
        phone:        "0000000000",
        address:      `Table ${tableNumber}`,
        city:         "N/A",
        country:      "Sri Lanka",
        custom_1:     String(data.custom_1),
        custom_2:     String(data.custom_2),
      });

    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <motion.div
      key="checkout"
      className="flex flex-col min-h-0"
      style={{ height: "100%", flex: "1 1 0" }}
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 16 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-3 px-5 pt-5 pb-4 flex-shrink-0"
        style={{ borderBottom: `1px solid ${theme.isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.07)"}` }}
      >
        <button
          onClick={onBack}
          className="w-8 h-8 rounded-xl flex items-center justify-center active:scale-90 transition-transform flex-shrink-0"
          style={{ background: theme.pillBg, color: theme.mutedColor }}
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2} />
        </button>
        <div>
          <h2 className="text-[15px] font-black leading-none" style={{ color: theme.headingColor }}>
            Checkout
          </h2>
          <p className="text-[10px] mt-0.5" style={{ color: theme.mutedColor }}>
            Order #{orderId} · Table {tableNumber}
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 min-h-0">

        {/* Bill summary */}
        <div
          className="rounded-2xl p-4 space-y-2"
          style={{
            background: theme.isLight ? "rgba(0,0,0,0.02)" : "rgba(255,255,255,0.03)",
            border:     `1px solid ${theme.isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)"}`,
          }}
        >
          <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.mutedColor }}>
            Bill Summary
          </p>
          {confirmedEntries.map((e, i) => (
            <div key={i} className="flex items-center justify-between gap-2">
              <span className="text-[12px]" style={{ color: theme.subtextColor }}>
                {e.qty}× {e.item.name}
                {e.addedBy && (
                  <span
                    className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                    style={{
                      background: theme.lightBg,
                      color:      theme.textColor,
                      border:     `1px solid ${theme.primary}30`,
                    }}
                  >
                    {e.addedBy}
                  </span>
                )}
              </span>
              <span className="text-[12px] font-semibold tabular-nums flex-shrink-0" style={{ color: theme.textColor }}>
                {lkr(e.item.price * e.qty)}
              </span>
            </div>
          ))}
          <div style={{ borderTop: `1px solid ${theme.isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)"}`, paddingTop: 8, marginTop: 4 }} className="space-y-1.5">
            <div className="flex justify-between text-[11px]" style={{ color: theme.mutedColor }}>
              <span>Subtotal</span><span>{lkr(totalSubtotal)}</span>
            </div>
            {settings.serviceCharge > 0 && (
              <div className="flex justify-between text-[11px]" style={{ color: theme.mutedColor }}>
                <span>Service Charge ({settings.serviceCharge}%)</span><span>{lkr(serviceCharge)}</span>
              </div>
            )}
            {settings.taxRate > 0 && (
              <div className="flex justify-between text-[11px]" style={{ color: theme.mutedColor }}>
                <span>Tax ({settings.taxRate}%)</span><span>{lkr(tax)}</span>
              </div>
            )}
            {expressActive && (
              <div className="flex justify-between text-[11px]" style={{ color: theme.textColor }}>
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3" strokeWidth={2.5} />Express
                </span>
                <span>+{lkr(expressFee)}</span>
              </div>
            )}
            {hasAlreadyPaid && (
              <div className="flex justify-between text-[12px] pt-1" style={{ borderTop: `1px solid ${theme.isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.07)"}`, color: "rgba(134,239,172,0.80)" }}>
                <span>Already paid</span>
                <span>−{lkr(alreadyPaid)}</span>
              </div>
            )}
            <div className="flex justify-between text-[14px] font-black pt-1" style={{ color: theme.headingColor, borderTop: `1px solid ${theme.isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.07)"}` }}>
              <span>{hasAlreadyPaid ? "Remaining" : "Total"}</span>
              <span style={{ color: theme.textColor }}>{lkr(hasAlreadyPaid ? remainingGrandTotal : grandTotal)}</span>
            </div>
          </div>
        </div>

        {/* Split toggle — group orders only */}
        {isGroupOrder && effectiveMemberCount > 1 && (
          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.mutedColor }}>
              How to Pay
            </p>
            {/* 3-way segmented control */}
            <div
              className="flex rounded-2xl overflow-hidden"
              style={{ background: theme.pillBg, border: `1px solid ${theme.isLight ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.08)"}` }}
            >
              {([
                { value: "FULL" as const,         label: "Full Bill" },
                { value: "ITEMIZED" as const,     label: "My Part" },
                { value: "PROPORTIONAL" as const, label: "Split ÷" },
              ]).map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setSplitType(opt.value)}
                  className="flex-1 py-2.5 text-[11px] font-black transition-all"
                  style={splitType === opt.value ? {
                    background: theme.lightBg,
                    color:      theme.textColor,
                  } : {
                    color: theme.mutedColor,
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Per-person breakdown for ITEMIZED */}
            <AnimatePresence>
              {splitType === "ITEMIZED" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden space-y-2"
                >
                  {guestBills.map((bill) => (
                    <div
                      key={bill.nickname}
                      className="rounded-2xl p-3.5 space-y-1"
                      style={{
                        background: bill.nickname === guestNickname
                          ? theme.lightBg
                          : (theme.isLight ? "rgba(0,0,0,0.02)" : "rgba(255,255,255,0.03)"),
                        border: bill.nickname === guestNickname
                          ? `1px solid ${theme.primary}35`
                          : `1px solid ${theme.isLight ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"}`,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="text-[12px] font-black"
                          style={{ color: bill.nickname === guestNickname ? theme.textColor : theme.headingColor }}
                        >
                          {bill.nickname}{bill.nickname === guestNickname ? " (You)" : ""}
                        </span>
                        <span className="text-[13px] font-black" style={{ color: theme.textColor }}>{lkr(bill.total)}</span>
                      </div>
                      <div className="space-y-0.5">
                        {bill.entries.map((e, i) => (
                          <div key={i} className="flex justify-between text-[11px]" style={{ color: theme.mutedColor }}>
                            <span>{e.qty}× {e.item.name}</span>
                            <span>{lkr(e.item.price * e.qty)}</span>
                          </div>
                        ))}
                        {bill.serviceCharge > 0 && (
                          <div className="flex justify-between text-[10px]" style={{ color: theme.mutedColor }}>
                            <span>Service charge</span><span>{lkr(bill.serviceCharge)}</span>
                          </div>
                        )}
                        {bill.tax > 0 && (
                          <div className="flex justify-between text-[10px]" style={{ color: theme.mutedColor }}>
                            <span>Tax</span><span>{lkr(bill.tax)}</span>
                          </div>
                        )}
                        {bill.expressFee > 0 && (
                          <div className="flex justify-between text-[10px]" style={{ color: theme.textColor }}>
                            <span>Express (share)</span><span>+{lkr(bill.expressFee)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  <p className="text-[10px] text-center" style={{ color: theme.mutedColor }}>
                    You&apos;re paying your share only
                  </p>
                </motion.div>
              )}

              {/* Equal split breakdown */}
              {splitType === "PROPORTIONAL" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div
                    className="rounded-2xl p-4 space-y-2"
                    style={{ background: theme.lightBg, border: `1px solid ${theme.primary}30` }}
                  >
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5" style={{ color: theme.primary }} strokeWidth={2} />
                      <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.textColor }}>
                        Split Equally · {remainingMemberCount} {remainingMemberCount === 1 ? "Person" : "People"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px]" style={{ color: theme.subtextColor }}>
                        {lkr(remainingGrandTotal)} ÷ {remainingMemberCount}
                      </span>
                      <span className="text-[16px] font-black" style={{ color: theme.textColor }}>
                        {lkr(remainingGrandTotal / remainingMemberCount)}
                      </span>
                    </div>
                    {hasAlreadyPaid && (
                      <p className="text-[10px]" style={{ color: "rgba(134,239,172,0.65)" }}>
                        {paidMemberCount} {paidMemberCount === 1 ? "person has" : "people have"} already paid their share
                      </p>
                    )}
                    <p className="text-[10px]" style={{ color: theme.mutedColor }}>
                      Remaining balance split equally among {remainingMemberCount} {remainingMemberCount === 1 ? "person" : "people"}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Payment method */}
        <div className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.mutedColor }}>
            Payment Method
          </p>
          <MethodCard
            theme={theme}
            icon={<UtensilsCrossed className="w-4 h-4" style={{ color: method === "COUNTER" ? theme.textColor : theme.mutedColor }} strokeWidth={2} />}
            label="Pay at Counter"
            description="Cash or card — waiter will come to you"
            selected={method === "COUNTER"}
            onClick={() => setMethod("COUNTER")}
          />
          <MethodCard
            theme={theme}
            icon={<CreditCard className="w-4 h-4" style={{ color: method === "CARD" ? theme.textColor : theme.mutedColor }} strokeWidth={2} />}
            label="Card Payment"
            description="Visa · Mastercard · Amex via PayHere"
            selected={method === "CARD"}
            onClick={() => setMethod("CARD")}
          />
          <MethodCard
            theme={theme}
            icon={<Smartphone className="w-4 h-4" style={{ color: method === "WALLET" ? theme.textColor : theme.mutedColor }} strokeWidth={2} />}
            label="Digital Wallet"
            description="eZCash · mCash · Frimi · iPay"
            selected={method === "WALLET"}
            onClick={() => setMethod("WALLET")}
          />
        </div>

        {error && (
          <p className="text-[12px] font-semibold px-4 py-3 rounded-2xl" style={{ background: "rgba(239,68,68,0.10)", border: "1px solid rgba(239,68,68,0.25)", color: "rgba(252,165,165,0.90)" }}>
            {error}
          </p>
        )}
      </div>

      {/* CTA */}
      <div className="px-5 pb-5 pt-4 flex-shrink-0 space-y-2">
        <button
          onClick={handlePay}
          disabled={loading}
          className="w-full py-4 rounded-2xl text-[15px] font-black text-white active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          style={{
            background: `linear-gradient(135deg, ${theme.secondary}, ${theme.primary})`,
            boxShadow:  loading ? "none" : `0 6px 28px ${theme.glowColor}`,
          }}
        >
          {loading
            ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
            : <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
          }
          {loading
            ? "Processing…"
            : method === "COUNTER"
              ? "Request Bill"
              : `Pay ${lkr(amountDue)}`
          }
        </button>
        <p className="text-center text-[10px]" style={{ color: theme.mutedColor }}>
          {method === "COUNTER"
            ? "Your waiter will come to collect payment"
            : "Card details are handled securely by PayHere · We never see them"
          }
        </p>
      </div>
    </motion.div>
  );
}

// ── Waiting for waiter screen ─────────────────────────────────────────────────

export function WaitingForWaiterScreen({ onCancel, theme: customTheme }: { onCancel: () => void; theme?: ThemePalette }) {
  const theme = customTheme ?? getThemePalette("SUNSET_ORANGE");
  return (
    <motion.div
      key="waiting"
      className="flex flex-col items-center justify-center flex-1 gap-6 px-8 py-12 font-poppins"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      <div className="relative flex items-center justify-center">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute rounded-full border"
            style={{ width: 64 + i * 32, height: 64 + i * 32, borderColor: `${theme.primary}${Math.round((0.30 - i * 0.08) * 255).toString(16)}` }}
            animate={{ scale: [1, 1.10, 1], opacity: [0.5, 0.12, 0.5] }}
            transition={{ duration: 2.0, ease: "easeInOut", repeat: Infinity, delay: i * 0.35 }}
          />
        ))}
        <div
          className="relative z-10 w-16 h-16 rounded-full flex items-center justify-center"
          style={{ background: theme.lightBg, border: `1px solid ${theme.primary}45` }}
        >
          <Clock className="w-7 h-7" style={{ color: theme.primary }} strokeWidth={1.8} />
        </div>
      </div>
      <div className="text-center space-y-2">
        <h3 className="text-[18px] font-black" style={{ color: theme.headingColor }}>
          Waiting for Waiter
        </h3>
        <p className="text-[12px]" style={{ color: theme.mutedColor }}>
          Your request has been sent · A waiter will come to your table shortly
        </p>
      </div>
      <button
        onClick={onCancel}
        className="text-[12px] font-semibold"
        style={{ color: theme.mutedColor }}
      >
        Cancel request
      </button>
    </motion.div>
  );
}

// ── Payment confirmed / session ended screen ──────────────────────────────────

export function PaidScreen({
  orderId,
  tableNumber,
  confirmedEntries,
  settings,
  isExpress,
  guestNickname,
  isGroupOrder,
  splitType,
  myBill,
  onDone,
  autoDownload,
  onAutoDownloadHandled,
  theme: customTheme,
}: {
  orderId:          number;
  tableNumber:      string;
  confirmedEntries: CartEntry[];
  settings:         StoreSettings;
  isExpress:        boolean;
  guestNickname:    string;
  isGroupOrder:     boolean;
  splitType:        SplitType;
  myBill?:          GuestBill;
  onDone:           (feedback: FeedbackData | null) => void;
  autoDownload?:          boolean;
  onAutoDownloadHandled?: () => void;
  theme?:           ThemePalette;
}) {
  const theme = customTheme ?? getThemePalette("SUNSET_ORANGE");
  const [feedbackRating,  setFeedbackRating]  = useState(0);
  const [dishRatings,     setDishRatings]     = useState<Record<number, number>>({});
  const [feedbackComment, setFeedbackComment] = useState("");
  const [downloading,     setDownloading]     = useState(false);
  const [downloaded,      setDownloaded]      = useState(false);

  // Extract unique dishes ordered by this table/guest
  const uniqueOrderedItems = useMemo(() => {
    const map = new Map<number, (typeof confirmedEntries)[0]["item"]>();
    for (const entry of confirmedEntries) {
      if (entry.item && !map.has(entry.item.id)) {
        map.set(entry.item.id, entry.item);
      }
    }
    return Array.from(map.values());
  }, [confirmedEntries]);

  async function downloadBill() {
    const el = document.getElementById("dineai-print-bill");
    if (!el || downloading) return;
    setDownloading(true);

    // Make A4 element temporarily accessible to DOM rendering engine
    el.style.cssText = "display: flex !important; flex-direction: column !important; position: fixed !important; left: 0 !important; top: 0 !important; z-index: -9999 !important; opacity: 1 !important; visibility: visible !important; width: 794px !important; pointer-events: none !important;";

    try {
      // Allow browser reflow to compute layout & typography
      await new Promise((resolve) => setTimeout(resolve, 180));

      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(el, {
        scale: 2.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: 794,
      });

      // Export as official A4 PDF using jsPDF
      const { default: jsPDF } = await import("jspdf");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdfWidth = pdf.internal.pageSize.getWidth(); // 210mm
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, Math.min(pdfHeight, 297));
      pdf.save(`AURA-Invoice-Order-${orderId || "aura"}.pdf`);
      setDownloaded(true);
    } catch (err) {
      console.error("A4 PDF generation failed, falling back to print:", err);
      window.print();
    } finally {
      el.style.cssText = "display: none !important;";
      setDownloading(false);
    }
  }

  useEffect(() => {
    // Automatically download receipt on mount with a smooth 700ms delay so screen transition finishes
    const timer = setTimeout(() => {
      void downloadBill().finally(() => onAutoDownloadHandled?.());
    }, 700);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const totalSubtotal = confirmedEntries.reduce((s, e) => s + e.item.price * e.qty, 0);
  const serviceCharge = totalSubtotal * (settings.serviceCharge / 100);
  const tax           = totalSubtotal * (settings.taxRate / 100);
  const expressFee    = isExpress ? settings.expressFee : 0;
  const grandTotal    = totalSubtotal + serviceCharge + tax + expressFee;

  const isPersonalBill = isGroupOrder && splitType === "ITEMIZED" && !!myBill;
  const displayEntries      = isPersonalBill ? myBill!.entries       : confirmedEntries;
  const displaySubtotal     = isPersonalBill ? myBill!.subtotal      : totalSubtotal;
  const displayServiceCharge= isPersonalBill ? myBill!.serviceCharge : serviceCharge;
  const displayTax          = isPersonalBill ? myBill!.tax           : tax;
  const displayExpressFee   = isPersonalBill ? myBill!.expressFee    : expressFee;
  const displayTotal        = isPersonalBill ? myBill!.total         : grandTotal;

  const now     = new Date();
  const dateStr = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const timeStr = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  return (
    <>
      {/* ── Print-only A4 Styling ─────────────────────────────────────────── */}
      <style>{`
        @media print {
          @page { margin: 0; size: A4 portrait; }
          body * { visibility: hidden; }
          #dineai-print-bill {
            visibility: visible !important;
            display: flex !important;
            flex-direction: column !important;
            position: fixed !important;
            inset: 0 !important;
            width: 210mm !important;
            min-height: 297mm !important;
            margin: 0 auto !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
          #dineai-print-bill * { visibility: visible !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
        #dineai-print-bill { display: none; }
      `}</style>

      {/* ── Full A4 Luxury Dining Tax Invoice & Receipt ───────────────────── */}
      {(() => {
        const ex = isExpress || displayExpressFee > 0;
        const receiptHash = `DINEAI-${orderId}-${now.getTime().toString(36).toUpperCase()}`;

        return (
          <div
            id="dineai-print-bill"
            style={{
              fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
              width: "794px",
              minHeight: "1123px",
              background: "#FFFFFF",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxSizing: "border-box",
              color: "#0F172A",
              overflow: "hidden",
            }}
          >
            {/* Top Main Section */}
            <div>
              {/* ── 1. Top Luxury Brand Header (Midnight Slate & Gold Ambient Shimmer) */}
              <div
                style={{
                  background: "linear-gradient(145deg, #090D16 0%, #151D2F 55%, #090D16 100%)",
                  padding: "36px 44px 28px",
                  color: "#FFFFFF",
                  position: "relative",
                }}
              >
                {/* Top Theme Ambient Shimmer */}
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    height: "4px",
                    background: `linear-gradient(90deg, transparent 0%, ${theme.primary}60 20%, ${theme.accent} 50%, ${theme.primary}60 80%, transparent 100%)`,
                  }}
                />

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  {/* Brand Monogram & Title */}
                  <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                    <div
                      style={{
                        width: "68px",
                        height: "68px",
                        borderRadius: "20px",
                        background: "rgba(255,255,255,0.06)",
                        border: `2px solid ${theme.primary}60`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: `0 0 25px ${theme.glowColor}`,
                        flexShrink: 0,
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/aura-logo.png"
                        alt="Aura"
                        crossOrigin="anonymous"
                        style={{
                          width: "48px",
                          height: "48px",
                          objectFit: "contain",
                          filter: "brightness(0) invert(1)",
                        }}
                      />
                    </div>

                    <div>
                      <div style={{ fontSize: "28px", fontWeight: "900", letterSpacing: "8px", color: "#FFFFFF", lineHeight: 1.1 }}>
                        AURA
                      </div>
                      <div style={{ fontSize: "11px", fontWeight: "800", letterSpacing: "3.5px", color: theme.primary, textTransform: "uppercase", marginTop: "4px" }}>
                        FINE DINING &amp; COCKTAIL LOUNGE
                      </div>
                      <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.55)", marginTop: "4px", letterSpacing: "0.4px" }}>
                        Galle Face Terrace, Colombo 03, Sri Lanka · +94 11 234 5678
                      </div>
                    </div>
                  </div>

                  {/* Official Invoice Status Badge */}
                  <div style={{ textAlign: "right" }}>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        background: "rgba(34,197,94,0.15)",
                        border: "1.5px solid rgba(34,197,94,0.40)",
                        padding: "6px 14px",
                        borderRadius: "10px",
                        marginBottom: "6px",
                      }}
                    >
                      <span style={{ fontSize: "12px", fontWeight: "900", color: "#4ADE80", letterSpacing: "1px" }}>
                        PAID IN FULL ✓
                      </span>
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: "900", color: "#FFFFFF", fontVariantNumeric: "tabular-nums" }}>
                      INVOICE #{String(orderId).padStart(6, "0")}
                    </div>
                    <div style={{ fontSize: "10px", color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "1.2px", marginTop: "2px" }}>
                      VAT/TIN: 1048293-7000 · REG: PV-89241
                    </div>
                  </div>
                </div>
              </div>

              {/* ── 2. Two-Column Metadata Information Grid ──────────────────────── */}
              <div
                style={{
                  padding: "24px 44px 20px",
                  background: "#F8FAFC",
                  borderBottom: "1px solid #E2E8F0",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "24px",
                }}
              >
                {/* Left: Dining & Guest Details */}
                <div
                  style={{
                    background: "#FFFFFF",
                    borderRadius: "16px",
                    border: "1px solid #E2E8F0",
                    padding: "16px 20px",
                  }}
                >
                  <div style={{ fontSize: "10px", fontWeight: "800", color: "#94A3B8", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "10px" }}>
                    BILLED TO / DINING CONTEXT
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "100px 1fr", rowGap: "8px", fontSize: "12px" }}>
                    <span style={{ color: "#64748B", fontWeight: "600" }}>Table:</span>
                    <span style={{ color: "#0F172A", fontWeight: "800" }}>Table {tableNumber}</span>

                    <span style={{ color: "#64748B", fontWeight: "600" }}>Dining Mode:</span>
                    <span style={{ color: "#0F172A", fontWeight: "700" }}>{isPersonalBill ? "Personal Bill" : isGroupOrder ? "Group Dining" : "Dine-In"}</span>

                    {guestNickname && (
                      <>
                        <span style={{ color: "#64748B", fontWeight: "600" }}>Guest:</span>
                        <span style={{ color: theme.primary, fontWeight: "800" }}>{guestNickname}</span>
                      </>
                    )}

                    <span style={{ color: "#64748B", fontWeight: "600" }}>Service Host:</span>
                    <span style={{ color: "#0F172A", fontWeight: "700" }}>Aura Floor Staff</span>
                  </div>
                </div>

                {/* Right: Invoice Reference Details */}
                <div
                  style={{
                    background: "#FFFFFF",
                    borderRadius: "16px",
                    border: "1px solid #E2E8F0",
                    padding: "16px 20px",
                  }}
                >
                  <div style={{ fontSize: "10px", fontWeight: "800", color: "#94A3B8", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "10px" }}>
                    INVOICE &amp; PAYMENT DETAILS
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "110px 1fr", rowGap: "8px", fontSize: "12px" }}>
                    <span style={{ color: "#64748B", fontWeight: "600" }}>Invoice No:</span>
                    <span style={{ color: "#0F172A", fontWeight: "800", fontVariantNumeric: "tabular-nums" }}>INV-{String(orderId).padStart(6, "0")}</span>

                    <span style={{ color: "#64748B", fontWeight: "600" }}>Issue Date:</span>
                    <span style={{ color: "#0F172A", fontWeight: "700" }}>{dateStr}</span>

                    <span style={{ color: "#64748B", fontWeight: "600" }}>Issue Time:</span>
                    <span style={{ color: "#0F172A", fontWeight: "700" }}>{timeStr}</span>

                    <span style={{ color: "#64748B", fontWeight: "600" }}>Payment Status:</span>
                    <span style={{ color: "#16A34A", fontWeight: "800" }}>Settled &amp; Confirmed ✓</span>
                  </div>
                </div>
              </div>

              {/* Express Priority Banner if Active */}
              {ex && (
                <div
                  style={{
                    background: "rgba(245, 158, 11, 0.10)",
                    borderBottom: "1px solid rgba(245, 158, 11, 0.20)",
                    padding: "10px 44px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "12px",
                    fontWeight: "800",
                    color: "#B45309",
                  }}
                >
                  <span>⚡</span>
                  <span>Express Kitchen Queue Priority Service Activated for this Order</span>
                </div>
              )}

              {/* ── 3. Full-Width A4 Itemized Dishes Table ────────────────────────── */}
              <div style={{ padding: "28px 44px 0" }}>
                {/* Table Header */}
                <div
                  style={{
                    display: "flex",
                    background: "#0F172A",
                    borderRadius: "12px",
                    padding: "14px 20px",
                    alignItems: "center",
                    color: "#FFFFFF",
                  }}
                >
                  <div style={{ width: "36px", fontSize: "10px", fontWeight: "800", letterSpacing: "1px", textTransform: "uppercase", color: "#94A3B8" }}>
                    #
                  </div>
                  <div style={{ flex: 1, fontSize: "10px", fontWeight: "800", letterSpacing: "1px", textTransform: "uppercase", color: "#94A3B8" }}>
                    ITEM DESCRIPTION &amp; SPECIFICATIONS
                  </div>
                  <div style={{ width: "60px", textAlign: "center", fontSize: "10px", fontWeight: "800", letterSpacing: "1px", textTransform: "uppercase", color: "#94A3B8" }}>
                    QTY
                  </div>
                  <div style={{ width: "130px", textAlign: "right", fontSize: "10px", fontWeight: "800", letterSpacing: "1px", textTransform: "uppercase", color: "#94A3B8" }}>
                    UNIT PRICE (LKR)
                  </div>
                  <div style={{ width: "140px", textAlign: "right", fontSize: "10px", fontWeight: "800", letterSpacing: "1px", textTransform: "uppercase", color: "#94A3B8" }}>
                    NET AMOUNT (LKR)
                  </div>
                </div>

                {/* Table Rows */}
                {displayEntries.map((e, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      padding: "14px 20px",
                      background: i % 2 === 0 ? "#FFFFFF" : "#F8FAFC",
                      borderBottom: "1px solid #E2E8F0",
                    }}
                  >
                    <div style={{ width: "36px", fontSize: "12px", fontWeight: "700", color: "#94A3B8" }}>
                      {String(i + 1).padStart(2, "0")}
                    </div>
                    <div style={{ flex: 1, paddingRight: "16px" }}>
                      <div style={{ fontSize: "13.5px", fontWeight: "800", color: "#0F172A" }}>
                        {e.item.name}
                      </div>
                      {!isPersonalBill && e.addedBy && (
                        <span
                          style={{
                            display: "inline-block",
                            fontSize: "9.5px",
                            fontWeight: "700",
                            color: "#475569",
                            background: "#E2E8F0",
                            padding: "2px 8px",
                            borderRadius: "5px",
                            marginTop: "4px",
                          }}
                        >
                          Ordered by: {e.addedBy}
                        </span>
                      )}
                    </div>
                    <div style={{ width: "60px", textAlign: "center", fontSize: "13px", fontWeight: "800", color: "#0F172A" }}>
                      {e.qty}
                    </div>
                    <div style={{ width: "130px", textAlign: "right", fontSize: "13px", fontWeight: "600", color: "#64748B", fontVariantNumeric: "tabular-nums" }}>
                      {lkr(e.item.price)}
                    </div>
                    <div style={{ width: "140px", textAlign: "right", fontSize: "13.5px", fontWeight: "800", color: "#0F172A", fontVariantNumeric: "tabular-nums" }}>
                      {lkr(e.item.price * e.qty)}
                    </div>
                  </div>
                ))}
              </div>

              {/* ── 4. Financial Calculations & Grand Total Showcase ──────────────── */}
              <div
                style={{
                  padding: "24px 44px",
                  display: "grid",
                  gridTemplateColumns: "1fr 340px",
                  gap: "36px",
                  alignItems: "flex-start",
                }}
              >
                {/* Left: Tax & Payment Notes */}
                <div
                  style={{
                    background: "#F8FAFC",
                    border: "1px solid #E2E8F0",
                    borderRadius: "16px",
                    padding: "18px 22px",
                  }}
                >
                  <div style={{ fontSize: "10px", fontWeight: "800", color: "#94A3B8", letterSpacing: "1.2px", textTransform: "uppercase", marginBottom: "8px" }}>
                    PAYMENT &amp; TAX REGULATION COMPLIANCE
                  </div>
                  <p style={{ fontSize: "11px", color: "#64748B", lineHeight: "1.6", margin: "0 0 6px" }}>
                    • All charges are quoted in Sri Lankan Rupees (LKR) inclusive of applicable government levies.
                  </p>
                  <p style={{ fontSize: "11px", color: "#64748B", lineHeight: "1.6", margin: "0 0 6px" }}>
                    • This computer-generated tax invoice is officially authenticated by DineAI Smart Restaurant OS.
                  </p>
                  <div style={{ fontSize: "10.5px", fontWeight: "700", color: theme.primary, marginTop: "8px" }}>
                    Settled via: {isPersonalBill ? "Personal Mobile App Checkout" : "DineAI Cashless Settlement"}
                  </div>
                </div>

                {/* Right: Subtotals & Grand Total */}
                <div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", color: "#64748B" }}>
                      <span>Subtotal (Net Dishes)</span>
                      <span style={{ fontWeight: "700", fontVariantNumeric: "tabular-nums", color: "#0F172A" }}>{lkr(displaySubtotal)}</span>
                    </div>

                    {settings.serviceCharge > 0 && (
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", color: "#64748B" }}>
                        <span>Service Charge ({settings.serviceCharge}%)</span>
                        <span style={{ fontWeight: "700", fontVariantNumeric: "tabular-nums", color: "#0F172A" }}>{lkr(displayServiceCharge)}</span>
                      </div>
                    )}

                    {settings.taxRate > 0 && (
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", color: "#64748B" }}>
                        <span>Government Tax / VAT ({settings.taxRate}%)</span>
                        <span style={{ fontWeight: "700", fontVariantNumeric: "tabular-nums", color: "#0F172A" }}>{lkr(displayTax)}</span>
                      </div>
                    )}

                    {displayExpressFee > 0 && (
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", color: "#B45309", fontWeight: "800" }}>
                        <span>⚡ Express Priority Surcharge</span>
                        <span style={{ fontVariantNumeric: "tabular-nums" }}>+{lkr(displayExpressFee)}</span>
                      </div>
                    )}
                  </div>

                  {/* Grand Total Highlight Card */}
                  <div
                    style={{
                      background: `linear-gradient(135deg, ${theme.secondary}, ${theme.primary})`,
                      borderRadius: "18px",
                      padding: "16px 22px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      color: "#FFFFFF",
                      boxShadow: `0 10px 30px ${theme.glowColor}`,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "10px", fontWeight: "800", letterSpacing: "2px", textTransform: "uppercase", color: "rgba(255,255,255,0.85)" }}>
                        TOTAL AMOUNT PAID
                      </div>
                      <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.75)", marginTop: "2px" }}>
                        Settled &amp; Authenticated
                      </div>
                    </div>
                    <div style={{ fontSize: "24px", fontWeight: "900", color: "#FFFFFF", fontVariantNumeric: "tabular-nums" }}>
                      {lkr(displayTotal)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ── 5. A4 Footer: Perforation, Signoff & Authenticity ────────────── */}
            <div>
              {/* Perforation Line */}
              <div style={{ position: "relative", padding: "0 24px" }}>
                <div style={{ borderTop: "2px dashed #CBD5E1" }} />
                <div
                  style={{
                    position: "absolute",
                    left: "-14px",
                    top: "-12px",
                    width: "24px",
                    height: "24px",
                    borderRadius: "50%",
                    background: "#0F172A",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    right: "-14px",
                    top: "-12px",
                    width: "24px",
                    height: "24px",
                    borderRadius: "50%",
                    background: "#0F172A",
                  }}
                />
              </div>

              <div
                style={{
                  background: "#F8FAFC",
                  padding: "24px 44px 28px",
                  textAlign: "center",
                  position: "relative",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", marginBottom: "8px" }}>
                  <CheckCircle className="w-5 h-5 text-emerald-600" strokeWidth={2.5} />
                  <span style={{ fontSize: "14px", fontWeight: "800", color: "#0F172A", letterSpacing: "0.5px" }}>
                    Thank you for dining with us at Aura!
                  </span>
                </div>
                <p style={{ fontSize: "11.5px", color: "#64748B", margin: "0 auto 12px", maxWidth: "480px", lineHeight: "1.5" }}>
                  We look forward to welcoming you back for another unforgettable culinary experience.
                </p>

                <div
                  style={{
                    display: "inline-block",
                    padding: "6px 14px",
                    background: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: "8px",
                    fontSize: "10px",
                    fontWeight: "800",
                    color: "#64748B",
                    letterSpacing: "1.5px",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  DIGITAL VERIFICATION HASH: {receiptHash}
                </div>

                <div style={{ fontSize: "10px", color: "#94A3B8", marginTop: "12px", letterSpacing: "0.5px" }}>
                  Official Digital Invoice · Powered by DineAI Intelligent Restaurant OS · <span style={{ color: theme.primary, fontWeight: "700" }}>https://dineai.lk</span>
                </div>

                {/* Bottom Shimmer Line */}
                <div
                  style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: "4px",
                    background: `linear-gradient(90deg, transparent 0%, ${theme.primary}60 20%, ${theme.accent} 50%, ${theme.primary}60 80%, transparent 100%)`,
                  }}
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── On-screen paid view ─────────────────────────────────────────────── */}
      <motion.div
        key="paid"
        className="flex flex-col items-center flex-1 gap-6 px-8 pt-10 pb-8 overflow-y-auto min-h-0"
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.92 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="relative flex items-center justify-center">
          <div
            className="absolute w-24 h-24 rounded-full"
            style={{ background: "radial-gradient(circle, rgba(34,197,94,0.18) 0%, transparent 70%)" }}
          />
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 22, delay: 0.1 }}
          >
            <CheckCircle className="w-16 h-16 text-emerald-400" strokeWidth={1.5} />
          </motion.div>
        </div>

        <div className="text-center space-y-1.5">
          <h3 className="text-[22px] font-black" style={{ color: theme.headingColor }}>
            Payment Confirmed
          </h3>
          <p className="text-[11px]" style={{ color: theme.mutedColor }}>
            Order #{orderId} · Table {tableNumber}
          </p>
          {isPersonalBill && (
            <p className="text-[10px] font-semibold" style={{ color: theme.textColor }}>
              Personal Bill · {guestNickname}
            </p>
          )}
          <div
            className="inline-block px-4 py-1.5 rounded-xl mt-1"
            style={{ background: "rgba(34,197,94,0.10)", border: "1px solid rgba(34,197,94,0.20)" }}
          >
            <span className="text-[15px] font-black text-emerald-400">{lkr(displayTotal)}</span>
          </div>
        </div>

        <div className="w-full space-y-2.5">
          <button
            onClick={() => void downloadBill()}
            disabled={downloading}
            className="w-full py-3.5 rounded-2xl text-[14px] font-black active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            style={{
              background: downloaded
                ? "rgba(34,197,94,0.12)"
                : theme.pillBg,
              border: downloaded
                ? "1px solid rgba(34,197,94,0.30)"
                : `1px solid ${theme.isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.10)"}`,
              color: downloaded ? "#22c55e" : theme.headingColor,
            }}
          >
            {downloading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                <span>Downloading Bill…</span>
              </>
            ) : downloaded ? (
              <>
                <CheckCircle className="w-4 h-4 text-emerald-400" strokeWidth={2.5} />
                <span>Bill Downloaded (Tap to re-download)</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" strokeWidth={2} />
                <span>Download Bill</span>
              </>
            )}
          </button>

          {/* ── Feedback ──────────────────────────────────────────────────── */}
          <div
            className="w-full rounded-2xl p-4 space-y-4 font-poppins"
            style={{
              background: theme.isLight ? "rgba(0,0,0,0.02)" : "rgba(255,255,255,0.03)",
              border:     `1px solid ${theme.isLight ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.08)"}`,
            }}
          >
            {/* 1. Overall Dining Experience */}
            <div className="text-center space-y-1.5">
              <p className="text-[12px] font-bold tracking-wide" style={{ color: theme.headingColor }}>
                🌟 Overall Dining Experience
              </p>
              <p className="text-[10px]" style={{ color: theme.mutedColor }}>
                Rate our service, speed & ambiance
              </p>
              <div className="flex justify-center gap-2 pt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setFeedbackRating((r) => (r === star ? 0 : star))}
                    className="p-1 active:scale-90 transition-transform"
                    aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                  >
                    <Star
                      className="w-7 h-7 transition-colors"
                      strokeWidth={1.5}
                      style={{
                        color: star <= feedbackRating ? theme.textColor : (theme.isLight ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.18)"),
                        fill:  star <= feedbackRating ? theme.textColor : "transparent",
                      }}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Dish-by-Dish Ratings (if items were ordered) */}
            {uniqueOrderedItems.length > 0 && (
              <div className="pt-3 space-y-2.5" style={{ borderTop: `1px solid ${theme.isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.07)"}` }}>
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.textColor }}>
                    🍽️ Rate Your Dishes
                  </p>
                  <span className="text-[9.5px]" style={{ color: theme.mutedColor }}>Tap stars per item</span>
                </div>

                <div className="space-y-2 max-h-52 overflow-y-auto pr-1" style={{ scrollbarWidth: "none" }}>
                  {uniqueOrderedItems.map((dish) => {
                    const currentRating = dishRatings[dish.id] || 0;
                    return (
                      <div
                        key={dish.id}
                        className="flex items-center justify-between gap-2.5 p-2 rounded-xl"
                        style={{
                          background: theme.isLight ? "rgba(0,0,0,0.03)" : "rgba(255,255,255,0.03)",
                          border:     `1px solid ${theme.isLight ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"}`,
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {dish.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={dish.imageUrl}
                              alt={dish.name}
                              className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
                            />
                          ) : (
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                              style={{ background: theme.pillBg }}
                            >
                              <UtensilsCrossed className="w-3.5 h-3.5" style={{ color: theme.primary }} />
                            </div>
                          )}
                          <p className="text-[11px] font-semibold truncate" style={{ color: theme.headingColor }}>
                            {dish.name}
                          </p>
                        </div>

                        {/* 5 mini stars for this dish */}
                        <div className="flex items-center gap-0.5 flex-shrink-0">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button
                              key={s}
                              onClick={() =>
                                setDishRatings((prev) => ({
                                  ...prev,
                                  [dish.id]: prev[dish.id] === s ? 0 : s,
                                }))
                              }
                              className="p-1 active:scale-75 transition-transform"
                              aria-label={`Rate ${dish.name} ${s} stars`}
                            >
                              <Star
                                className="w-4 h-4 transition-colors"
                                strokeWidth={1.5}
                                style={{
                                  color: s <= currentRating ? theme.textColor : (theme.isLight ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.20)"),
                                  fill:  s <= currentRating ? theme.textColor : "transparent",
                                }}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. Optional Comment Box */}
            <div className="pt-1">
              <textarea
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                placeholder="Leave a compliment for the chef or note for the team (optional)…"
                maxLength={300}
                rows={2}
                className="w-full px-3.5 py-2.5 rounded-xl text-[12px] font-poppins outline-none resize-none"
                style={{
                  background: theme.isLight ? "rgba(0,0,0,0.03)" : "rgba(255,255,255,0.05)",
                  border:     `1px solid ${theme.isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.09)"}`,
                  color:      theme.headingColor,
                }}
              />
            </div>
          </div>

          <button
            onClick={() => {
              const itemRatings = Object.entries(dishRatings)
                .filter(([, r]) => r > 0)
                .map(([idStr, r]) => ({
                  menuItemId: Number(idStr),
                  name: uniqueOrderedItems.find((i) => i.id === Number(idStr))?.name || "",
                  rating: r,
                }));

              const hasFeedback = feedbackRating > 0 || itemRatings.length > 0 || feedbackComment.trim().length > 0;

              onDone(
                hasFeedback
                  ? {
                      rating: feedbackRating || (itemRatings.length > 0 ? Math.round(itemRatings.reduce((a, b) => a + b.rating, 0) / itemRatings.length) : 5),
                      comment: feedbackComment,
                      itemRatings,
                    }
                  : null,
              );
            }}
            className="w-full py-4 rounded-2xl text-[15px] font-black text-white active:scale-[0.98] transition-all font-poppins"
            style={{
              background: `linear-gradient(135deg, ${theme.secondary}, ${theme.primary})`,
              boxShadow:  `0 6px 28px ${theme.glowColor}`,
            }}
          >
            Done · Thank You!
          </button>
        </div>
        <p className="text-center text-[11px]" style={{ color: theme.mutedColor }}>
          Come back soon — we&apos;ll remember your favourites
        </p>
      </motion.div>
    </>
  );
}
