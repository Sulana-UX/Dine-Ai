"use client";

import type { ActivityLog } from "../_services/staff.service";

interface ActivityLogsProps {
  logs: ActivityLog[];
}

const ACTION_MAP: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  STAFF_CREATED:   { bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-700 dark:text-emerald-400', dot: 'bg-emerald-400', label: 'Created'   },
  STAFF_UPDATED:   { bg: 'bg-blue-100 dark:bg-blue-900/30',       text: 'text-blue-700 dark:text-blue-400',       dot: 'bg-blue-400',    label: 'Updated'   },
  STAFF_SUSPENDED: { bg: 'bg-amber-100 dark:bg-amber-900/30',     text: 'text-amber-700 dark:text-amber-400',     dot: 'bg-amber-400',   label: 'Suspended' },
  STAFF_RESTORED:  { bg: 'bg-teal-100 dark:bg-teal-900/30',       text: 'text-teal-700 dark:text-teal-400',       dot: 'bg-teal-400',    label: 'Restored'  },
  STAFF_DELETED:   { bg: 'bg-red-100 dark:bg-red-900/30',         text: 'text-red-600 dark:text-red-400',         dot: 'bg-red-400',     label: 'Deleted'   },
  USER_LOGIN:      { bg: 'bg-slate-100 dark:bg-slate-700',        text: 'text-slate-600 dark:text-slate-300',     dot: 'bg-slate-400',   label: 'Login'     },
  ORDER_CANCELLED: { bg: 'bg-red-100 dark:bg-red-900/30',         text: 'text-red-600 dark:text-red-400',         dot: 'bg-red-400',     label: 'Cancelled' },
};

const DEFAULT = { bg: 'bg-slate-100 dark:bg-slate-700', text: 'text-slate-500 dark:text-slate-400', dot: 'bg-slate-300 dark:bg-slate-500', label: 'Event' };

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1)  return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs  < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function ActivityLogs({ logs }: ActivityLogsProps) {
  if (!logs.length) {
    return (
      <div className="flex flex-col items-center justify-center h-44 text-slate-400 dark:text-slate-500 gap-2">
        <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
          <div className="w-3 h-3 rounded-full bg-slate-300 dark:bg-slate-500" />
        </div>
        <p className="text-[12px] font-medium">No activity recorded yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-0.5 overflow-y-auto max-h-[280px] -mx-1 px-1">
      {logs.map(log => {
        const style = ACTION_MAP[log.action] ?? DEFAULT;
        return (
          <div
            key={log.id}
            className="flex items-start gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors group"
          >
            <div className="flex flex-col items-center gap-1 pt-[5px] flex-shrink-0">
              <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`inline-block text-[9px] font-bold tracking-[0.1em] uppercase px-1.5 py-0.5 rounded-md ${style.bg} ${style.text}`}>
                  {style.label}
                </span>
                {log.User && (
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {log.User.name}
                  </span>
                )}
              </div>
              {log.details && (
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate leading-snug">{log.details}</p>
              )}
            </div>

            <span className="text-[10px] text-slate-400 dark:text-slate-500 flex-shrink-0 mt-[3px] tabular-nums">
              {timeAgo(log.createdAt)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
