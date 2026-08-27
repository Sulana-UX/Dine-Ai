"use client";

import { useState, useRef } from "react";
import { Camera, Loader2, Plus } from "lucide-react";
import {
  profileService,
  uploadToCloudinary,
  type UserProfile,
  type Role,
} from "../_services/profile.service";

type ToastFn = (message: string, type: "success" | "error") => void;

interface Props {
  profile: UserProfile;
  role: Role;
  onUpdated: (updated: UserProfile) => void;
  onToast: ToastFn;
}

export default function AccountTab({ profile, role, onUpdated, onToast }: Props) {
  const [form, setForm] = useState({
    name: profile.name,
    phone: profile.phone ?? "",
    profilePic: profile.profilePic ?? "",
  });
  const [picPreview, setPicPreview] = useState<string | null>(null);
  const [uploading, setUploading]   = useState(false);
  const [saving, setSaving]         = useState(false);
  const fileRef                     = useRef<HTMLInputElement>(null);

  // ── Profile picture upload ─────────────────────────────────────────────────

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      onToast("Image must be under 5 MB.", "error");
      return;
    }

    const localUrl = URL.createObjectURL(file);
    setPicPreview(localUrl);
    setUploading(true);

    try {
      const updated = await profileService.uploadProfilePictureFile(file);
      onUpdated(updated);
      setForm((prev) => ({ ...prev, profilePic: updated.profilePic ?? "" }));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("profile-updated", { detail: updated }));
      }
      onToast("Profile picture updated successfully.", "success");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      URL.revokeObjectURL(localUrl);
      setPicPreview(null);
      setUploading(false);
      e.target.value = "";
    }
  }

  // ── Save ───────────────────────────────────────────────────────────────────

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      onToast("Name is required.", "error");
      return;
    }
    setSaving(true);
    try {
      const updated = await profileService.updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim() || undefined,
        profilePic: form.profilePic || undefined,
      });
      onUpdated(updated);
      onToast("Profile saved successfully.", "success");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to save profile.", "error");
    } finally {
      setSaving(false);
    }
  }

  // ── Derived ────────────────────────────────────────────────────────────────

  const avatarSrc = picPreview || form.profilePic || null;
  const initials  = form.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <form onSubmit={handleSave} className="space-y-5">

      {/* Avatar + upload ───────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
        <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 mb-4">
          Profile Picture
        </p>
        <div className="flex items-center gap-5">
          <div className="relative flex-shrink-0">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt="Profile"
                className="w-20 h-20 rounded-full object-cover ring-2 ring-slate-100 dark:ring-slate-700"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#f97316] to-[#ea580c] flex items-center justify-center shadow-[0_4px_14px_rgba(249,115,22,0.30)]">
                <span className="text-white text-2xl font-black">{initials}</span>
              </div>
            )}
            {uploading && (
              <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center">
                <Loader2 className="w-5 h-5 text-white animate-spin" />
              </div>
            )}
          </div>

          <div>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-[12px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 dark:hover:border-slate-500 disabled:opacity-50 transition-all"
            >
              <Camera className="w-3.5 h-3.5" strokeWidth={2} />
              {uploading ? "Uploading…" : "Change Photo"}
            </button>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
              JPEG, PNG or WebP · max 5 MB
            </p>
          </div>

          <input
            ref={fileRef}
            type="file"
            className="hidden"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
          />
        </div>
      </div>

      {/* Personal info ─────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
        <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 mb-4">
          Personal Information
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-slate-500 dark:text-slate-400">
              Full Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Your full name"
              className="px-3.5 py-[10px] text-[13px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
            />
          </div>

          {/* Phone */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-slate-500 dark:text-slate-400">
              Phone Number
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+94 77 000 0000"
              className="px-3.5 py-[10px] text-[13px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
            />
          </div>

          {/* Email — read-only */}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-slate-500 dark:text-slate-400">
              Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                value={profile.email}
                readOnly
                className="w-full px-3.5 py-[10px] text-[13px] text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl outline-none cursor-not-allowed select-none"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-bold tracking-[0.12em] uppercase text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-md">
                Read only
              </span>
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              To change your email address, please contact the manager.
            </p>
          </div>

        </div>
      </div>


      {/* Save ─────────────────────────────────────────────────────────────── */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-[13px] font-bold text-white bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-60 shadow-[0_4px_20px_rgba(249,115,22,0.32)] hover:shadow-[0_6px_26px_rgba(249,115,22,0.42)] transition-all"
        >
          {saving ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
          ) : (
            <>
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              Save Changes
            </>
          )}
        </button>
      </div>
    </form>
  );
}
