"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Plus, Loader2, RefreshCw, Users, Wifi, AlertCircle, UtensilsCrossed, CheckCircle, X } from "lucide-react";
import dynamic from "next/dynamic";
import {
  staffService,
  type StaffMember,
  type ChefPerformance,
  type ActivityLog,
  type Role,
  type KitchenSection,
} from "../_services/staff.service";
import { useSocket } from "@/hooks/useSocket";
import StaffTable from "./StaffTable";
import StaffForm, { type FormPayload } from "./StaffForm";
import ActivityLogs from "./ActivityLogs";

// Lazy-load Recharts components to avoid SSR issues
const PerformanceChart   = dynamic(() => import("./PerformanceChart"),    { ssr: false });
const ChefOrdersPieChart = dynamic(() => import("./ChefOrdersPieChart"),  { ssr: false });

type ToastKind = 'success' | 'error';
interface Toast { id: number; message: string; kind: ToastKind }

const TOAST_STYLES: Record<ToastKind, { bg: string; icon: React.ReactNode }> = {
  success: {
    bg: 'bg-emerald-500',
    icon: <CheckCircle className="w-4 h-4 text-white flex-shrink-0" strokeWidth={2} />,
  },
  error: {
    bg: 'bg-red-500',
    icon: <AlertCircle className="w-4 h-4 text-white flex-shrink-0" strokeWidth={2} />,
  },
};

let toastSeq = 0;

export default function StaffDashboard() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [performance, setPerformance] = useState<ChefPerformance[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<StaffMember | null>(null);

  const [busyId, setBusyId] = useState<number | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const deleteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [toasts, setToasts] = useState<Toast[]>([]);

  function showToast(message: string, kind: ToastKind = 'success') {
    const id = ++toastSeq;
    setToasts(prev => [...prev, { id, message, kind }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }

  function dismissToast(id: number) {
    setToasts(prev => prev.filter(t => t.id !== id));
  }

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [staffData, perfData, logData] = await Promise.all([
        staffService.getAll(),
        staffService.getPerformance(),
        staffService.getLogs(30),
      ]);
      setStaff(staffData);
      setPerformance(perfData);
      setLogs(logData);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load staff data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    return () => { if (deleteTimer.current) clearTimeout(deleteTimer.current); };
  }, []);

  // Real-time online status â€" updates the row in-place, no page refresh needed
  useSocket(({ userId, isOnline }) => {
    setStaff(prev => prev.map(s => s.id === userId ? { ...s, isOnline } : s));
  });

  function refreshLogs() {
    staffService.getLogs(30).then(setLogs).catch(() => {});
  }

  // â"€â"€ Actions â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

  function handleDeleteClick(id: number) {
    if (deleteConfirm === id) {
      execDelete(id);
      return;
    }
    if (deleteTimer.current) clearTimeout(deleteTimer.current);
    setDeleteConfirm(id);
    deleteTimer.current = setTimeout(() => setDeleteConfirm(null), 3000);
  }

  async function execDelete(id: number) {
    if (deleteTimer.current) clearTimeout(deleteTimer.current);
    setDeleteConfirm(null);
    const name = staff.find(s => s.id === id)?.name ?? 'Staff member';
    setBusyId(id);
    setBusyAction('delete');
    try {
      await staffService.remove(id);
      setStaff(prev => prev.filter(s => s.id !== id));
      refreshLogs();
      showToast(`${name} has been removed`, 'success');
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Failed to remove staff.', 'error');
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  }

  async function handleSuspend(id: number) {
    const name = staff.find(s => s.id === id)?.name ?? 'Staff member';
    setBusyId(id);
    setBusyAction('suspend');
    try {
      const updated = await staffService.suspend(id);
      setStaff(prev => prev.map(s => s.id === id ? { ...s, ...updated } : s));
      refreshLogs();
      showToast(`${name}'s account has been suspended`, 'success');
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Failed to suspend staff.', 'error');
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  }

  async function handleRestore(id: number) {
    const name = staff.find(s => s.id === id)?.name ?? 'Staff member';
    setBusyId(id);
    setBusyAction('restore');
    try {
      const updated = await staffService.restore(id);
      setStaff(prev => prev.map(s => s.id === id ? { ...s, ...updated } : s));
      refreshLogs();
      showToast(`${name}'s account has been restored`, 'success');
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Failed to restore staff.', 'error');
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  }

  function openAdd() {
    setEditTarget(null);
    setFormOpen(true);
  }

  function openEdit(member: StaffMember) {
    setEditTarget(member);
    setFormOpen(true);
  }

  async function handleFormSubmit(data: FormPayload) {
    if (editTarget) {
      const updated = await staffService.update(editTarget.id, {
        name: data.name,
        role: data.role as Role,
        phone: data.phone,
        kitchenSection: data.kitchenSection as KitchenSection | undefined ?? null,
      });
      setStaff(prev => prev.map(s => s.id === editTarget.id ? { ...s, ...updated } : s));
      showToast(`${updated.name}'s profile has been updated`, 'success');
    } else {
      const created = await staffService.create({
        name: data.name,
        email: data.email!,
        role: data.role as Role,
        phone: data.phone,
        kitchenSection: data.kitchenSection as KitchenSection | undefined,
      });
      setStaff(prev => [created, ...prev]);
      showToast(`Account created — welcome email sent to ${created.email}`, 'success');
    }
    setFormOpen(false);
    refreshLogs();
  }

  // â"€â"€ Derived stats â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

  const totalStaff      = staff.length;
  const onlineCount     = staff.filter(s => s.isOnline).length;
  const suspendedCount  = staff.filter(s => s.isSuspended).length;
  const chefCount       = staff.filter(s => s.role === 'CHEF').length;

  const stats = [
    {
      label: 'Total Staff', value: totalStaff,
      icon: Users,
      bg: 'bg-slate-50 dark:bg-slate-800', border: 'border-slate-200 dark:border-slate-700',
      valueCls: 'text-slate-800 dark:text-slate-100', labelCls: 'text-slate-500 dark:text-slate-400',
      iconBg: 'bg-slate-100 dark:bg-slate-700', iconCls: 'text-slate-500 dark:text-slate-400',
    },
    {
      label: 'Online Now', value: onlineCount,
      icon: Wifi,
      bg: 'bg-emerald-50', border: 'border-emerald-200',
      valueCls: 'text-emerald-700', labelCls: 'text-emerald-600',
      iconBg: 'bg-emerald-100', iconCls: 'text-emerald-600',
    },
    {
      label: 'Suspended', value: suspendedCount,
      icon: AlertCircle,
      bg: suspendedCount > 0 ? 'bg-red-50' : 'bg-slate-50',
      border: suspendedCount > 0 ? 'border-red-200' : 'border-slate-200',
      valueCls: suspendedCount > 0 ? 'text-red-600' : 'text-slate-500',
      labelCls: suspendedCount > 0 ? 'text-red-500' : 'text-slate-400',
      iconBg: suspendedCount > 0 ? 'bg-red-100' : 'bg-slate-100',
      iconCls: suspendedCount > 0 ? 'text-red-500' : 'text-slate-400',
    },
    {
      label: 'Chefs', value: chefCount,
      icon: UtensilsCrossed,
      bg: 'bg-orange-50', border: 'border-orange-200',
      valueCls: 'text-orange-700', labelCls: 'text-orange-600',
      iconBg: 'bg-orange-100', iconCls: 'text-orange-500',
    },
  ];

  // â"€â"€ Render â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€

  return (
    <div className="p-6 lg:p-8 space-y-7 max-w-[1400px] mx-auto font-poppins">

      {/* Page heading */}
      <div className="flex items-start sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-slate-400 dark:text-slate-500 mb-1">
            People &amp; Access
          </p>
          <h1 className="text-[1.75rem] font-black text-slate-800 dark:text-slate-100 tracking-tight leading-tight">
            Staff Management
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5">
            {totalStaff} member{totalStaff !== 1 ? 's' : ''} Â· manage roles, access &amp; performance
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={load}
            disabled={isLoading}
            title="Refresh"
            className="p-2.5 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} strokeWidth={2} />
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold text-white bg-[#f97316] hover:bg-[#ea580c] shadow-[0_4px_20px_rgba(249,115,22,0.32)] hover:shadow-[0_6px_26px_rgba(249,115,22,0.42)] transition-all duration-200"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            Add Staff
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map(({ label, value, icon: Icon, bg, border, valueCls, labelCls, iconBg, iconCls }) => (
          <div key={label} className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl border ${bg} ${border}`}>
            <div className={`w-9 h-9 rounded-xl ${iconBg} flex items-center justify-center flex-shrink-0`}>
              <Icon className={`w-4 h-4 ${iconCls}`} strokeWidth={2} />
            </div>
            <div>
              <p className={`text-[22px] font-black leading-none ${valueCls}`}>{value}</p>
              <p className={`text-[10px] font-semibold mt-0.5 ${labelCls}`}>{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Staff table */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin" strokeWidth={1.5} />
          <p className="text-[13px] font-medium">Loading staffâ€¦</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <div className="px-4 py-3 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/40 rounded-2xl">
            <p className="text-[13px] text-red-500 dark:text-red-400 font-medium">{error}</p>
          </div>
          <button
            onClick={load}
            className="text-[12px] text-[#f97316] font-semibold hover:underline"
          >
            Retry
          </button>
        </div>
      ) : (
        <StaffTable
          staff={staff}
          busyId={busyId}
          busyAction={busyAction}
          deleteConfirm={deleteConfirm}
          onEdit={openEdit}
          onSuspend={handleSuspend}
          onRestore={handleRestore}
          onDeleteClick={handleDeleteClick}
        />
      )}

      {/* Bottom row: performance + activity logs - always visible, skeleton while loading */}
      {!error && (
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">

          {/* Performance card - wider column */}
          <div className="xl:col-span-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 mb-1">
                  Performance
                </p>
                <h3 className="text-[16px] font-black text-slate-800 dark:text-slate-100 tracking-tight">
                  Kitchen Performance
                </h3>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                  Chef activity and throughput today
                </p>
              </div>
              <div className="px-3 py-1.5 bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-800/30 rounded-xl flex-shrink-0">
                <span className="text-[9px] font-black text-orange-600 dark:text-orange-400 tracking-[0.15em] uppercase">Today</span>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:divide-x md:divide-slate-100 dark:md:divide-slate-700">

              {/* Left: avg prep time bar chart */}
              <div>
                <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 dark:text-slate-500 mb-3">
                  Avg Prep Time · Min
                </p>
                <PerformanceChart data={performance} />
              </div>

              {/* Right: orders completed donut */}
              <div className="md:pl-6">
                <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 dark:text-slate-500 mb-3">
                  Orders Completed
                </p>
                <ChefOrdersPieChart data={performance} isLoading={isLoading} />
              </div>
            </div>
          </div>

          {/* Activity logs - narrower column */}
          <div className="xl:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 mb-1">
                  Audit Trail
                </p>
                <h3 className="text-[16px] font-black text-slate-800 dark:text-slate-100 tracking-tight">Recent Activity</h3>
              </div>
              {logs.length > 0 && (
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-2.5 py-1 rounded-lg flex-shrink-0">
                  {logs.length} events
                </span>
              )}
            </div>
            <ActivityLogs logs={logs} />
          </div>
        </div>
      )}

      {/* Modal */}
      {formOpen && (
        <StaffForm
          editTarget={editTarget}
          onClose={() => setFormOpen(false)}
          onSubmit={handleFormSubmit}
        />
      )}

      {/* Toast stack */}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-2.5 pointer-events-none">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 ${TOAST_STYLES[t.kind].bg} rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.18)] min-w-[260px] max-w-[340px]`}
          >
            {TOAST_STYLES[t.kind].icon}
            <p className="text-[13px] font-semibold text-white flex-1 leading-snug">{t.message}</p>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-white/60 hover:text-white transition-colors flex-shrink-0"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
