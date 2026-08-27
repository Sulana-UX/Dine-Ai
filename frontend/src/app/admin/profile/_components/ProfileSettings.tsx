"use client";

import { useState, useEffect, useRef } from "react";
import {
  User, Shield, Sliders, Loader2, CheckCircle2, AlertCircle,
  Camera, Eye, EyeOff, Sun, Moon, Volume2, VolumeX, Monitor,
} from "lucide-react";
import Image from "next/image";
import { useTheme } from "@/providers/ThemeProvider";
import { profileService, uploadToCloudinary, type UserProfile, type Role, type ActivityLog } from "../_services/profile.service";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type Tab        = "account" | "security" | "preferences";
type ToastEntry = { id: number; message: string; type: "success" | "error" };

// ─────────────────────────────────────────────────────────────────────────────
// Helper — password strength
// ─────────────────────────────────────────────────────────────────────────────

function getPasswordStrength(pwd: string): {
  pct: number;
  barClass: string;
  labelClass: string;
  label: string;
} {
  if (pwd.length === 0) return { pct: 0,   barClass: "",                  labelClass: "",                label: ""       };
  if (pwd.length <  4)  return { pct: 25,  barClass: "bg-red-400",        labelClass: "text-red-500",    label: "Weak"   };
  if (pwd.length <  8)  return { pct: 65,  barClass: "bg-yellow-400",     labelClass: "text-yellow-500", label: "Fair"   };
  return                       { pct: 100, barClass: "bg-emerald-400",    labelClass: "text-emerald-600",label: "Strong" };
}

// ─────────────────────────────────────────────────────────────────────────────
// Helper — relative time
// ─────────────────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1)  return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helper — action label map for activity log
// ─────────────────────────────────────────────────────────────────────────────

const ACTION_LABELS: Record<string, string> = {
  PROFILE_UPDATED:         "Profile updated",
  PROFILE_PICTURE_UPDATED: "Profile picture updated",
  PASSWORD_CHANGED:        "Password changed",
  USER_LOGIN:              "Signed in",
  STAFF_CREATED:           "Staff member added",
  STAFF_UPDATED:           "Staff member edited",
  STAFF_SUSPENDED:         "Staff member suspended",
  STAFF_RESTORED:          "Staff member restored",
  STAFF_DELETED:           "Staff member removed",
  STAFF_RECREATED:         "Staff member reactivated",
};

// ─────────────────────────────────────────────────────────────────────────────
// Sub-component — password input with show/hide toggle
// ─────────────────────────────────────────────────────────────────────────────

function PasswordInput({
  id, label, value, onChange, placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[10px] font-bold tracking-[0.15em] uppercase text-slate-500 dark:text-slate-400">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? "••••••••••••"}
          className="w-full px-3.5 pr-11 py-[10px] text-[13px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
        />
        <button
          type="button"
          aria-label={show ? "Hide password" : "Show password"}
          onClick={() => setShow((v) => !v)}
          className="absolute inset-y-0 right-3 flex items-center text-slate-300 dark:text-slate-500 hover:text-slate-500 dark:hover:text-slate-300 transition-colors"
        >
          {show
            ? <EyeOff className="w-4 h-4" strokeWidth={2} />
            : <Eye    className="w-4 h-4" strokeWidth={2} />
          }
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-component — accessible toggle switch
// ─────────────────────────────────────────────────────────────────────────────

function Toggle({
  checked, onChange, label, description, icon: IdleIcon, activeIcon: OnIcon,
}: {
  checked: boolean;
  onChange: (v?: boolean) => void;
  label: string;
  description: string;
  icon: React.ElementType;
  activeIcon: React.ElementType;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${checked ? "bg-[#f97316]/10" : "bg-slate-100 dark:bg-slate-700"}`}>
          {checked
            ? <OnIcon   className="w-4 h-4 text-[#f97316]" strokeWidth={2} />
            : <IdleIcon className="w-4 h-4 text-slate-400 dark:text-slate-500" strokeWidth={2} />
          }
        </div>
        <div>
          <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">{label}</p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{description}</p>
        </div>
      </div>

      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative flex-shrink-0 w-11 h-6 rounded-full transition-colors duration-200 ${checked ? "bg-[#f97316]" : "bg-slate-200 dark:bg-slate-600"}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white dark:bg-slate-200 rounded-full shadow-sm transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`} />
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab config
// ─────────────────────────────────────────────────────────────────────────────

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "account",     label: "Account",     icon: User    },
  { id: "security",    label: "Security",    icon: Shield  },
  { id: "preferences", label: "Preferences", icon: Sliders },
];

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────

export default function ProfileSettings({ role }: { role: Role }) {
  // ── Shared ──────────────────────────────────────────────────────────────────
  const [activeTab,      setActiveTab]      = useState<Tab>("account");
  const [profile,        setProfile]        = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [toasts,         setToasts]         = useState<ToastEntry[]>([]);

  // ── Account tab ─────────────────────────────────────────────────────────────
  const [name,          setName]          = useState("");
  const [phone,         setPhone]         = useState("");
  const [profilePic,    setProfilePic]    = useState("");
  const [picPreview,    setPicPreview]    = useState<string | null>(null);
  const [uploading,     setUploading]     = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const fileRef    = useRef<HTMLInputElement>(null);
  const blobUrlRef = useRef<string | null>(null);

  // ── Security tab ────────────────────────────────────────────────────────────
  const [oldPassword,     setOldPassword]     = useState("");
  const [newPassword,     setNewPassword]     = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword,  setSavingPassword]  = useState(false);
  const [activityLogs,    setActivityLogs]    = useState<ActivityLog[]>([]);
  const [logsLoading,     setLogsLoading]     = useState(true);

  // ── Preferences tab ─────────────────────────────────────────────────────────
  const { isDark, toggleTheme }           = useTheme();
  const [soundAlerts,   setSoundAlerts]   = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem("dineai_sound_alerts") !== "false" : true
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // Effects
  // ─────────────────────────────────────────────────────────────────────────────

  // Load profile on mount and seed account-tab form
  useEffect(() => {
    profileService.getProfile()
      .then((data) => {
        setProfile(data);
        setName(data.name);
        setPhone(data.phone ?? "");
        setProfilePic(data.profilePic ?? "");
      })
      .catch(() => {})
      .finally(() => setProfileLoading(false));
  }, []);

  // Load activity log on mount
  useEffect(() => {
    profileService.getActivityLogs(15)
      .then(setActivityLogs)
      .catch(() => {})
      .finally(() => setLogsLoading(false));
  }, []);

  // Revoke the blob URL only AFTER React has committed the render
  // that cleared picPreview, so the <img> is no longer referencing the blob
  // when it gets released. Revoking synchronously in the finally block causes
  // ERR_FILE_NOT_FOUND because React may not have painted the new src yet.
  useEffect(() => {
    if (!picPreview && blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, [picPreview]);

  // ─────────────────────────────────────────────────────────────────────────────
  // Toast
  // ─────────────────────────────────────────────────────────────────────────────

  function pushToast(message: string, type: "success" | "error") {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Account tab handlers
  // ─────────────────────────────────────────────────────────────────────────────

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      pushToast("Image must be under 5 MB.", "error");
      return;
    }

    // Store blob in a ref so the useEffect can revoke it after React paints.
    const localUrl = URL.createObjectURL(file);
    blobUrlRef.current = localUrl;
    setPicPreview(localUrl);
    setUploading(true);

    try {
      // Direct and secure upload to Cloudinary via backend server endpoint
      const updated = await profileService.uploadProfilePictureFile(file);
      setProfile(updated);
      setProfilePic(updated.profilePic ?? "");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("profile-updated", { detail: updated }));
      }

      pushToast("Profile picture updated successfully.", "success");
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      // Setting picPreview to null triggers the useEffect (Effect 3) which
      // revokes blobUrlRef.current AFTER React commits the render — preventing
      // the ERR_FILE_NOT_FOUND that occurs when revoking synchronously here.
      setPicPreview(null);
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { pushToast("Name is required.", "error"); return; }
    setSavingProfile(true);
    try {
      const effectiveRole = profile?.role ?? role;
      const updated = await profileService.updateProfile({
        name: name.trim(),
        phone: phone.trim() || undefined,
        profilePic: profilePic || undefined,
      });
      setProfile(updated);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("profile-updated", { detail: updated }));
      }
      pushToast("Profile saved successfully.", "success");
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Failed to save.", "error");
    } finally {
      setSavingProfile(false);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Security tab handlers
  // ─────────────────────────────────────────────────────────────────────────────

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    if (!oldPassword || !newPassword || !confirmPassword) {
      pushToast("All password fields are required.", "error"); return;
    }
    if (newPassword !== confirmPassword) {
      pushToast("New passwords do not match.", "error"); return;
    }
    if (newPassword.length < 8) {
      pushToast("New password must be at least 8 characters.", "error"); return;
    }
    if (newPassword === oldPassword) {
      pushToast("New password must differ from the current one.", "error"); return;
    }
    setSavingPassword(true);
    try {
      await profileService.changePassword({ oldPassword, newPassword, confirmPassword });
      setOldPassword(""); setNewPassword(""); setConfirmPassword("");
      pushToast("Password changed successfully.", "success");
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Failed to change password.", "error");
    } finally {
      setSavingPassword(false);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Derived values
  // ─────────────────────────────────────────────────────────────────────────────

  const effectiveRole = (profile?.role ?? role) as Role;
  const avatarSrc     = picPreview || profilePic || null;
  const initials      = (profile?.name ?? name)
    .split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
  const pwdStrength   = getPasswordStrength(newPassword);

  // ─────────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <div className="p-6 lg:p-8 max-w-3xl mx-auto font-poppins">

      {/* ── Toast stack ────────────────────────────────────────────────────── */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-[13px] font-semibold pointer-events-auto ${
              t.type === "success" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
            }`}
          >
            {t.type === "success"
              ? <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2} />
              : <AlertCircle  className="w-4 h-4 shrink-0" strokeWidth={2} />
            }
            {t.message}
          </div>
        ))}
      </div>

      {/* ── Page heading ────────────────────────────────────────────────────── */}
      <div className="mb-6">
        <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-slate-400 mb-1">Account</p>
        <h1 className="text-[1.75rem] font-black text-slate-800 dark:text-slate-100 tracking-tight">Profile Settings</h1>
        <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5">Manage your account details, security, and preferences.</p>
      </div>

      {profileLoading ? (
        <div className="flex items-center justify-center py-32">
          <Loader2 className="w-7 h-7 animate-spin text-slate-300" />
        </div>
      ) : (
        <div className="space-y-5">

          {/* ── Profile header card ─────────────────────────────────────────── */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-5 flex items-center gap-4">
            {avatarSrc ? (
              <Image src={avatarSrc} alt="Avatar" width={56} height={56} className="w-14 h-14 rounded-full object-cover ring-2 ring-slate-100 flex-shrink-0" unoptimized />
            ) : (
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#f97316] to-[#ea580c] flex items-center justify-center shadow-[0_4px_14px_rgba(249,115,22,0.30)] flex-shrink-0">
                <span className="text-white text-lg font-black">{initials}</span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-[16px] font-black text-slate-800 dark:text-slate-100 truncate leading-tight">{profile?.name ?? "—"}</p>
              <p className="text-[12px] text-slate-400 dark:text-slate-500 truncate mt-0.5">{profile?.email}</p>
            </div>
            <span className="text-[9px] font-black tracking-[0.18em] uppercase px-3 py-1.5 rounded-full bg-[#f97316]/10 text-[#f97316] flex-shrink-0 border border-[#f97316]/20">
              {effectiveRole}
            </span>
          </div>

          {/* ── Tab navigation ───────────────────────────────────────────────── */}
          <div className="flex gap-1 bg-slate-100 dark:bg-slate-700/50 p-1 rounded-xl w-fit">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[12px] font-semibold transition-all duration-150 ${
                  activeTab === id
                    ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-sm"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={2} />
                {label}
              </button>
            ))}
          </div>

          {/* ══════════════════════════════════════════════════════════════════
              ACCOUNT TAB
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === "account" && (
            <form onSubmit={handleSaveProfile} className="space-y-5">

              {/* Avatar upload */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 mb-4">Profile Picture</p>
                <div className="flex items-center gap-5">
                  <div className="relative flex-shrink-0">
                    {avatarSrc ? (
                      <Image src={avatarSrc} alt="Preview" width={80} height={80} className="w-20 h-20 rounded-full object-cover ring-2 ring-slate-100" unoptimized />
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
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">JPEG, PNG, WebP · max 5 MB</p>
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

              {/* Personal info */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 mb-4">Personal Information</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-slate-500 dark:text-slate-400">
                      Full Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="px-3.5 py-[10px] text-[13px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-slate-500 dark:text-slate-400">Phone</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+94 77 000 0000"
                      className="px-3.5 py-[10px] text-[13px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
                    />
                  </div>

                  {/* Email — read-only */}
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-slate-500 dark:text-slate-400">Email Address</label>
                    <div className="relative">
                      <input
                        type="email"
                        value={profile?.email ?? ""}
                        readOnly
                        className="w-full px-3.5 py-[10px] text-[13px] text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl outline-none cursor-not-allowed"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-bold tracking-[0.1em] uppercase text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-md">
                        Read only
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500">To change your email, please contact the manager.</p>
                  </div>

                </div>
              </div>


              {/* Save button */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-[13px] font-bold text-white bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-60 shadow-[0_4px_20px_rgba(249,115,22,0.32)] hover:shadow-[0_6px_26px_rgba(249,115,22,0.42)] transition-all"
                >
                  {savingProfile ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : "Save Changes"}
                </button>
              </div>
            </form>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              SECURITY TAB
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === "security" && (
            <div className="space-y-5">

              {/* Mock current session */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Monitor className="w-4 h-4 text-slate-400 dark:text-slate-500" strokeWidth={2} />
                  <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500">Current Session</p>
                </div>
                <div className="flex items-center gap-3 p-3.5 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/40 rounded-xl">
                  <span className="relative flex h-2 w-2 flex-shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <div>
                    <p className="text-[12px] font-semibold text-slate-700 dark:text-slate-200">Active now — Chrome on Windows</p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Session expires in 7 days</p>
                  </div>
                </div>
              </div>

              {/* Change password */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 mb-4">Change Password</p>
                <form onSubmit={handlePasswordChange} className="space-y-4">
                  <PasswordInput id="old-pw"      label="Current Password"    value={oldPassword}     onChange={setOldPassword}     placeholder="Your current password" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <PasswordInput id="new-pw"     label="New Password"        value={newPassword}     onChange={setNewPassword}     placeholder="Min. 8 characters" />
                    <PasswordInput id="confirm-pw" label="Confirm New Password" value={confirmPassword} onChange={setConfirmPassword} />
                  </div>

                  {/* FIX: Password strength bar — 3 stages with smooth CSS transition */}
                  {newPassword.length > 0 && (
                    <div className="space-y-1 pt-0.5">
                      <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ease-in-out ${pwdStrength.barClass}`}
                          style={{ width: `${pwdStrength.pct}%` }}
                        />
                      </div>
                      <p className={`text-[10px] font-bold ${pwdStrength.labelClass}`}>
                        {pwdStrength.label}
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={savingPassword}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-[13px] font-bold text-white bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-60 shadow-[0_4px_20px_rgba(249,115,22,0.32)] hover:shadow-[0_6px_26px_rgba(249,115,22,0.42)] transition-all"
                    >
                      {savingPassword ? <><Loader2 className="w-4 h-4 animate-spin" /> Updating…</> : "Update Password"}
                    </button>
                  </div>
                </form>
              </div>

              {/* Activity log */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500">Recent Activity</p>
                  {activityLogs.length > 0 && (
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-lg">
                      {activityLogs.length} events
                    </span>
                  )}
                </div>
                {logsLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-slate-300" /></div>
                ) : activityLogs.length === 0 ? (
                  <p className="text-[13px] text-slate-400 text-center py-8">No activity recorded yet.</p>
                ) : (
                  <div className="space-y-px">
                    {activityLogs.map((log) => (
                      <div key={log.id} className="flex items-start gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#f97316]/60 flex-shrink-0 mt-[5px]" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                            {ACTION_LABELS[log.action] ?? log.action.replace(/_/g, " ").toLowerCase()}
                          </p>
                          {log.details && <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">{log.details}</p>}
                        </div>
                        <span className="text-[10px] text-slate-400 flex-shrink-0 mt-0.5">{timeAgo(log.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              PREFERENCES TAB
          ══════════════════════════════════════════════════════════════════ */}
          {activeTab === "preferences" && (
            <div className="space-y-5">

              {/* Display */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 mb-1">Display Settings</p>
                <p className="text-[11px] text-slate-400 mb-2">Saved locally in your browser.</p>
                <div className="divide-y divide-slate-50 dark:divide-slate-700">
                  {/* FIX: prefsHydrated guard prevents the toggle rendering before
                      localStorage is read, eliminating SSR hydration mismatch */}
                  <Toggle
                    checked={isDark}
                    onChange={() => toggleTheme()}
                    label="Dark Mode"
                    description="Switch to a darker interface to reduce eye strain"
                    icon={Sun}
                    activeIcon={Moon}
                  />
                </div>
              </div>

              {/* Notifications */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 mb-1">Notification Settings</p>
                <p className="text-[11px] text-slate-400 mb-2">Control real-time alerts in the dashboard.</p>
                <div className="divide-y divide-slate-50 dark:divide-slate-700">
                  <Toggle
                    checked={soundAlerts}
                    onChange={() => {
                      const next = !soundAlerts;
                      setSoundAlerts(next);
                      localStorage.setItem("dineai_sound_alerts", String(next));
                    }}
                    label="Sound Alerts"
                    description="Play an audio chime when a new order comes in"
                    icon={VolumeX}
                    activeIcon={Volume2}
                  />
                </div>
              </div>

              <div className="flex gap-3 px-4 py-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-xl">
                <div className="w-1 rounded-full bg-slate-300 flex-shrink-0" />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Dark mode requires{" "}
                  <code className="font-mono bg-slate-200 dark:bg-slate-700 px-1 rounded text-slate-600 dark:text-slate-300">darkMode: &apos;class&apos;</code>{" "}
                  in your <code className="font-mono bg-slate-200 dark:bg-slate-700 px-1 rounded text-slate-600 dark:text-slate-300">tailwind.config</code>.
                  Preferences reset if browser data is cleared.
                </p>
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
