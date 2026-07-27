"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setIsLoading(true);

    try {
      await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      // Always show the generic confirmation — the API never reveals
      // whether the email exists, so the UI shouldn't either.
      setSubmitted(true);
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-8">
      <div className="w-full max-w-[340px]">

        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-[#f97316] transition-colors duration-150 mb-8"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2.5} />
          Back to Sign In
        </Link>

        {submitted ? (
          <div>
            <div className="mb-5 flex items-center justify-center w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200">
              <CheckCircle2 className="w-6 h-6 text-emerald-500" strokeWidth={2} />
            </div>
            <h1 className="text-[2rem] font-black text-slate-800 tracking-tight leading-[1.05] mb-3">
              Check Your<br />Inbox.
            </h1>
            <p className="text-[13px] text-slate-400 leading-relaxed max-w-[280px]">
              If an account exists for <span className="font-semibold text-slate-500">{email}</span>,
              a password reset link has been sent. The link expires in 30 minutes.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-10">
              <span className="inline-block text-[9px] font-bold tracking-[0.28em] uppercase text-[#f97316] mb-4">
                Management Portal
              </span>
              <h1 className="text-[2.6rem] font-black text-slate-800 tracking-tight leading-[1.05] mb-3">
                Reset<br />Password.
              </h1>
              <p className="text-[13px] text-slate-400 leading-relaxed max-w-[280px]">
                Enter the email tied to your account and we&apos;ll send you a link to reset your password.
              </p>
            </div>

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

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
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
                    onChange={(e) => { setEmail(e.target.value); setError(""); }}
                    className="w-full pl-10 pr-4 py-[11px] text-[13px] text-slate-700 bg-slate-50 border border-slate-200 rounded-xl outline-none transition-all duration-200 placeholder:text-slate-300 focus:bg-white focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="mt-1 w-full flex items-center justify-center gap-2 bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-60 disabled:cursor-not-allowed text-white text-[13px] font-bold tracking-[0.06em] py-[13px] rounded-xl shadow-[0_4px_20px_rgba(249,115,22,0.32)] hover:shadow-[0_6px_26px_rgba(249,115,22,0.44)] transition-all duration-200"
              >
                {isLoading ? "Sending…" : "→ Send Reset Link"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
