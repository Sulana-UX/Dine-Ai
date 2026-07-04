"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import { ShieldOff } from "lucide-react";

function getToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function decodeUserId(token: string): number | null {
  try {
    const b64 = token.split(".")[1];
    const json = atob(b64.replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(json) as { sub?: number };
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

export default function SuspensionGuard() {
  const router = useRouter();
  const [suspended, setSuspended] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    const userId = decodeUserId(token);
    if (!userId) return;

    // Check suspension status immediately on mount (covers page refresh after suspension)
    fetch("/api/v1/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.ok ? res.json() : null)
      .then((data: { isSuspended?: boolean } | null) => {
        if (data?.isSuspended) setSuspended(true);
      })
      .catch(() => {});

    const wsUrl =
      process.env.NEXT_PUBLIC_WS_URL ??
      `http://${window.location.hostname}:3001`;

    const socket = io(`${wsUrl}/staff`, {
      auth: { token },
      transports: ["polling", "websocket"],
    });

    socket.on("account:suspended", (payload: { userId: number }) => {
      if (payload.userId === userId) {
        setSuspended(true);
      }
    });

    return () => { socket.disconnect(); };
  }, []);

  function handleLogout() {
    document.cookie = "dineai_token=; path=/; max-age=0";
    document.cookie = "dineai_role=; path=/; max-age=0";
    router.push("/login");
  }

  if (!suspended) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 text-center">
        <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-5">
          <ShieldOff className="w-7 h-7 text-red-500" strokeWidth={1.75} />
        </div>
        <h2 className="text-[18px] font-black text-slate-800 mb-2 tracking-tight">
          Account Suspended
        </h2>
        <p className="text-[13px] text-slate-500 leading-relaxed mb-6">
          Your account has been suspended by administrator.
        </p>
        <button
          onClick={handleLogout}
          className="w-full py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white text-[13px] font-bold transition-colors"
        >
          Log out
        </button>
      </div>
    </div>
  );
}
