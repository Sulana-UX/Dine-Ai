"use client";

import { useState, useEffect } from "react";
import {
  DollarSign, Percent, Zap, ShoppingBag, Save, Check,
  AlertCircle, Sparkles, Palette, CheckCircle2,
} from "lucide-react";
import { PALETTE_LIST, type ThemeKey, getThemePalette } from "@/lib/themePalettes";

interface FormState {
  serviceCharge:      string;
  taxRate:            string;
  expressFee:         string;
  minimumOrderAmount: string;
  themeColor:         ThemeKey;
}

function SettingField({
  label,
  description,
  value,
  onChange,
  icon: Icon,
  suffix,
  min = 0,
}: {
  label:       string;
  description: string;
  value:       string;
  onChange:    (v: string) => void;
  icon:        React.ElementType;
  suffix:      string;
  min?:        number;
}) {
  return (
    <div className="flex items-start gap-4">
      <div className="w-9 h-9 rounded-xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon className="w-4 h-4 text-[#f97316]" strokeWidth={2} />
      </div>
      <div className="flex-1 min-w-0">
        <label className="block text-[13px] font-semibold text-slate-700 dark:text-slate-200 mb-0.5">
          {label}
        </label>
        <p className="text-[11px] text-slate-400 dark:text-slate-500 mb-2">{description}</p>
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-[160px]">
            <input
              type="number"
              min={min}
              step="0.01"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="w-full pl-3 pr-10 py-2 text-[13px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-400/10 transition-all"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400 dark:text-slate-500 pointer-events-none select-none">
              {suffix}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StoreSettingsClient() {
  const [form, setForm] = useState<FormState>({
    serviceCharge:      "0",
    taxRate:            "5",
    expressFee:         "700",
    minimumOrderAmount: "0",
    themeColor:         "SUNSET_ORANGE",
  });
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [saved,    setSaved]    = useState(false);
  const [error,    setError]    = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/store-settings")
      .then((r) => r.json())
      .then((data) => {
        setForm({
          serviceCharge:      String(Number(data.serviceCharge ?? 0)),
          taxRate:            String(Number(data.taxRate ?? 5)),
          expressFee:         String(Number(data.expressFee ?? 700)),
          minimumOrderAmount: String(Number(data.minimumOrderAmount ?? 0)),
          themeColor:         (data.themeColor as ThemeKey) || "SUNSET_ORANGE",
        });
      })
      .catch(() => setError("Failed to load settings."))
      .finally(() => setLoading(false));
  }, []);

  function set(field: keyof FormState) {
    return (v: string | ThemeKey) => {
      setForm((f) => ({ ...f, [field]: v }));
      setSaved(false);
      setError(null);
    };
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/store-settings", {
        method:  "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          serviceCharge:      parseFloat(form.serviceCharge)      || 0,
          taxRate:            parseFloat(form.taxRate)            || 0,
          expressFee:         parseFloat(form.expressFee)         || 0,
          minimumOrderAmount: parseFloat(form.minimumOrderAmount) || 0,
          themeColor:         form.themeColor,
        }),
      });
      if (!res.ok) throw new Error("Save failed.");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError("Failed to save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const activePalette = getThemePalette(form.themeColor);

  return (
    <div className="p-6 max-w-3xl mx-auto font-poppins">

      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-[22px] font-black text-slate-800 dark:text-slate-100 leading-tight">
          Store Settings
        </h1>
        <p className="text-[13px] text-slate-400 dark:text-slate-500 mt-1">
          Configure fees, tax rates, and customer menu visual ambience for Aura Dining.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 rounded-full border-4 border-t-transparent animate-spin border-orange-400" />
        </div>
      ) : (
        <div className="space-y-6">

          {/* ── Visual Theme & Ambience Section ───────────────────────────── */}
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 shadow-sm overflow-hidden">
            <div className="px-6 py-4.5 border-b border-slate-100 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between">
              <div>
                <h2 className="text-[14px] font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#f97316]" strokeWidth={2.5} />
                  Customer Menu Theme & Ambience
                </h2>
                <p className="text-[11.5px] text-slate-400 dark:text-slate-400 mt-0.5">
                  Select a luminous luxury color palette. Updates live across all customer screens in real time.
                </p>
              </div>
              <div
                className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border"
                style={{
                  backgroundColor: activePalette.lightBg,
                  borderColor:     activePalette.primary + "40",
                  color:           activePalette.primary,
                }}
              >
                <span>{activePalette.emoji}</span>
                <span>{activePalette.name}</span>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {PALETTE_LIST.map((palette) => {
                  const isSelected = form.themeColor === palette.id;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => set("themeColor")(palette.id)}
                      className={`relative p-4 rounded-2xl border text-left transition-all duration-200 flex flex-col justify-between ${
                        isSelected
                          ? "bg-slate-900 text-white shadow-lg ring-2"
                          : "bg-slate-50/80 dark:bg-slate-800/60 hover:bg-slate-100/80 dark:hover:bg-slate-700/60 border-slate-200/70 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                      }`}
                      style={{
                        borderColor: isSelected ? palette.primary : undefined,
                        boxShadow:   isSelected ? `0 8px 24px -4px ${palette.glowColor}` : undefined,
                      }}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl select-none">{palette.emoji}</span>
                          <div>
                            <p className="text-[13.5px] font-extrabold leading-tight">
                              {palette.name}
                            </p>
                            <p className={`text-[10.5px] font-semibold mt-0.5 ${isSelected ? "text-slate-300" : "text-slate-400 dark:text-slate-400"}`}>
                              {palette.tagline}
                            </p>
                          </div>
                        </div>

                        {/* Selected Indicator & Mode Badge */}
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span
                            className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm"
                            style={{
                              backgroundColor: palette.isLight ? "rgba(234,179,8,0.15)" : "rgba(15,23,42,0.60)",
                              color:           palette.isLight ? "#d97706" : "#94a3b8",
                              border:          palette.isLight ? "1px solid rgba(217,119,6,0.30)" : "1px solid rgba(148,163,184,0.25)",
                            }}
                          >
                            {palette.isLight ? "☀️ Light" : "🌙 Dark"}
                          </span>
                          {isSelected && (
                            <div
                              className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-white"
                              style={{ background: palette.primary }}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                            </div>
                          )}
                        </div>
                      </div>

                      <p className={`text-[11px] leading-relaxed mb-3 ${isSelected ? "text-slate-300" : "text-slate-500 dark:text-slate-400"}`}>
                        {palette.description}
                      </p>

                      {/* Color Preview Swatch Bar */}
                      <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200/30 dark:border-slate-700/50">
                        {/* Background tone swatch */}
                        <div
                          className="w-4 h-4 rounded-md shadow-inner border border-slate-300/40 flex-shrink-0"
                          style={{ backgroundColor: palette.bodyBg }}
                          title={`Background: ${palette.bodyBg}`}
                        />
                        <span
                          className="w-4 h-4 rounded-full shadow-sm ring-1 ring-white/20 flex-shrink-0"
                          style={{ backgroundColor: palette.primary }}
                        />
                        <span
                          className="w-4 h-4 rounded-full shadow-sm ring-1 ring-white/20 flex-shrink-0"
                          style={{ backgroundColor: palette.secondary }}
                        />
                        <span
                          className="w-4 h-4 rounded-full shadow-sm ring-1 ring-white/20 flex-shrink-0"
                          style={{ backgroundColor: palette.accent }}
                        />
                        <div
                          className="flex-1 h-2 rounded-full ml-1"
                          style={{
                            background: `linear-gradient(90deg, ${palette.primary}, ${palette.secondary}, ${palette.accent})`,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Financial section ──────────────────────────────────────────── */}
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 overflow-hidden shadow-sm">
            <div className="px-6 py-4.5 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
              <h2 className="text-[13px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-[#f97316]" strokeWidth={2.5} />
                Financial Rates & Fees
              </h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                These charges are applied to the customer&apos;s bill at checkout.
              </p>
            </div>
            <div className="px-6 py-5 space-y-5">
              <SettingField
                label="Service Charge"
                description="Added as a percentage of the subtotal (e.g. 10 = 10%)."
                value={form.serviceCharge}
                onChange={set("serviceCharge")}
                icon={Percent}
                suffix="%"
              />
              <div className="h-px bg-slate-100 dark:bg-slate-700" />
              <SettingField
                label="Tax / VAT Rate"
                description="Applied as a percentage on top of the subtotal (e.g. 5 = 5%)."
                value={form.taxRate}
                onChange={set("taxRate")}
                icon={Percent}
                suffix="%"
              />
              <div className="h-px bg-slate-100 dark:bg-slate-700" />
              <SettingField
                label="Express Priority Fee"
                description="Flat fee charged when a customer opts for express queue priority."
                value={form.expressFee}
                onChange={set("expressFee")}
                icon={Zap}
                suffix="LKR"
              />
            </div>
          </div>

          {/* ── Order rules section ────────────────────────────────────────── */}
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 overflow-hidden shadow-sm">
            <div className="px-6 py-4.5 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
              <h2 className="text-[13px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#f97316]" strokeWidth={2.5} />
                Order Rules
              </h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                Rules that customers must meet before placing an order.
              </p>
            </div>
            <div className="px-6 py-5">
              <SettingField
                label="Minimum Order Amount"
                description="Customers cannot place an order below this subtotal. Set to 0 to disable."
                value={form.minimumOrderAmount}
                onChange={set("minimumOrderAmount")}
                icon={ShoppingBag}
                suffix="LKR"
              />
            </div>
          </div>

          {/* ── Error ─────────────────────────────────────────────────────── */}
          {error && (
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" strokeWidth={2} />
              <p className="text-[12px] font-medium text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* ── Save button ───────────────────────────────────────────────── */}
          <div className="flex items-center justify-end pt-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl text-[13px] font-bold text-white transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed shadow-md"
              style={{ background: saved ? "#16a34a" : "linear-gradient(135deg, #f97316, #ea580c)" }}
            >
              {saved ? (
                <><Check className="w-4 h-4" strokeWidth={2.5} /> Settings & Theme Saved</>
              ) : saving ? (
                <><div className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> Saving…</>
              ) : (
                <><Save className="w-4 h-4" strokeWidth={2} /> Save Settings & Sync Theme</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
