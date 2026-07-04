"use client";

import { useState, useEffect } from "react";
import { X, Loader2, User, Mail, Phone, ChevronDown, UtensilsCrossed } from "lucide-react";
import type { StaffMember, Role, KitchenSection } from "../_services/staff.service";

interface FormState {
  name: string;
  email: string;
  role: Role;
  phone: string;
  kitchenSection: KitchenSection | "";
}

export interface FormPayload {
  name: string;
  email?: string;
  role: Role;
  phone?: string;
  kitchenSection?: KitchenSection;
}

interface StaffFormProps {
  editTarget: StaffMember | null;
  onClose: () => void;
  onSubmit: (data: FormPayload) => Promise<void>;
}

const ROLE_OPTIONS: { value: Role; label: string; desc: string }[] = [
  { value: "MANAGER", label: "Manager",  desc: "Full administrative access" },
  { value: "CHEF",    label: "Chef",     desc: "Kitchen & order management" },
  { value: "WAITER",  label: "Waiter",   desc: "Table service & orders" },
];

const SECTION_OPTIONS: { value: KitchenSection; label: string; desc: string }[] = [
  { value: "HOT",    label: "Hot Kitchen", desc: "Grills, stoves & hot plates" },
  { value: "COLD",   label: "Cold Kitchen", desc: "Salads, starters & raw prep" },
  { value: "PASTRY", label: "Pastry",       desc: "Desserts & baked goods" },
];

const EMPTY: FormState = { name: "", email: "", role: "WAITER", phone: "", kitchenSection: "" };

export default function StaffForm({ editTarget, onClose, onSubmit }: StaffFormProps) {
  const isEdit = !!editTarget;

  const [form, setForm] = useState<FormState>(() =>
    editTarget
      ? {
          name: editTarget.name,
          email: editTarget.email,
          role: editTarget.role,
          phone: editTarget.phone ?? "",
          kitchenSection: editTarget.kitchenSection ?? "",
        }
      : EMPTY,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError("");
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { setError("Full name is required."); return; }
    if (!isEdit && !form.email.trim()) { setError("Email address is required."); return; }
    if (!isEdit && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError("Enter a valid email address."); return;
    }
    if (form.role === "CHEF" && !form.kitchenSection) {
      setError("Please select a kitchen section for this chef."); return;
    }
    setSubmitting(true);
    setError("");
    try {
      await onSubmit({
        name: form.name.trim(),
        role: form.role,
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
        ...(!isEdit ? { email: form.email.trim().toLowerCase() } : {}),
        ...(form.role === "CHEF" && form.kitchenSection
          ? { kitchenSection: form.kitchenSection as KitchenSection }
          : { kitchenSection: undefined }),
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setSubmitting(false);
    }
  }

  const isChef = form.role === "CHEF";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[3px] p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl dark:shadow-slate-950 w-full max-w-md overflow-hidden">

        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-5 border-b border-slate-100 dark:border-slate-700">
          <div>
            <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-slate-400 dark:text-slate-500 mb-1">
              {isEdit ? "Edit Profile" : "New Account"}
            </p>
            <h2 className="text-[18px] font-black text-slate-800 dark:text-slate-100 tracking-tight">
              {isEdit ? editTarget!.name : "Add Staff Member"}
            </h2>
            {!isEdit && (
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                A temporary password will be emailed automatically.
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 -mt-1 -mr-1 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">

          {/* Name */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tracking-[0.1em] uppercase block mb-1.5">
              Full Name <span className="text-[#f97316]">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-300 dark:text-slate-500" strokeWidth={2} />
              <input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Sarah Chen"
                autoFocus
                className="w-full pl-9 pr-4 py-2.5 text-[13px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none placeholder:text-slate-300 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all duration-200"
              />
            </div>
          </div>

          {/* Email (create only) */}
          {!isEdit && (
            <div>
              <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tracking-[0.1em] uppercase block mb-1.5">
                Email Address <span className="text-[#f97316]">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-300 dark:text-slate-500" strokeWidth={2} />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="staff@restaurant.com"
                  className="w-full pl-9 pr-4 py-2.5 text-[13px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none placeholder:text-slate-300 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all duration-200"
                />
              </div>
            </div>
          )}

          {/* Role */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tracking-[0.1em] uppercase block mb-1.5">
              Role <span className="text-[#f97316]">*</span>
            </label>
            <div className="relative">
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" strokeWidth={2} />
              <select
                value={form.role}
                onChange={(e) => {
                  set("role", e.target.value as Role);
                  if (e.target.value !== "CHEF") set("kitchenSection", "");
                }}
                className="w-full px-4 py-2.5 text-[13px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none appearance-none cursor-pointer focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all duration-200"
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} — {opt.desc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Kitchen Section (Chef only) */}
          {isChef && (
            <div>
              <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tracking-[0.1em] uppercase block mb-1.5">
                Kitchen Section <span className="text-[#f97316]">*</span>
              </label>
              <div className="relative">
                <UtensilsCrossed className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-300 dark:text-slate-500" strokeWidth={2} />
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" strokeWidth={2} />
                <select
                  value={form.kitchenSection}
                  onChange={(e) => set("kitchenSection", e.target.value as KitchenSection | "")}
                  className="w-full pl-9 pr-8 py-2.5 text-[13px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none appearance-none cursor-pointer focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all duration-200"
                >
                  <option value="">Select a section…</option>
                  {SECTION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} — {opt.desc}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Phone */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tracking-[0.1em] uppercase block mb-1.5">
              Phone{" "}
              <span className="text-slate-300 dark:text-slate-600 font-normal normal-case text-[10px]">optional</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-300 dark:text-slate-500" strokeWidth={2} />
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full pl-9 pr-4 py-2.5 text-[13px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none placeholder:text-slate-300 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all duration-200"
              />
            </div>
          </div>

          {/* Error banner */}
          {error && (
            <div className="flex items-center gap-2 px-3 py-2.5 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/40 rounded-xl">
              <div className="w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0" />
              <p className="text-[12px] text-red-600 dark:text-red-400 font-medium">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold text-slate-500 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-bold text-white bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-60 shadow-[0_4px_14px_rgba(249,115,22,0.3)] hover:shadow-[0_6px_20px_rgba(249,115,22,0.4)] transition-all duration-200"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2.5} />}
              {isEdit ? "Save Changes" : "Create & Send Email"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
