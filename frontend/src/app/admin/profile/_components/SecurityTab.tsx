"use client";

import { useState, useEffect } from "react";
import {
  Eye, EyeOff, Loader2, ShieldCheck, Monitor,
  Check, X, AlertCircle,
} from "lucide-react";
import { profileService, type ActivityLog } from "../_services/profile.service";

// ── Types ─────────────────────────────────────────────────────────────────────

type ToastFn = (message: string, type: "success" | "error") => void;
interface Props { onToast: ToastFn }

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1)  return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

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

function formatAction(a: string) {
  return ACTION_LABELS[a] ?? a.replace(/_/g, " ").toLowerCase();
}

// ── PasswordInput ─────────────────────────────────────────────────────────────

interface PasswordInputProps {
  id:           string;
  label:        string;
  value:        string;
  onChange:     (v: string) => void;
  placeholder?: string;
  onFocus?:     () => void;
}

function PasswordInput({ id, label, value, onChange, placeholder, onFocus }: PasswordInputProps) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-[10px] font-bold tracking-[0.15em] uppercase text-slate-500 dark:text-slate-400"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          placeholder={placeholder ?? "••••••••••••"}
          className="
            w-full px-3.5 pr-11 py-[10px] text-[13px]
            text-slate-700 dark:text-slate-200
            bg-slate-50 dark:bg-slate-700
            border border-slate-200 dark:border-slate-600
            rounded-xl outline-none
            focus:bg-white dark:focus:bg-slate-600
            focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10
            placeholder:text-slate-300 dark:placeholder:text-slate-500
            transition-all duration-200
          "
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

// ── PasswordStrength ──────────────────────────────────────────────────────────
// Rules are evaluated inline on every render — no external constants, no
// Tailwind class interpolation. The progress bar uses inline styles so the
// width and colour always reflect the live state, regardless of JIT purging.

function PasswordStrength({ password }: { password: string }) {
  const rules = [
    { key: "length",  label: "At least 8 characters",        pass: password.length >= 8 },
    { key: "upper",   label: "One uppercase letter (A–Z)",    pass: /[A-Z]/.test(password) },
    { key: "lower",   label: "One lowercase letter (a–z)",    pass: /[a-z]/.test(password) },
    { key: "number",  label: "One number (0–9)",              pass: /[0-9]/.test(password) },
    { key: "special", label: "One special symbol (!@#$%^&*)", pass: /[!@#$%^&*]/.test(password) },
  ];

  const passed  = rules.filter((r) => r.pass).length;
  const allPass = passed === 5;

  // Bar fill — inline style so Tailwind purging cannot interfere
  const barWidth = `${(passed / 5) * 100}%`;
  const barColor =
    passed === 0 ? "transparent" :
    passed <= 2  ? "#f87171" :   // red-400   — Weak
    passed === 3 ? "#fb923c" :   // orange-400 — Fair
    passed === 4 ? "#facc15" :   // yellow-400 — Good  (NOT green yet)
                   "#22c55e";    // green-500  — Strong (ALL 5 required)

  const strengthLabel =
    passed === 0 ? ""       :
    passed <= 2  ? "Weak"   :
    passed === 3 ? "Fair"   :
    passed === 4 ? "Good"   :
                   "Strong";

  const labelClass =
    passed <= 2  ? "text-red-400"                        :
    passed === 3 ? "text-orange-400"                     :
    passed === 4 ? "text-yellow-500 dark:text-yellow-400":
                   "text-green-500";

  return (
    <div className="mt-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 p-4 space-y-3">

      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400 dark:text-slate-500">
          Password Strength
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
            {passed}/5
          </span>
          {strengthLabel && (
            <span className={`text-[11px] font-black ${labelClass}`}>
              {strengthLabel}
            </span>
          )}
        </div>
      </div>

      {/* Progress bar — width and colour via inline style only */}
      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-600 overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{ width: barWidth, backgroundColor: barColor, transition: "all 0.3s ease" }}
        />
      </div>

      {/* Per-rule checklist */}
      <div className="space-y-1.5">
        {rules.map((rule) =>
          rule.pass ? (
            <div key={rule.key} className="flex items-center gap-2.5">
              <span className="flex-shrink-0 w-[18px] h-[18px] rounded-full bg-emerald-500 flex items-center justify-center">
                <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
              </span>
              <span className="text-[12px] font-medium text-emerald-600 dark:text-emerald-400">
                {rule.label}
              </span>
            </div>
          ) : (
            <div key={rule.key} className="flex items-center gap-2.5">
              <span className="flex-shrink-0 w-[18px] h-[18px] rounded-full border-2 border-slate-300 dark:border-slate-500" />
              <span className="text-[12px] font-medium text-slate-400 dark:text-slate-500">
                {rule.label}
              </span>
            </div>
          )
        )}
      </div>

      {/* All-pass confirmation */}
      {allPass && (
        <div className="flex items-center gap-2 pt-0.5">
          <div className="flex-1 h-px bg-emerald-200 dark:bg-emerald-800/40" />
          <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-[0.12em]">
            All requirements met
          </span>
          <div className="flex-1 h-px bg-emerald-200 dark:bg-emerald-800/40" />
        </div>
      )}
    </div>
  );
}

// ── AlertBanner ───────────────────────────────────────────────────────────────

function AlertBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40"
    >
      <AlertCircle className="w-4 h-4 text-red-500 dark:text-red-400 flex-shrink-0 mt-px" strokeWidth={2} />
      <p className="text-[12px] font-medium text-red-600 dark:text-red-400 leading-snug">
        {message}
      </p>
    </div>
  );
}

// ── SecurityTab ───────────────────────────────────────────────────────────────

export default function SecurityTab({ onToast }: Props) {
  const [oldPassword,     setOldPassword]     = useState("");
  const [newPassword,     setNewPassword]     = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving,          setSaving]          = useState(false);
  const [submitError,     setSubmitError]     = useState<string | null>(null);
  const [showStrength,    setShowStrength]    = useState(false);

  const [logs,     setLogs]     = useState<ActivityLog[]>([]);
  const [logsLoad, setLogsLoad] = useState(true);

  useEffect(() => {
    profileService.getActivityLogs(15)
      .then(setLogs)
      .catch(() => {})
      .finally(() => setLogsLoad(false));
  }, []);

  // ── Validation ─────────────────────────────────────────────────────────────
  // Explicit AND-chain — each condition is independently readable and testable.
  // Keep in sync with backend/src/profile/dto/change-password.dto.ts

  const isStrong =
    newPassword.length >= 8 &&
    /[A-Z]/.test(newPassword) &&
    /[a-z]/.test(newPassword) &&
    /[0-9]/.test(newPassword) &&
    /[!@#$%^&*]/.test(newPassword);

  const passwordsMatch    = newPassword.length > 0 && newPassword === confirmPassword;
  const bothFilled        = newPassword.length > 0 && confirmPassword.length > 0;
  const canSubmit         = oldPassword.trim().length > 0 && isStrong && passwordsMatch;

  // ── Handlers ───────────────────────────────────────────────────────────────

  function clearError() { setSubmitError(null); }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || saving) return;

    setSaving(true);
    setSubmitError(null);
    try {
      await profileService.changePassword({ oldPassword, newPassword, confirmPassword });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowStrength(false);
      onToast("Password changed successfully.", "success");
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to change password. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">

      {/* ── Current session ──────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Monitor className="w-4 h-4 text-slate-400 dark:text-slate-500" strokeWidth={2} />
          <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500">
            Current Session
          </p>
        </div>
        <div className="flex items-center gap-3 p-3.5 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/40 rounded-xl">
          <span className="relative flex h-2 w-2 flex-shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <div>
            <p className="text-[12px] font-semibold text-slate-700 dark:text-slate-200">
              Active now — Chrome on Windows
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
              Session expires in 7 days · IP 192.168.x.x
            </p>
          </div>
        </div>
      </div>

      {/* ── Change password ───────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-5">
          <ShieldCheck className="w-4 h-4 text-slate-400 dark:text-slate-500" strokeWidth={2} />
          <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500">
            Change Password
          </p>
        </div>

        <form onSubmit={handlePasswordChange} noValidate className="space-y-4">

          {/* 1 — Current password */}
          <PasswordInput
            id="old-password"
            label="Current Password"
            value={oldPassword}
            onChange={(v) => { setOldPassword(v); clearError(); }}
            placeholder="Your current password"
          />

          {/* 2 — New password + strength panel */}
          <div>
            <PasswordInput
              id="new-password"
              label="New Password"
              value={newPassword}
              placeholder="Min. 8 characters"
              onChange={(v) => {
                setNewPassword(v);
                clearError();
                if (!showStrength) setShowStrength(true);
              }}
              onFocus={() => setShowStrength(true)}
            />
            {showStrength && <PasswordStrength password={newPassword} />}
          </div>

          {/* 3 — Confirm password */}
          <PasswordInput
            id="confirm-password"
            label="Confirm New Password"
            value={confirmPassword}
            onChange={(v) => { setConfirmPassword(v); clearError(); }}
          />

          {/* Match indicator */}
          {bothFilled && (
            <div className={`flex items-center gap-2.5 text-[12px] font-semibold ${passwordsMatch ? "text-emerald-600 dark:text-emerald-400" : "text-red-500 dark:text-red-400"}`}>
              <span className={`flex-shrink-0 w-[18px] h-[18px] rounded-full flex items-center justify-center ${passwordsMatch ? "bg-emerald-500" : "bg-red-400"}`}>
                {passwordsMatch
                  ? <Check className="w-2.5 h-2.5 text-white" strokeWidth={3.5} />
                  : <X     className="w-2.5 h-2.5 text-white" strokeWidth={3.5} />
                }
              </span>
              {passwordsMatch ? "Passwords match" : "Passwords do not match"}
            </div>
          )}

          {/* API error */}
          {submitError && <AlertBanner message={submitError} />}

          {/* Hint + submit */}
          <div className="flex items-center justify-between pt-1">
            {!canSubmit && (newPassword.length > 0 || oldPassword.length > 0) && (
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                {!oldPassword.trim()
                  ? "Enter your current password to continue."
                  : !isStrong
                  ? "Complete all 5 requirements above to continue."
                  : !passwordsMatch
                  ? "Passwords must match to continue."
                  : ""}
              </p>
            )}
            <div className="ml-auto">
              <button
                type="submit"
                disabled={!canSubmit || saving}
                className="
                  flex items-center gap-2 px-6 py-2.5 rounded-xl
                  text-[13px] font-bold text-white
                  transition-all duration-200 disabled:cursor-not-allowed
                  bg-[#f97316] hover:bg-[#ea580c]
                  disabled:bg-slate-300 dark:disabled:bg-slate-600 disabled:shadow-none
                  shadow-[0_4px_20px_rgba(249,115,22,0.32)]
                  hover:enabled:shadow-[0_6px_26px_rgba(249,115,22,0.42)]
                "
              >
                {saving
                  ? <><Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} /> Updating…</>
                  : "Update Password"
                }
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* ── Activity log ──────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500">
            Recent Activity
          </p>
          {logs.length > 0 && (
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-lg">
              {logs.length} events
            </span>
          )}
        </div>

        {logsLoad ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-slate-300" />
          </div>
        ) : logs.length === 0 ? (
          <p className="text-[13px] text-slate-400 dark:text-slate-500 text-center py-8">
            No activity recorded yet.
          </p>
        ) : (
          <div className="space-y-px">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-[#f97316]/60 flex-shrink-0 mt-[5px]" />
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {formatAction(log.action)}
                  </p>
                  {log.details && (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                      {log.details}
                    </p>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 flex-shrink-0 mt-0.5">
                  {timeAgo(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
