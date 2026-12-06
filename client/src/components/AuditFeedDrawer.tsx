import React from 'react';
import { History, X } from 'lucide-react';
import type { AuditLog } from '../types';

interface AuditFeedDrawerProps {
  open: boolean;
  logs: AuditLog[];
  onClose: () => void;
}

export const AuditFeedDrawer: React.FC<AuditFeedDrawerProps> = ({
  open,
  logs,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-zinc-900/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col border-l border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-orange-600 dark:text-orange-400" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              Live Enterprise Audit Log
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 p-4 dark:divide-zinc-800/70">
          {logs.map((log) => (
            <div key={log.id} className="py-3 space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-orange-600 dark:text-orange-400">
                  {log.actor_name}{' '}
                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[9px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    {log.actor_role}
                  </span>
                </span>
                <span className="text-zinc-400 dark:text-zinc-500">
                  {new Date(log.created_at).toLocaleTimeString()}
                </span>
              </div>
              <div className="text-xs text-zinc-800 dark:text-zinc-200">
                {log.summary}
              </div>
              <div className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                {log.action} · {log.entity_type}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
