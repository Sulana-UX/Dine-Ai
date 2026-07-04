"use client";

import { Pencil, Pause, Play, Trash2, Loader2, Users } from "lucide-react";
import type { StaffMember, Role } from "../_services/staff.service";

interface StaffTableProps {
  staff: StaffMember[];
  busyId: number | null;
  busyAction: string | null;
  deleteConfirm: number | null;
  onEdit: (s: StaffMember) => void;
  onSuspend: (id: number) => void;
  onRestore: (id: number) => void;
  onDeleteClick: (id: number) => void;
}

const ROLE_BADGE: Record<Role, { bg: string; text: string; label: string }> = {
  MANAGER: { bg: 'bg-slate-800 dark:bg-slate-600',          text: 'text-white',                              label: 'Manager' },
  CHEF:    { bg: 'bg-orange-100 dark:bg-orange-900/30',     text: 'text-orange-700 dark:text-orange-400',    label: 'Chef'    },
  WAITER:  { bg: 'bg-emerald-100 dark:bg-emerald-900/30',   text: 'text-emerald-700 dark:text-emerald-400',  label: 'Waiter'  },
};

const AVATAR_COLORS = [
  'bg-orange-500', 'bg-violet-500', 'bg-blue-500',
  'bg-emerald-500', 'bg-pink-500', 'bg-amber-500', 'bg-cyan-500',
];

function avatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
}

function initials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function ActionBtn({
  onClick,
  loading,
  title,
  className,
  children,
}: {
  onClick: () => void;
  loading?: boolean;
  title: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      title={title}
      className={`p-2 rounded-xl transition-all duration-150 disabled:opacity-50 ${className}`}
    >
      {loading
        ? <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2} />
        : children
      }
    </button>
  );
}

export default function StaffTable({
  staff,
  busyId,
  busyAction,
  deleteConfirm,
  onEdit,
  onSuspend,
  onRestore,
  onDeleteClick,
}: StaffTableProps) {
  if (!staff.length) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col items-center justify-center py-24 gap-4 text-slate-400 dark:text-slate-500">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
          <Users className="w-7 h-7 text-slate-300 dark:text-slate-500" strokeWidth={1.5} />
        </div>
        <div className="text-center">
          <p className="text-[14px] font-semibold text-slate-600 dark:text-slate-300">No staff members yet</p>
          <p className="text-[12px] mt-1">Click &ldquo;Add Staff&rdquo; to create the first account.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
      {/* Table header */}
      <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
        <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500">
          Staff Members — {staff.length} total
        </p>
      </div>

      {/* Scrollable table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-700">
              {['Member', 'Email', 'Role', 'Status', 'Actions'].map(col => (
                <th
                  key={col}
                  className="text-left px-5 py-3 text-[10px] font-bold tracking-[0.15em] uppercase text-slate-400 dark:text-slate-500"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
            {staff.map(member => {
              const isBusy = busyId === member.id;
              const badge = ROLE_BADGE[member.role];

              return (
                <tr
                  key={member.id}
                  className={`hover:bg-slate-50/70 dark:hover:bg-slate-700/50 transition-colors ${member.isSuspended ? 'opacity-60' : ''}`}
                >
                  {/* Name + avatar */}
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl ${avatarColor(member.name)} flex items-center justify-center flex-shrink-0 shadow-[0_2px_6px_rgba(0,0,0,0.12)]`}>
                        <span className="text-white text-[12px] font-black">{initials(member.name)}</span>
                      </div>
                      <div>
                        <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-100 leading-tight">{member.name}</p>
                        {member.phone && (
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-tight mt-0.5">{member.phone}</p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Email */}
                  <td className="px-5 py-3.5">
                    <p className="text-[12px] text-slate-500 dark:text-slate-400 font-medium">{member.email}</p>
                  </td>

                  {/* Role badge */}
                  <td className="px-5 py-3.5">
                    <span className={`inline-block text-[10px] font-bold tracking-[0.08em] uppercase px-2.5 py-1 rounded-lg ${badge.bg} ${badge.text}`}>
                      {badge.label}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      {member.isSuspended ? (
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.08em] uppercase px-2.5 py-1 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                          Suspended
                        </span>
                      ) : member.isOnline ? (
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.08em] uppercase px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_4px_rgba(52,211,153,0.7)]" />
                          Online
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.08em] uppercase px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-500" />
                          Offline
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1">
                      <ActionBtn
                        onClick={() => onEdit(member)}
                        loading={false}
                        title="Edit staff"
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        <Pencil className="w-3.5 h-3.5" strokeWidth={2} />
                      </ActionBtn>

                      {member.isSuspended ? (
                        <ActionBtn
                          onClick={() => onRestore(member.id)}
                          loading={isBusy && busyAction === 'restore'}
                          title="Restore access"
                          className="text-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                        >
                          <Play className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </ActionBtn>
                      ) : (
                        <ActionBtn
                          onClick={() => onSuspend(member.id)}
                          loading={isBusy && busyAction === 'suspend'}
                          title="Suspend account"
                          className="text-amber-500 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20"
                        >
                          <Pause className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </ActionBtn>
                      )}

                      {deleteConfirm === member.id ? (
                        <button
                          onClick={() => onDeleteClick(member.id)}
                          disabled={isBusy && busyAction === 'delete'}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-bold text-white bg-red-500 hover:bg-red-600 transition-all duration-150 disabled:opacity-60"
                        >
                          {isBusy && busyAction === 'delete'
                            ? <Loader2 className="w-3 h-3 animate-spin" strokeWidth={2.5} />
                            : <>Sure?</>
                          }
                        </button>
                      ) : (
                        <ActionBtn
                          onClick={() => onDeleteClick(member.id)}
                          loading={isBusy && busyAction === 'delete'}
                          title="Remove staff"
                          className="text-red-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
                        </ActionBtn>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
