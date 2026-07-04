"use client";

import { useState } from "react";
import {
  X, Sparkles, Plus, Loader2, ChevronDown,
} from "lucide-react";
import type { MenuItem, MenuItemFormData, MenuCategory } from "@/types";
import { menuService } from "../_services/menu.service";
import ImageUpload from "./ImageUpload";

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES: { value: MenuCategory; label: string }[] = [
  { value: "MAIN_COURSE", label: "Main Course" },
  { value: "FAST_FOOD",   label: "Fast Food"   },
  { value: "APPETIZERS",  label: "Appetizers"  },
  { value: "DESSERTS",    label: "Desserts"    },
  { value: "DRINKS",      label: "Drinks"      },
];

const EMPTY_FORM: MenuItemFormData = {
  name: "", description: "", price: 0, category: "",
  estimatedPrepTime: 15, imageUrl: "",
  aiTags: [], timeSlots: [], weatherTags: [], isAvailable: true,
};

// ─── TagPills ─────────────────────────────────────────────────────────────────

function TagPills({
  label, tags, color,
  onAdd, onRemove,
}: {
  label:    string;
  tags:     string[];
  color:    string;
  onAdd:    (t: string) => void;
  onRemove: (t: string) => void;
}) {
  const [input, setInput] = useState("");

  function commit() {
    const t = input.trim();
    if (t && !tags.includes(t)) onAdd(t);
    setInput("");
  }

  return (
    <div>
      <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-slate-400 dark:text-slate-500 mb-1.5">
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5 items-center">
        {tags.map((tag) => (
          <span
            key={tag}
            className={`flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${color}`}
          >
            {tag}
            <button
              type="button"
              onClick={() => onRemove(tag)}
              className="opacity-60 hover:opacity-100 transition-opacity"
            >
              <X className="w-2.5 h-2.5" strokeWidth={3} />
            </button>
          </span>
        ))}
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } }}
            placeholder="Add…"
            className="
              text-[11px] text-slate-700 dark:text-slate-300
              border border-dashed border-slate-300 dark:border-slate-600 rounded-full
              px-2.5 py-0.5 w-20 outline-none
              bg-transparent
              focus:border-[#f97316] focus:w-28 transition-all duration-200
            "
          />
          <button
            type="button"
            onClick={commit}
            className="text-slate-400 hover:text-[#f97316] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Field wrapper ────────────────────────────────────────────────────────────

function Field({
  label, error, required, children,
}: {
  label: string; error?: string; required?: boolean; children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10px] font-bold tracking-[0.18em] uppercase text-slate-400 dark:text-slate-500">
        {label}{required && <span className="text-[#f97316] ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-[11px] text-red-500">{error}</p>}
    </div>
  );
}

const INPUT =
  "w-full px-3.5 py-2.5 text-[13px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none placeholder:text-slate-300 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all duration-200";

// ─── Props ────────────────────────────────────────────────────────────────────

export interface AddMenuItemFormProps {
  open:     boolean;
  editItem: MenuItem | null;
  onClose:  () => void;
  onSave:   (data: MenuItemFormData, id?: number) => Promise<void>;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AddMenuItemForm({
  open, editItem, onClose, onSave,
}: AddMenuItemFormProps) {
  const isEditing = !!editItem;

  const [form, setForm] = useState<MenuItemFormData>(() =>
    editItem
      ? {
          name:              editItem.name,
          description:       editItem.description ?? "",
          price:             editItem.price,
          category:          editItem.category,
          estimatedPrepTime: editItem.estimatedPrepTime,
          imageUrl:          editItem.imageUrl ?? "",
          aiTags:            [...editItem.aiTags],
          timeSlots:         [...editItem.timeSlots],
          weatherTags:       [...editItem.weatherTags],
          isAvailable:       editItem.isAvailable,
        }
      : EMPTY_FORM
  );
  const [imagePreview, setImagePreview] = useState(editItem?.imageUrl ?? "");
  const [isUploading,  setIsUploading]  = useState(false);
  const [isAiLoading,  setIsAiLoading]  = useState(false);
  const [isSaving,     setIsSaving]     = useState(false);
  const [errors,       setErrors]       = useState<Partial<Record<keyof MenuItemFormData, string>>>({});

  // Helpers ─────────────────────────────────────────────────────────────────────

  function set<K extends keyof MenuItemFormData>(key: K, value: MenuItemFormData[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function addTag(key: "aiTags" | "timeSlots" | "weatherTags", tag: string) {
    setForm((f) => ({ ...f, [key]: [...f[key], tag] }));
  }
  function removeTag(key: "aiTags" | "timeSlots" | "weatherTags", tag: string) {
    setForm((f) => ({ ...f, [key]: f[key].filter((t) => t !== tag) }));
  }

  // Image handling ──────────────────────────────────────────────────────────────

  async function handleFileSelected(file: File) {
    setImagePreview(URL.createObjectURL(file));
    setIsUploading(true);
    try {
      const url = await menuService.uploadImage(file);
      set("imageUrl", url);
    } finally {
      setIsUploading(false);
    }
  }

  function handleImageClear() {
    setImagePreview("");
    set("imageUrl", "");
  }

  // AI Magic ────────────────────────────────────────────────────────────────────

  async function handleAiMagic() {
    if (!form.description.trim()) {
      setErrors((e) => ({ ...e, description: "Add a description so the AI has something to work with." }));
      return;
    }
    if (!form.category) {
      setErrors((e) => ({ ...e, category: "Select a category first." }));
      return;
    }
    setIsAiLoading(true);
    try {
      const tags = await menuService.generateAiTags(form.description, form.category as MenuCategory, form.name);
      setForm((f) => ({
        ...f,
        aiTags:      tags.aiTags,
        timeSlots:   tags.timeSlots,
        weatherTags: tags.weatherTags,
      }));
    } finally {
      setIsAiLoading(false);
    }
  }

  // Validation ──────────────────────────────────────────────────────────────────

  function validate(): boolean {
    const e: typeof errors = {};
    if (!form.name.trim())            e.name              = "Name is required.";
    if (form.price <= 0)              e.price             = "Price must be greater than 0.";
    if (!form.category)               e.category          = "Please select a category.";
    if (form.estimatedPrepTime <= 0)  e.estimatedPrepTime = "Enter a valid prep time.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  // Submit ──────────────────────────────────────────────────────────────────────

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setIsSaving(true);
    try {
      await onSave(form, editItem?.id);
      onClose();
    } finally {
      setIsSaving(false);
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] transition-opacity duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Slide-over panel */}
      <aside
        className={`
          fixed inset-y-0 right-0 z-50 w-full max-w-lg
          bg-white dark:bg-slate-800 shadow-2xl flex flex-col
          transition-transform duration-300 ease-out
          ${open ? "translate-x-0" : "translate-x-full"}
        `}
        aria-label={isEditing ? "Edit menu item" : "Add menu item"}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-700 flex-shrink-0">
          <div>
            <p className="text-[9px] font-bold tracking-[0.25em] uppercase text-slate-400 dark:text-slate-500">
              {isEditing ? "Editing item" : "Smart Menu"}
            </p>
            <h2 className="text-[16px] font-black text-slate-800 dark:text-slate-100 mt-0.5">
              {isEditing ? editItem!.name : "Add New Item"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>

        {/* Scrollable form body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

          {/* ① Image upload */}
          <Field label="Item Photo">
            <ImageUpload
              preview={imagePreview}
              isUploading={isUploading}
              onFile={handleFileSelected}
              onClear={handleImageClear}
            />
          </Field>

          {/* ② Name */}
          <Field label="Item Name" required error={errors.name}>
            <input
              type="text"
              placeholder="e.g. Grilled Salmon Fillet"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className={INPUT}
            />
          </Field>

          {/* ③ Price + Prep time */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (USD)" required error={errors.price}>
              <div className="relative">
                <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400 dark:text-slate-500 text-[13px] font-semibold pointer-events-none">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={form.price || ""}
                  onChange={(e) => set("price", parseFloat(e.target.value) || 0)}
                  className={`${INPUT} pl-7`}
                />
              </div>
            </Field>
            <Field label="Prep Time (min)" required error={errors.estimatedPrepTime}>
              <input
                type="number"
                min="1"
                placeholder="15"
                value={form.estimatedPrepTime || ""}
                onChange={(e) => set("estimatedPrepTime", parseInt(e.target.value) || 0)}
                className={INPUT}
              />
            </Field>
          </div>

          {/* ④ Category */}
          <Field label="Category" required error={errors.category}>
            <div className="relative">
              <select
                value={form.category}
                onChange={(e) => set("category", e.target.value as MenuCategory)}
                className={`${INPUT} appearance-none pr-10 cursor-pointer`}
              >
                <option value="">Select a category…</option>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" strokeWidth={2} />
            </div>
          </Field>

          {/* ⑤ Description */}
          <Field label="Description" error={errors.description}>
            <textarea
              placeholder="Describe the dish — flavour, technique, ingredients. The more detail, the smarter the AI suggestions."
              rows={3}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              className={`${INPUT} resize-none leading-relaxed`}
            />
          </Field>

          {/* ⑥ AI Magic section */}
          <div className="rounded-2xl border border-dashed border-orange-200 dark:border-orange-800/30 bg-orange-50/50 dark:bg-orange-900/10 p-4 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#f97316]" strokeWidth={2} />
                  AI Magic Tags
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  Auto-generate tags from your description and category.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAiMagic}
                disabled={isAiLoading}
                className="
                  flex items-center gap-2 px-4 py-2 rounded-xl flex-shrink-0
                  bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-60 disabled:cursor-not-allowed
                  text-white text-[12px] font-bold
                  shadow-[0_2px_12px_rgba(249,115,22,0.3)]
                  hover:shadow-[0_4px_18px_rgba(249,115,22,0.4)]
                  transition-all duration-200
                "
              >
                {isAiLoading ? (
                  <><Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2} /> Thinking…</>
                ) : (
                  <><Sparkles className="w-3.5 h-3.5" strokeWidth={2} /> Generate</>
                )}
              </button>
            </div>

            <TagPills
              label="AI Tags"
              tags={form.aiTags}
              color="bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400"
              onAdd={(t)    => addTag("aiTags", t)}
              onRemove={(t) => removeTag("aiTags", t)}
            />
            <TagPills
              label="Time Slots"
              tags={form.timeSlots}
              color="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
              onAdd={(t)    => addTag("timeSlots", t)}
              onRemove={(t) => removeTag("timeSlots", t)}
            />
            <TagPills
              label="Weather Tags"
              tags={form.weatherTags}
              color="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400"
              onAdd={(t)    => addTag("weatherTags", t)}
              onRemove={(t) => removeTag("weatherTags", t)}
            />
          </div>

          {/* ⑦ Availability */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-700/50 border border-slate-100 dark:border-slate-700">
            <div>
              <p className="text-[12px] font-semibold text-slate-700 dark:text-slate-200">Available on menu</p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">Guests can see and order this item.</p>
            </div>
            <button
              type="button"
              onClick={() => set("isAvailable", !form.isAvailable)}
              className={`relative h-6 w-11 flex-shrink-0 cursor-pointer rounded-full transition-colors duration-200 focus:outline-none ${
                form.isAvailable ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
              }`}
            >
              <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                form.isAvailable ? "translate-x-5" : "translate-x-0"
              }`} />
            </button>
          </div>

        </form>

        {/* Sticky footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-[13px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="menu-item-form"
            onClick={handleSubmit}
            disabled={isSaving || isUploading}
            className="
              flex-1 flex items-center justify-center gap-2
              py-2.5 rounded-xl
              bg-[#f97316] hover:bg-[#ea580c]
              disabled:opacity-60 disabled:cursor-not-allowed
              text-white text-[13px] font-bold
              shadow-[0_2px_12px_rgba(249,115,22,0.3)]
              transition-all duration-200
            "
          >
            {isSaving ? (
              <><Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} /> Saving…</>
            ) : (
              isEditing ? "Save Changes" : "Add Item"
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
