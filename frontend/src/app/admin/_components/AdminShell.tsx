"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSocket } from "@/hooks/useSocket";
import { io, type Socket } from "socket.io-client";
import {
  LayoutDashboard,
  Activity,
  UtensilsCrossed,
  QrCode,
  Users,
  User,
  Bell,
  Search,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Settings,
  WifiOff,
  TrendingUp,
  MessageSquareText,
} from "lucide-react";
import { ThemeToggle } from "@/providers/ThemeProvider";

// ─── Navigation config ────────────────────────────────────────────────────────

type NavItem = { href: string; label: string; icon: React.ElementType; exact?: boolean };

const NAV_MAIN: NavItem[] = [
  { href: "/admin",           label: "Overview",        icon: LayoutDashboard, exact: true },
  { href: "/admin/live-ops",  label: "Live Operations", icon: Activity },
  { href: "/admin/revenue",   label: "Revenue & Bills", icon: TrendingUp },
  { href: "/admin/menu",      label: "Menu",            icon: UtensilsCrossed },
  { href: "/admin/tables",    label: "Table & QR",      icon: QrCode },
  { href: "/admin/staff",     label: "Staff",           icon: Users },
  { href: "/admin/feedback",  label: "Feedback",        icon: MessageSquareText },
];

const NAV_SETTINGS: NavItem[] = [
  { href: "/admin/settings", label: "Store Settings", icon: Settings },
];

const NAV_ACCOUNT: NavItem[] = [
  { href: "/admin/profile", label: "Profile", icon: User },
];

interface AdminNotif {
  id:    number;
  title: string;
  body:  string;
  time:  Date;
  read:  boolean;
  type:  "error" | "warning" | "info";
}

function timeAgoLabel(d: Date): string {
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 10)  return "just now";
  if (s < 60)  return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

function getToken(): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(/(?:^|; )dineai_token=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : null;
}

// ─── Sidebar content ──────────────────────────────────────────────────────────

function SidebarContent({
  pathname,
  onClose,
}: {
  pathname: string;
  onClose?: () => void;
}) {
  const router = useRouter();

  function isActive(href: string, exact?: boolean) {
    return exact ? pathname === href : pathname.startsWith(href);
  }

  function NavLink({ href, label, icon: Icon, exact }: NavItem) {
    const active = isActive(href, exact);
    return (
      <Link
        href={href}
        onClick={onClose}
        className={`group flex items-center gap-3 px-3 py-[9px] rounded-xl text-[13px] font-medium transition-all duration-150 ${
          active
            ? "bg-[#f97316]/10 text-[#f97316]"
            : "text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
        }`}
      >
        <Icon
          className={`w-[15px] h-[15px] flex-shrink-0 transition-colors ${
            active ? "text-[#f97316]" : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
          }`}
          strokeWidth={active ? 2.5 : 2}
        />
        <span className="flex-1">{label}</span>
        {active && <span className="w-1.5 h-1.5 rounded-full bg-[#f97316] flex-shrink-0" />}
      </Link>
    );
  }

  function handleLogout() {
    document.cookie = "dineai_token=; path=/; max-age=0";
    document.cookie = "dineai_role=; path=/; max-age=0";
    router.push("/login");
  }

  return (
    <div className="flex flex-col h-full select-none">
      {/* Logo */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700 flex-shrink-0">
        <Link href="/admin" onClick={onClose} className="flex items-center gap-3">
          <Image
            src="/aura-logo.png"
            alt="Aura"
            width={100}
            height={40}
            className="h-[40px] w-auto object-contain select-none flex-shrink-0"
            priority
          />
          <p
            className="select-none leading-[1.2] text-slate-800 dark:text-slate-100"
            style={{
              fontFamily:    "var(--font-cormorant), 'Cormorant Garamond', Georgia, serif",
              fontSize:      "17px",
              fontWeight:    600,
              fontStyle:     "italic",
              letterSpacing: "0.06em",
            }}
          >
            Aura<br />Luxury Dining
          </p>
        </Link>
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div>
          <p className="text-[9px] font-bold tracking-[0.22em] uppercase text-slate-400 dark:text-slate-500 px-3 mb-1.5">
            Management
          </p>
          <div className="space-y-0.5">
            {NAV_MAIN.map((item) => <NavLink key={item.href} {...item} />)}
          </div>
        </div>
        <div>
          <p className="text-[9px] font-bold tracking-[0.22em] uppercase text-slate-400 dark:text-slate-500 px-3 mb-1.5">
            Configuration
          </p>
          <div className="space-y-0.5">
            {NAV_SETTINGS.map((item) => <NavLink key={item.href} {...item} />)}
          </div>
        </div>
        <div>
          <p className="text-[9px] font-bold tracking-[0.22em] uppercase text-slate-400 dark:text-slate-500 px-3 mb-1.5">
            Account
          </p>
          <div className="space-y-0.5">
            {NAV_ACCOUNT.map((item) => <NavLink key={item.href} {...item} />)}
          </div>
        </div>
      </nav>

      {/* User footer */}
      <div className="px-3 pb-4 flex-shrink-0 border-t border-slate-100 dark:border-slate-700 pt-3">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/50 mb-1.5">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#f97316] to-[#ea580c] flex items-center justify-center flex-shrink-0">
            <span className="text-white text-[11px] font-bold">M</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-semibold text-slate-800 dark:text-slate-100 truncate leading-tight">Manager</p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate leading-tight">Aura Luxury Dining</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium text-slate-500 dark:text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 dark:hover:text-red-400 transition-all duration-150"
        >
          <LogOut className="w-[15px] h-[15px]" strokeWidth={2} />
          Sign Out
        </button>
      </div>
    </div>
  );
}

// ─── Main shell ───────────────────────────────────────────────────────────────

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen,   setNotifOpen]   = useState(false);
  const [notifs,      setNotifs]      = useState<AdminNotif[]>([]);
  const notifRef                      = useRef<HTMLDivElement>(null);
  const notifIdRef                    = useRef(0);

  const noop = useCallback(() => {}, []);
  useSocket(noop);

  // Listen for manager alerts on the /staff socket
  useEffect(() => {
    const token = getToken();
    if (!token) return;
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL ?? `http://${window.location.hostname}:3001`;
    const socket: Socket = io(`${wsUrl}/staff`, {
      auth: { token },
      transports: ["polling", "websocket"],
    });
    socket.on("manager:all_waiters_offline", () => {
      const audio = new Audio("/notification.mp3");
      void audio.play().catch(() => {});
      setNotifs((prev) => [
        {
          id:    ++notifIdRef.current,
          title: "All Waiters Offline",
          body:  "No waiter could be assigned to a new table. Ensure at least one waiter is online.",
          time:  new Date(),
          read:  false,
          type:  "error" as const,
        },
        ...prev,
      ]);
    });
    return () => { socket.disconnect(); };
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    function onDown(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [notifOpen]);

  const allNav     = [...NAV_MAIN, ...NAV_SETTINGS, ...NAV_ACCOUNT];
  const currentNav = allNav.find(({ href, exact }) =>
    exact ? pathname === href : pathname.startsWith(href)
  );
  const pageTitle = currentNav?.label ?? "Dashboard";

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 overflow-hidden">

      {/* ── Desktop sidebar ───────────────────────────────────────────── */}
      <aside className="hidden lg:flex lg:flex-col w-56 flex-shrink-0 bg-white dark:bg-slate-800 border-r border-slate-100 dark:border-slate-700">
        <SidebarContent pathname={pathname} />
      </aside>

      {/* ── Mobile backdrop ───────────────────────────────────────────── */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Mobile drawer ─────────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-800 border-r border-slate-100 dark:border-slate-700 shadow-2xl dark:shadow-slate-950 flex flex-col transition-transform duration-300 ease-in-out lg:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Sidebar"
      >
        <SidebarContent pathname={pathname} onClose={() => setSidebarOpen(false)} />
      </aside>

      {/* ── Right panel ───────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Header */}
        <header className="flex items-center gap-3 px-4 sm:px-6 h-16 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 shadow-[0_1px_0_rgba(0,0,0,0.04)] flex-shrink-0">

          {/* Hamburger */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 -ml-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" strokeWidth={2} />
          </button>

          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-slate-400 dark:text-slate-500 hidden sm:block">
              Admin
            </span>
            <ChevronRight className="w-3 h-3 text-slate-300 dark:text-slate-600 hidden sm:block" strokeWidth={2.5} />
            <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 truncate">{pageTitle}</span>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-1 sm:gap-2">

            {/* Search */}
            <div className="relative hidden md:block">
              <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" strokeWidth={2} />
              </span>
              <input
                type="search"
                placeholder="Search…"
                className="w-40 xl:w-52 pl-9 pr-4 py-[7px] text-[12px] text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-600 focus:border-orange-300 focus:ring-2 focus:ring-orange-400/10 transition-all duration-200"
              />
            </div>

            {/* Theme toggle */}
            <ThemeToggle />

            {/* Notification bell */}
            {(() => {
              const unread = notifs.filter((n) => !n.read).length;
              return (
                <div ref={notifRef} className="relative">
                  <button
                    onClick={() => setNotifOpen((v) => !v)}
                    className="relative p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                    aria-label="Notifications"
                  >
                    <Bell className="w-[18px] h-[18px]" strokeWidth={2} />
                    {unread > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-[3px] rounded-full bg-red-500 ring-[2px] ring-white dark:ring-slate-800 flex items-center justify-center">
                        <span className="text-white text-[9px] font-bold leading-none">{unread > 9 ? "9+" : unread}</span>
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 top-full mt-2 w-[320px] bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xl dark:shadow-slate-950 z-30 overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-slate-500 dark:text-slate-400">
                            Notifications
                          </span>
                          {unread > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[9px] font-bold">
                              {unread}
                            </span>
                          )}
                        </div>
                        {notifs.length > 0 && (
                          <button
                            onClick={() => setNotifs((prev) => prev.map((n) => ({ ...n, read: true })))}
                            className="text-[10px] font-semibold text-[#f97316] hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>

                      <div className="divide-y divide-slate-50 dark:divide-slate-700 max-h-72 overflow-y-auto">
                        {notifs.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-8 gap-2 text-slate-400 dark:text-slate-500">
                            <Bell className="w-6 h-6 opacity-40" strokeWidth={1.5} />
                            <p className="text-[12px]">No notifications</p>
                          </div>
                        ) : (
                          notifs.map((n) => {
                            const iconClass = n.type === "error"   ? "text-red-500"    :
                                              n.type === "warning" ? "text-amber-500"  : "text-blue-500";
                            const bgClass   = n.type === "error"   ? "bg-red-50 dark:bg-red-950/40"    :
                                              n.type === "warning" ? "bg-amber-50 dark:bg-amber-950/40" : "bg-blue-50 dark:bg-blue-950/40";
                            const dotClass  = n.type === "error"   ? "bg-red-500"    :
                                              n.type === "warning" ? "bg-amber-500"  : "bg-blue-500";
                            return (
                              <div
                                key={n.id}
                                onClick={() => setNotifs((prev) => prev.map((x) => x.id === n.id ? { ...x, read: true } : x))}
                                className={`flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50 ${!n.read ? "bg-red-50/30 dark:bg-red-950/10" : ""}`}
                              >
                                {!n.read && <span className={`mt-[6px] w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotClass}`} />}
                                {n.read  && <span className="mt-[6px] w-1.5 h-1.5 flex-shrink-0" />}
                                <div className={`w-7 h-7 rounded-lg ${bgClass} flex items-center justify-center flex-shrink-0`}>
                                  <WifiOff className={`w-3.5 h-3.5 ${iconClass}`} strokeWidth={2} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className={`text-[12px] font-medium leading-snug ${n.read ? "text-slate-500 dark:text-slate-400" : "text-slate-700 dark:text-slate-200"}`}>
                                    {n.title}
                                  </p>
                                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 leading-snug">{n.body}</p>
                                  <p className="text-[10px] text-slate-300 dark:text-slate-600 mt-1">{timeAgoLabel(n.time)}</p>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {notifs.length > 0 && (
                        <div
                          onClick={() => setNotifs([])}
                          className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-700 text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                        >
                          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 hover:text-red-400 transition-colors">
                            Clear all
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* User avatar */}
            <div className="flex items-center gap-2.5 pl-2 sm:pl-3 sm:border-l sm:border-slate-100 dark:sm:border-slate-700 ml-1">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#f97316] to-[#ea580c] flex items-center justify-center shadow-[0_2px_6px_rgba(249,115,22,0.35)] flex-shrink-0">
                <span className="text-white text-[11px] font-bold">M</span>
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-[12px] font-semibold text-slate-800 dark:text-slate-100">Manager</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500">Admin</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
