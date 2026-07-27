"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";

const SLOGAN = "Where Every Detail Matters.";

const REDIRECT: Record<string, string> = {
  MANAGER: "/admin",
  CHEF:    "/chef",
  WAITER:  "/waiter",
};

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail]               = useState("");
  const [password, setPassword]         = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError]               = useState("");
  const [isSuspended, setIsSuspended]   = useState(false);
  const [isLoading, setIsLoading]       = useState(false);

  const [typedSlogan, setTypedSlogan] = useState("");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (typedSlogan.length < SLOGAN.length) {
      timer = setTimeout(
        () => setTypedSlogan(SLOGAN.slice(0, typedSlogan.length + 1)),
        75,
      );
    } else {
      timer = setTimeout(() => setTypedSlogan(""), 3000);
    }
    return () => clearTimeout(timer);
  }, [typedSlogan]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Both fields are required to continue.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data?.errorCode === 'ACCOUNT_SUSPENDED') {
          setIsSuspended(true);
          setError('');
        } else {
          setIsSuspended(false);
          setError(data?.message ?? "Invalid credentials. Please try again.");
        }
        setIsLoading(false);
        return;
      }

      const { token, role } = data as { token: string; role: string; name: string };

      // Write cookies so Next.js middleware can read them on navigation
      const maxAge = 7 * 24 * 60 * 60; // 7 days in seconds
      document.cookie = `dineai_token=${token}; path=/; max-age=${maxAge}; SameSite=Lax`;
      document.cookie = `dineai_role=${role}; path=/; max-age=${maxAge}; SameSite=Lax`;

      router.push(REDIRECT[role] ?? "/login");
    } catch {
      setError("A network error occurred. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex bg-white">

      {/* Status pill — fixed top-right */}
      <div className="fixed top-4 right-5 z-50 flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-bold tracking-[0.2em] uppercase px-3 py-1.5 rounded-full shadow-sm select-none">
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
        </span>
        System Ready
      </div>

      {/* ── LEFT — food image canvas ── */}
      <div className="hidden lg:block relative overflow-hidden w-[55%]">

        {/* Base image — full bleed, no scale distortion */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=1200')",
          }}
        />

        {/* Right-edge white fade — left 70% stays crisp, far right melts into white panel */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-white [--tw-gradient-to-position:95%]" />

        {/* Brand slogan — bottom left, typing animation, directly on the raw image */}
        <div className="absolute bottom-10 left-9 z-10 select-none">
          <p className="text-[9px] font-bold tracking-[0.35em] uppercase text-white/70 drop-shadow-lg mb-1.5">
            DINE AI
          </p>
          <h2 className="text-[2rem] font-black text-slate-900 leading-[1.1] drop-shadow-[0_2px_8px_rgba(255,255,255,1)] whitespace-pre">
            {typedSlogan}
            <span className="text-[#f97316] animate-pulse font-thin">|</span>
          </h2>
        </div>
      </div>

      {/* ── RIGHT — auth form panel ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-8 sm:px-14 py-16 bg-white">
        <div className="w-full max-w-[340px]">

          {/* Heading block */}
          <div className="mb-10">
            <span className="inline-block text-[9px] font-bold tracking-[0.28em] uppercase text-[#f97316] mb-4">
              Management Portal
            </span>
            <h1 className="text-[2.6rem] font-black text-slate-800 tracking-tight leading-[1.05] mb-3">
              Welcome<br />Back.
            </h1>
            <p className="text-[13px] text-slate-400 leading-relaxed max-w-[280px]">
              Please authenticate your administrative profile to continue.
            </p>
          </div>

          {/* Suspension banner */}
          {isSuspended && (
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-800 text-[13px] px-4 py-3.5 rounded-xl mb-6">
              <svg
                className="shrink-0 mt-0.5 w-4 h-4 text-amber-500"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M8 1.5L1 14h14L8 1.5z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M8 6v3.5M8 11.5h.01"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              <div>
                <p className="font-semibold text-amber-900 leading-snug">Account Suspended</p>
                <p className="text-amber-700 mt-0.5 leading-snug">
                  Your account has been temporarily suspended. Please contact the manager to restore access.
                </p>
              </div>
            </div>
          )}

          {/* Inline error banner */}
          {error && (
            <div className="flex items-start gap-2.5 bg-red-50 border border-red-100 text-red-600 text-[13px] px-4 py-3 rounded-xl mb-6">
              <svg
                className="shrink-0 mt-0.5 w-4 h-4"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="M8 5v3.5M8 11h.01"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              {error}
            </div>
          )}

          {/* Auth form */}
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">

            {/* Email field */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="email"
                className="text-[9px] font-bold tracking-[0.2em] uppercase text-slate-400"
              >
                Email Address
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center">
                  <Mail className="w-[14px] h-[14px] text-slate-300" strokeWidth={2} />
                </span>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  placeholder="admin@dineai.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(""); setIsSuspended(false); }}
                  className="w-full pl-10 pr-4 py-[11px] text-[13px] text-slate-700 bg-slate-50 border border-slate-200 rounded-xl outline-none transition-all duration-200 placeholder:text-slate-300 focus:bg-white focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10"
                />
              </div>
            </div>

            {/* Password field */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-[9px] font-bold tracking-[0.2em] uppercase text-slate-400"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => router.push("/forgot-password")}
                  className="text-[11px] font-medium text-slate-400 hover:text-[#f97316] transition-colors duration-150"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center">
                  <Lock className="w-[14px] h-[14px] text-slate-300" strokeWidth={2} />
                </span>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(""); setIsSuspended(false); }}
                  className="w-full pl-10 pr-11 py-[11px] text-[13px] text-slate-700 bg-slate-50 border border-slate-200 rounded-xl outline-none transition-all duration-200 placeholder:text-slate-300 focus:bg-white focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-3.5 flex items-center text-slate-300 hover:text-slate-500 transition-colors duration-150"
                >
                  {showPassword
                    ? <EyeOff className="w-[14px] h-[14px]" strokeWidth={2} />
                    : <Eye    className="w-[14px] h-[14px]" strokeWidth={2} />
                  }
                </button>
              </div>
            </div>

            {/* Sign-in button */}
            <button
              type="submit"
              disabled={isLoading}
              className="mt-1 w-full flex items-center justify-center gap-2 bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-60 disabled:cursor-not-allowed text-white text-[13px] font-bold tracking-[0.06em] py-[13px] rounded-xl shadow-[0_4px_20px_rgba(249,115,22,0.32)] hover:shadow-[0_6px_26px_rgba(249,115,22,0.44)] transition-all duration-200"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin w-4 h-4 opacity-80"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                  Authenticating…
                </>
              ) : (
                "→ Sign In"
              )}
            </button>

          </form>

          {/* Brand footer — inside card, below button */}
          <p className="mt-6 text-center text-[11px] font-medium text-slate-400 tracking-wide select-none">
            Aura Luxury Dining&nbsp;&nbsp;•&nbsp;&nbsp;Dine AI © 2026
          </p>

        </div>
      </div>
    </div>
  );
}
