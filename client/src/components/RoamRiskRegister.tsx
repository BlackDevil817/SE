import React, { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { Plus, ShieldAlert, Trash2, X } from 'lucide-react';
import type { Risk, RoamCategory, Team, WorkItem } from '../types';
import {
  MagneticButton,
  SplitHeading,
  SpotlightPanel,
} from './KineticPrimitives';
import {
  captureFlipState,
  playFlipState,
  prefersReducedMotion,
} from '../motion/gsapPrimitives';

interface RoamRiskRegisterProps {
  teams: Team[];
  workItems: WorkItem[];
  risks: Risk[];
  onCreateRisk: (
    data: Omit<Risk, 'id' | 'code' | 'created_at' | 'updated_at'>
  ) => Promise<void>;
  onUpdateRisk: (
    id: string,
    patch: Partial<
      Pick<
        Risk,
        'roam_status' | 'probability' | 'impact' | 'mitigation_plan' | 'owner_name'
      >
    >
  ) => Promise<void>;
  onDeleteRisk: (id: string) => Promise<void>;
}

const ROAM_BADGE: Record<RoamCategory, string> = {
  OPEN_ESCALATED:
    'bg-rose-500/15 text-[var(--ng-critical)] border-rose-500/40',
  OWNED:
    'bg-amber-500/15 text-[var(--ng-warning)] border-amber-500/40',
  MITIGATED:
    'bg-sky-500/15 text-[var(--ng-accent)] border-sky-500/40',
  ACCEPTED:
    'bg-indigo-500/15 text-indigo-600 border-indigo-400/40 dark:text-indigo-300',
  RESOLVED:
    'bg-emerald-500/15 text-[var(--ng-healthy)] border-emerald-500/40',
};

export const RoamRiskRegister: React.FC<RoamRiskRegisterProps> = ({
  teams,
  workItems,
  risks,
  onCreateRisk,
  onUpdateRisk,
  onDeleteRisk,
}) => {
  const [selectedCell, setSelectedCell] = useState<{
    p: number;
    i: number;
  } | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{
    p: number;
    i: number;
  } | null>(null);
  const [roamFilter, setRoamFilter] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    roam_status: 'OWNED' as RoamCategory,
    probability: 3,
    impact: 4,
    team_id: teams[0]?.id ?? '',
    work_item_id: '' as string,
    owner_name: '',
    mitigation_plan: '',
    target_date: '2026-11-20',
  });

  const modalPanelRef = useRef<HTMLDivElement>(null);
  const matrixRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const flipTweenRef = useRef<gsap.core.Timeline | null>(null);

  // Fast staggered matrix cell reveal on mount (starts from visible opacity)
  useLayoutEffect(() => {
    if (!matrixRef.current || prefersReducedMotion()) return;
    const cells = matrixRef.current.querySelectorAll('[data-matrix-cell]');
    const tween = gsap.fromTo(
      cells,
      { opacity: 0.75, scale: 0.94 },
      {
        opacity: 1,
        scale: 1,
        duration: 0.25,
        stagger: { amount: 0.14, grid: [5, 5], from: 'start' },
        ease: 'power2.out',
        clearProps: 'opacity,transform',
      }
    );
    return () => {
      tween.kill();
    };
  }, []);

  useLayoutEffect(() => {
    if (!showAddModal) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAddModal(false);
    };
    window.addEventListener('keydown', handleEsc);
    if (modalPanelRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        modalPanelRef.current,
        { opacity: 0, y: 18, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.3,
          ease: 'back.out(1.4)',
          clearProps: 'transform,opacity',
        }
      );
    }
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showAddModal]);

  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const itemMap = new Map(workItems.map((w) => [w.id, w]));

  const filteredRisks = risks.filter((r) => {
    if (roamFilter !== 'ALL' && r.roam_status !== roamFilter) return false;
    if (
      selectedCell &&
      (r.probability !== selectedCell.p || r.impact !== selectedCell.i)
    ) {
      return false;
    }
    return true;
  });

  // Play GSAP Flip after filter or cell selection changes
  useLayoutEffect(() => {
    if (!listRef.current) return;
    const rows = listRef.current.querySelectorAll('[data-risk-row]');
    if (flipStateRef.current) {
      const state = flipStateRef.current;
      flipStateRef.current = null;
      flipTweenRef.current?.kill();
      flipTweenRef.current = playFlipState(state, rows, 0.28);
      return () => {
        flipTweenRef.current?.kill();
      };
    } else if (!prefersReducedMotion() && rows.length) {
      const tween = gsap.fromTo(
        rows,
        { opacity: 0.7, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.22,
          stagger: 0.02,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
      return () => {
        tween.kill();
      };
    }
  }, [roamFilter, selectedCell, risks.length]);

  const captureRiskFlip = () => {
    if (!listRef.current) return;
    flipTweenRef.current?.kill();
    const rows = listRef.current.querySelectorAll('[data-risk-row]');
    gsap.set(rows, { clearProps: 'transform,opacity' });
    flipStateRef.current = captureFlipState(rows);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    captureRiskFlip();
    await onCreateRisk({
      ...form,
      work_item_id: form.work_item_id || null,
    });
    setShowAddModal(false);
    setForm((p) => ({ ...p, title: '', description: '', mitigation_plan: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <SplitHeading className="text-[22px] sm:text-2xl font-semibold tracking-tight text-[var(--ng-ink)]">
            ROAM Risk Register & Matrix
          </SplitHeading>
        </div>
        <MagneticButton
          label="Log Enterprise Risk"
          icon={<Plus className="h-3.5 w-3.5" />}
          onClick={() => {
            setForm((p) => ({ ...p, team_id: p.team_id || teams[0]?.id || '' }));
            setShowAddModal(true);
          }}
          className="inline-flex items-center justify-center rounded-[5px] bg-[#090B10] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1C2230] dark:bg-[#FFD400] dark:text-[#090B10] dark:hover:bg-[#F5C400] transition cursor-pointer"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_1fr] items-start">
        {/* 5x5 Heatmap */}
        <SpotlightPanel
          enableSpotlight
          className="rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)] p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[var(--ng-ink)]">
              Probability × Impact Matrix
            </h2>
            {selectedCell && (
              <button
                onClick={() => {
                  captureRiskFlip();
                  setSelectedCell(null);
                }}
                className="rounded-[3px] bg-[#FFD400] px-2 py-0.5 font-mono-tabular text-[10px] font-bold text-[#090B10] cursor-pointer"
              >
                Clear ({selectedCell.p}×{selectedCell.i})
              </button>
            )}
          </div>

          <div ref={matrixRef} className="space-y-2">
            {[5, 4, 3, 2, 1].map((prob) => {
              const rowHot =
                hoveredCell?.p === prob || selectedCell?.p === prob;
              return (
                <div
                  key={prob}
                  className="grid grid-cols-[26px_repeat(5,1fr)] gap-2 items-center"
                >
                  <span
                    className={`font-mono-tabular text-[11px] font-semibold text-right pr-1 transition-colors ${
                      rowHot
                        ? 'text-[var(--ng-accent)] font-bold'
                        : 'text-[var(--ng-ink-muted)]'
                    }`}
                  >
                    P{prob}
                  </span>
                  {[1, 2, 3, 4, 5].map((imp) => {
                    const score = prob * imp;
                    const cellRisks = risks.filter(
                      (r) =>
                        r.roam_status !== 'RESOLVED' &&
                        r.probability === prob &&
                        r.impact === imp
                    );
                    const isSelected =
                      selectedCell?.p === prob && selectedCell?.i === imp;

                    const bg =
                      score >= 16
                        ? 'bg-rose-500/15 border-rose-500/40 hover:bg-rose-500/25'
                        : score >= 10
                        ? 'bg-amber-500/15 border-amber-500/40 hover:bg-amber-500/25'
                        : score >= 5
                        ? 'bg-yellow-500/10 border-yellow-500/30 hover:bg-yellow-500/20'
                        : 'bg-emerald-500/10 border-emerald-500/30 hover:bg-emerald-500/20';

                    return (
                      <button
                        key={`${prob}-${imp}`}
                        data-matrix-cell
                        onMouseEnter={() => setHoveredCell({ p: prob, i: imp })}
                        onMouseLeave={() => setHoveredCell(null)}
                        onClick={() => {
                          captureRiskFlip();
                          setSelectedCell(
                            isSelected ? null : { p: prob, i: imp }
                          );
                        }}
                        title={`Probability ${prob} × Impact ${imp} = Score ${score}`}
                        className={`h-12 rounded-[4px] border text-xs font-semibold transition-transform duration-150 hover:scale-[1.06] flex flex-col items-center justify-center cursor-pointer ${bg} ${
                          isSelected
                            ? 'ring-2 ring-[#090B10] dark:ring-[#FFD400]'
                            : ''
                        }`}
                      >
                        {cellRisks.length > 0 ? (
                          <span className="rounded-[3px] bg-[#090B10] px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-white dark:bg-[#FFD400] dark:text-[#090B10]">
                            {cellRisks.length}
                          </span>
                        ) : (
                          <span className="font-mono-tabular text-[10px] text-[var(--ng-ink-muted)]">
                            {score}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
            <div className="grid grid-cols-[26px_repeat(5,1fr)] gap-2 pt-1.5 text-center">
              <span />
              {[1, 2, 3, 4, 5].map((imp) => {
                const colHot =
                  hoveredCell?.i === imp || selectedCell?.i === imp;
                return (
                  <span
                    key={imp}
                    className={`font-mono-tabular text-[11px] font-semibold transition-colors ${
                      colHot
                        ? 'text-[var(--ng-accent)] font-bold'
                        : 'text-[var(--ng-ink-muted)]'
                    }`}
                  >
                    I{imp}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t pass-seam grid grid-cols-2 gap-2.5 font-mono-tabular text-[10px] text-[var(--ng-ink-muted)]">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-rose-500" />
              <span>16–25 CRITICAL</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-amber-500" />
              <span>10–15 HIGH</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-yellow-400" />
              <span>5–9 MODERATE</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500" />
              <span>1–4 LOW</span>
            </div>
          </div>
        </SpotlightPanel>

        {/* ROAM Register Table */}
        <SpotlightPanel className="rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[var(--ng-warning)]" />
              <h2 className="text-sm font-semibold text-[var(--ng-ink)]">
                Risk Register ({filteredRisks.length})
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'ALL',
                  'OPEN_ESCALATED',
                  'OWNED',
                  'MITIGATED',
                  'ACCEPTED',
                  'RESOLVED',
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    captureRiskFlip();
                    setRoamFilter(cat);
                  }}
                  className={`rounded-[4px] px-2.5 py-1 font-mono-tabular text-[10px] font-semibold transition cursor-pointer ${
                    roamFilter === cat
                      ? 'bg-[#090B10] text-white dark:bg-[#FFD400] dark:text-[#090B10]'
                      : 'border border-[var(--ng-hairline)] bg-[var(--ng-surface)] text-[var(--ng-ink-muted)] hover:text-[var(--ng-ink)]'
                  }`}
                >
                  {cat.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div ref={listRef} className="divide-y divide-[var(--ng-hairline)]">
            {filteredRisks.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-[var(--ng-ink-muted)]">
                No risks match the active ROAM status or matrix cell filter.
              </div>
            ) : (
              filteredRisks.map((risk) => {
                const score = risk.probability * risk.impact;
                const team = teamMap.get(risk.team_id);
                const linkedItem = risk.work_item_id
                  ? itemMap.get(risk.work_item_id)
                  : null;

                return (
                  <div
                    key={risk.id}
                    data-risk-row
                    data-flip-id={risk.id}
                    className="p-5 hover:bg-[var(--ng-surface-sub)]/60 transition-colors space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tabular text-xs font-bold text-[var(--ng-ink)]">
                            {risk.code}
                          </span>
                          <span
                            className={`rounded-[3px] px-2 py-0.5 font-mono-tabular text-[10px] font-bold ${
                              score >= 16
                                ? 'bg-rose-500/15 text-[var(--ng-critical)]'
                                : score >= 10
                                ? 'bg-[#FFD400] text-[#090B10]'
                                : 'bg-[var(--ng-surface-sub)] text-[var(--ng-ink-muted)] border border-[var(--ng-hairline)]'
                            }`}
                          >
                            SCORE {score} ({risk.probability}×{risk.impact})
                          </span>
                          {team && (
                            <span className="rounded-[3px] border border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)] px-2 py-0.5 font-mono-tabular text-[10px] font-semibold text-[var(--ng-ink)]">
                              {team.code}
                            </span>
                          )}
                          {linkedItem && (
                            <span className="rounded-[3px] bg-sky-500/15 px-2 py-0.5 font-mono-tabular text-[10px] font-semibold text-[var(--ng-accent)]">
                              {linkedItem.key}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-semibold text-[var(--ng-ink)]">
                          {risk.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-3">
                        <select
                          aria-label={`ROAM status for ${risk.code}`}
                          value={risk.roam_status}
                          onChange={(e) =>
                            onUpdateRisk(risk.id, {
                              roam_status: e.target.value as RoamCategory,
                            })
                          }
                          className={`rounded-[4px] border px-2.5 py-1 font-mono-tabular text-[11px] font-semibold outline-none cursor-pointer ${
                            ROAM_BADGE[risk.roam_status]
                          }`}
                        >
                          <option value="OPEN_ESCALATED" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                            OPEN / ESCALATED
                          </option>
                          <option value="OWNED" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                            OWNED
                          </option>
                          <option value="MITIGATED" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                            MITIGATED
                          </option>
                          <option value="ACCEPTED" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                            ACCEPTED
                          </option>
                          <option value="RESOLVED" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                            RESOLVED
                          </option>
                        </select>

                        <button
                          onClick={() => {
                            captureRiskFlip();
                            onDeleteRisk(risk.id);
                          }}
                          aria-label={`Delete risk ${risk.code}`}
                          className="ml-2 rounded-[4px] border border-transparent p-1.5 text-[var(--ng-ink-subtle)] hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-[var(--ng-critical)] transition cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {risk.description && (
                      <p className="text-xs leading-relaxed text-[var(--ng-ink-muted)] max-w-[70ch]">
                        {risk.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-dashed border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3.5 py-2.5 text-[11px]">
                      <div className="text-[var(--ng-ink)]">
                        <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)] mr-2">
                          Mitigation
                        </span>
                        {risk.mitigation_plan || 'Pending plan'}
                      </div>
                      <div className="font-mono-tabular text-[11px] text-[var(--ng-ink-muted)]">
                        Owner:{' '}
                        <span className="font-semibold text-[var(--ng-ink)]">
                          {risk.owner_name}
                        </span>{' '}
                        · Target {risk.target_date}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </SpotlightPanel>
      </div>

      {/* Add Risk Modal */}
      {showAddModal && (
        <div
          onClick={() => setShowAddModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[3px]"
        >
          <div
            ref={modalPanelRef}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="log-risk-heading"
            className="w-full max-w-lg rounded-[6px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface)] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--ng-hairline)] pb-3.5">
              <h2
                id="log-risk-heading"
                className="text-base font-semibold text-[var(--ng-ink)]"
              >
                Log Enterprise ROAM Risk
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="rounded-[4px] p-1.5 text-[var(--ng-ink-muted)] hover:bg-[var(--ng-surface-sub)] hover:text-[var(--ng-ink)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                  Risk Title
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., EU-Central HSM Quota Exhaustion"
                  className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 text-sm text-[var(--ng-ink)] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    Team
                  </label>
                  <select
                    value={form.team_id}
                    onChange={(e) =>
                      setForm({ ...form, team_id: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 text-xs text-[var(--ng-ink)] outline-none"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    Linked Item (Optional)
                  </label>
                  <select
                    value={form.work_item_id}
                    onChange={(e) =>
                      setForm({ ...form, work_item_id: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 text-xs text-[var(--ng-ink)] outline-none"
                  >
                    <option value="">None</option>
                    {workItems.map((wi) => (
                      <option key={wi.id} value={wi.id}>
                        {wi.key} — {wi.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    ROAM Status
                  </label>
                  <select
                    value={form.roam_status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        roam_status: e.target.value as RoamCategory,
                      })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-2.5 py-2 text-xs text-[var(--ng-ink)] outline-none"
                  >
                    <option value="OPEN_ESCALATED">OPEN / ESCALATED</option>
                    <option value="OWNED">OWNED</option>
                    <option value="MITIGATED">MITIGATED</option>
                    <option value="ACCEPTED">ACCEPTED</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    Prob (1-5)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={form.probability}
                    onChange={(e) =>
                      setForm({ ...form, probability: Number(e.target.value) })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 font-mono-tabular text-xs text-[var(--ng-ink)] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    Impact (1-5)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={form.impact}
                    onChange={(e) =>
                      setForm({ ...form, impact: Number(e.target.value) })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 font-mono-tabular text-xs text-[var(--ng-ink)] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    Owner
                  </label>
                  <input
                    required
                    value={form.owner_name}
                    onChange={(e) =>
                      setForm({ ...form, owner_name: e.target.value })
                    }
                    placeholder="e.g., Lukas Weber"
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 text-xs text-[var(--ng-ink)] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={form.target_date}
                    onChange={(e) =>
                      setForm({ ...form, target_date: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 font-mono-tabular text-xs text-[var(--ng-ink)] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                  Mitigation Plan
                </label>
                <textarea
                  rows={2}
                  value={form.mitigation_plan}
                  onChange={(e) =>
                    setForm({ ...form, mitigation_plan: e.target.value })
                  }
                  placeholder="Concrete containment or fallback action..."
                  className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 text-xs text-[var(--ng-ink)] outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[var(--ng-hairline)] pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-[4px] border border-[var(--ng-hairline-strong)] px-4 py-2 text-xs font-medium text-[var(--ng-ink)] hover:bg-[var(--ng-surface-sub)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-[4px] bg-[#090B10] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1C2230] dark:bg-[#FFD400] dark:text-[#090B10] dark:hover:bg-[#F5C400] cursor-pointer"
                >
                  Log Risk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
