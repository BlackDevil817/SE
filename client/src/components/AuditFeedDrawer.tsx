import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { History, X } from 'lucide-react';
import type { AuditLog } from '../types';
import { prefersReducedMotion } from '../motion/gsapPrimitives';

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
  const drawerRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);

    if (!prefersReducedMotion() && drawerRef.current && backdropRef.current) {
      const rows = drawerRef.current.querySelectorAll('[data-audit-row]');
      const tl = gsap.timeline();
      tl.fromTo(
        backdropRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.24, ease: 'power2.out' }
      ).fromTo(
        drawerRef.current,
        { xPercent: 100 },
        {
          xPercent: 0,
          duration: 0.36,
          ease: 'power3.out',
          clearProps: 'transform',
        },
        0
      );
      if (rows.length) {
        tl.fromTo(
          rows,
          { opacity: 0, x: 18 },
          {
            opacity: 1,
            x: 0,
            duration: 0.32,
            stagger: 0.025,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          0.14
        );
      }
      return () => {
        window.removeEventListener('keydown', handleEsc);
        tl.kill();
      };
    }

    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[3px]"
    >
      <div
        ref={drawerRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-drawer-heading"
        className="flex h-full w-full max-w-md flex-col border-l border-[var(--ng-hairline-strong)] bg-[var(--ng-surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--ng-hairline)] bg-[var(--ng-header)] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <History className="h-4 w-4 text-[#FFD400]" />
            <h2 id="audit-drawer-heading" className="text-sm font-semibold">
              Live Enterprise Audit Log
            </h2>
            <span className="rounded-[3px] bg-white/10 px-1.5 py-0.5 font-mono-tabular text-[10px] text-[#D1D5DB]">
              {logs.length}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close audit log"
            className="rounded-[4px] p-1.5 text-[#8892A4] hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--ng-hairline)] px-5 py-2">
          {logs.map((log) => (
            <div
              key={log.id}
              data-audit-row
              className="py-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[var(--ng-ink)]">
                    {log.actor_name}
                  </span>
                  <span className="rounded-[3px] bg-[#FFD400] px-1.5 py-0.5 font-mono-tabular text-[9px] font-bold text-[#090B10]">
                    {log.actor_role}
                  </span>
                </div>
                <span className="font-mono-tabular text-[10px] text-[var(--ng-ink-subtle)]">
                  {new Date(log.created_at).toLocaleTimeString()}
                </span>
              </div>
              <div className="text-xs leading-relaxed text-[var(--ng-ink-muted)]">
                {log.summary}
              </div>
              <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ng-ink-subtle)]">
                {log.action} · {log.entity_type}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
