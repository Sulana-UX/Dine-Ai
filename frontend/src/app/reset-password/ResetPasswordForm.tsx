"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle2 } from "lucide-react";

// Must stay in sync with the backend ResetPasswordDto / STRONG_PW_RE.
const STRONG_PW_RE = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;

export default function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!newPassword || !confirmPassword) {
      setError("Both fields are required to continue.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    if (!STRONG_PW_RE.test(newPassword)) {
      setError(
        "Password must be at least 8 characters and contain an uppercase letter, a lowercase letter, a number, and a special character (!@#$%^&*).",
      );
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword, confirmPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.message ?? "This reset link is invalid or has expired.");
        setIsLoading(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => router.push("/login"), 2500);
    } catch {
      setError("A network error occurred. Please try again.");
      setIsLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="w-full max-w-[340px]">
        <h1 className="text-[2rem] font-black text-slate-800 tracking-tight leading-[1.05] mb-3">
          Invalid Link.
        </h1>
        <p className="text-[13px] text-slate-400 leading-relaxed max-w-[280px] mb-8">
          This password reset link is missing or malformed. Please request a new one.
        </p>
        <Link
          href="/forgot-password"
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#f97316] hover:text-[#ea580c] transition-colors duration-150"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2.5} />
          Request a new link
        </Link>
      </div>
    );
  }

  if (success) {
    return (
      <div className="w-full max-w-[340px]">
        <div className="mb-5 flex items-center justify-center w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200">
          <CheckCircle2 className="w-6 h-6 text-emerald-500" strokeWidth={2} />
        </div>
        <h1 className="text-[2rem] font-black text-slate-800 tracking-tight leading-[1.05] mb-3">
          Password<br />Updated.
        </h1>
        <p className="text-[13px] text-slate-400 leading-relaxed max-w-[280px]">
          Redirecting you to sign in…
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[340px]">
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-[#f97316] transition-colors duration-150 mb-8"
      >
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2.5} />
        Back to Sign In
      </Link>

      <div className="mb-10">
        <span className="inline-block text-[9px] font-bold tracking-[0.28em] uppercase text-[#f97316] mb-4">
          Management Portal
        </span>
        <h1 className="text-[2.6rem] font-black text-slate-800 tracking-tight leading-[1.05] mb-3">
          New<br />Password.
        </h1>
        <p className="text-[13px] text-slate-400 leading-relaxed max-w-[280px]">
          Choose a strong password you haven&apos;t used before.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 bg-red-50 border border-red-100 text-red-600 text-[13px] px-4 py-3 rounded-xl mb-6">
          <svg className="shrink-0 mt-0.5 w-4 h-4" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 5v3.5M8 11h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="newPassword" className="text-[9px] font-bold tracking-[0.2em] uppercase text-slate-400">
            New Password
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center">
              <Lock className="w-[14px] h-[14px] text-slate-300" strokeWidth={2} />
            </span>
            <input
              id="newPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="••••••••••••"
              value={newPassword}
              onChange={(e) => { setNewPassword(e.target.value); setError(""); }}
              className="w-full pl-10 pr-11 py-[11px] text-[13px] text-slate-700 bg-slate-50 border border-slate-200 rounded-xl outline-none transition-all duration-200 placeholder:text-slate-300 focus:bg-white focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10"
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-3.5 flex items-center text-slate-300 hover:text-slate-500 transition-colors duration-150"
            >
              {showPassword ? <EyeOff className="w-[14px] h-[14px]" strokeWidth={2} /> : <Eye className="w-[14px] h-[14px]" strokeWidth={2} />}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="confirmPassword" className="text-[9px] font-bold tracking-[0.2em] uppercase text-slate-400">
            Confirm Password
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center">
              <Lock className="w-[14px] h-[14px] text-slate-300" strokeWidth={2} />
            </span>
            <input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="••••••••••••"
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); setError(""); }}
              className="w-full pl-10 pr-4 py-[11px] text-[13px] text-slate-700 bg-slate-50 border border-slate-200 rounded-xl outline-none transition-all duration-200 placeholder:text-slate-300 focus:bg-white focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10"
            />
          </div>
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed -mt-1">
          At least 8 characters, with an uppercase letter, a lowercase letter, a number, and a symbol (!@#$%^&*).
        </p>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-1 w-full flex items-center justify-center gap-2 bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-60 disabled:cursor-not-allowed text-white text-[13px] font-bold tracking-[0.06em] py-[13px] rounded-xl shadow-[0_4px_20px_rgba(249,115,22,0.32)] hover:shadow-[0_6px_26px_rgba(249,115,22,0.44)] transition-all duration-200"
        >
          {isLoading ? "Updating…" : "→ Reset Password"}
        </button>
      </form>
    </div>
  );
}
