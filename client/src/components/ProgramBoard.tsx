import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  GitFork,
  Globe2,
  GripVertical,
  Plus,
  X,
} from 'lucide-react';
import type {
  Dependency,
  ExecutiveTelemetry,
  GraphAnalysis,
  Priority,
  Sprint,
  Team,
  WorkItem,
  WorkItemStatus,
  WorkItemType,
} from '../types';
import { CountUpNumber } from './CountUpNumber';
import {
  MagneticButton,
  SplitHeading,
  SpotlightPanel,
} from './KineticPrimitives';
import {
  captureFlipState,
  flashGateAlert,
  playFlipState,
  prefersReducedMotion,
} from '../motion/gsapPrimitives';

interface ProgramBoardProps {
  teams: Team[];
  sprints: Sprint[];
  workItems: WorkItem[];
  dependencies: Dependency[];
  graphAnalysis: GraphAnalysis;
  telemetry: ExecutiveTelemetry;
  selectedTeamFilter: string;
  headingAs?: 'h1' | 'h2';
  onUpdateItem: (id: string, patch: Partial<WorkItem>) => Promise<void>;
  onCreateItem: (
    data: Omit<WorkItem, 'id' | 'key' | 'created_at' | 'updated_at'>
  ) => Promise<void>;
  onSelectItemForGraph: (itemId: string) => void;
}

type BoardFilter = 'ALL' | 'BLOCKED' | 'CRITICAL_PATH';

const STATUS_STYLES: Record<WorkItemStatus, string> = {
  BACKLOG:
    'text-[var(--ng-ink-muted)] border-b border-dashed border-[var(--ng-hairline-strong)] bg-transparent',
  IN_PROGRESS:
    'text-[#0284C7] dark:text-[#38BDF8] border-b border-dashed border-[#0284C7]/45 dark:border-[#38BDF8]/45 bg-transparent',
  IN_REVIEW:
    'text-[#0D9488] dark:text-[#2DD4BF] border-b border-dashed border-[#0D9488]/45 dark:border-[#2DD4BF]/45 bg-transparent',
  BLOCKED:
    'bg-[#E11D48] text-white dark:bg-[#FB7185] dark:text-[#07080C] rounded-[3px] px-1.5 py-0.5',
  DONE:
    'text-[#059669] dark:text-[#34D399] border-b border-dashed border-[#059669]/45 dark:border-[#34D399]/45 bg-transparent',
};

const PRIORITY_DOT: Record<Priority, string> = {
  CRITICAL: 'bg-rose-600 dark:bg-rose-400',
  HIGH: 'bg-amber-500 dark:bg-amber-400',
  MEDIUM: 'bg-sky-600 dark:bg-sky-400',
  LOW: 'bg-zinc-400 dark:bg-zinc-500',
};

export const ProgramBoard: React.FC<ProgramBoardProps> = ({
  teams,
  sprints,
  workItems,
  dependencies,
  graphAnalysis,
  telemetry,
  selectedTeamFilter,
  headingAs = 'h1',
  onUpdateItem,
  onCreateItem,
  onSelectItemForGraph,
}) => {
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOverCell, setDragOverCell] = useState<string | null>(null);
  const [recentChangedId, setRecentChangedId] = useState<string | null>(null);
  const [boardFilter, setBoardFilter] = useState<BoardFilter>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'STORY' as WorkItemType,
    status: 'BACKLOG' as WorkItemStatus,
    priority: 'HIGH' as Priority,
    story_points: 5,
    team_id: teams[0]?.id ?? '',
    sprint_id: sprints.find((s) => s.is_active)?.id ?? sprints[0]?.id ?? '',
    owner_name: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const boardMatrixRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const modalPanelRef = useRef<HTMLDivElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const flipTweenRef = useRef<gsap.core.Timeline | null>(null);

  const visibleTeams =
    selectedTeamFilter === 'ALL'
      ? teams
      : teams.filter((t) => t.id === selectedTeamFilter);

  // Fast GPU initial reveal (opacity from 0.85 so everything is immediately legible & snappy)
  useLayoutEffect(() => {
    if (!boardMatrixRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-board-bar]', {
        scaleX: 0,
        transformOrigin: '0% 50%',
        duration: 0.45,
        stagger: 0.03,
        ease: 'power3.out',
        clearProps: 'transform',
      });
    }, boardMatrixRef);
    return () => ctx.revert();
  }, []);

  // Play captured GSAP Flip state ONLY on filter toggles (never on drag-and-drop)
  useLayoutEffect(() => {
    if (!flipStateRef.current || !boardMatrixRef.current) return;
    const state = flipStateRef.current;
    flipStateRef.current = null;
    flipTweenRef.current?.kill();
    const items = boardMatrixRef.current.querySelectorAll('[data-board-item]');
    flipTweenRef.current = playFlipState(state, items, 0.32);
    return () => {
      flipTweenRef.current?.kill();
    };
  }, [boardFilter, selectedTeamFilter]);

  // Flash recently relocated or updated ticket in place
  useEffect(() => {
    if (!recentChangedId) return;
    const el = cardRefs.current[recentChangedId];
    if (el) {
      flashGateAlert(el);
    }
    const timer = setTimeout(() => {
      setRecentChangedId((curr) => (curr === recentChangedId ? null : curr));
    }, 2600);
    return () => clearTimeout(timer);
  }, [recentChangedId, workItems]);

  // Modal entrance animation & Escape support
  useLayoutEffect(() => {
    if (!showCreateModal) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowCreateModal(false);
    };
    window.addEventListener('keydown', handleEsc);
    if (modalPanelRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        modalPanelRef.current,
        { opacity: 0, y: 12, scale: 0.97 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.22,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );
    }
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showCreateModal]);

  const captureBoardFlip = () => {
    if (!boardMatrixRef.current) return;
    flipTweenRef.current?.kill();
    const items = boardMatrixRef.current.querySelectorAll('[data-board-item]');
    gsap.set(items, { clearProps: 'transform,opacity' });
    flipStateRef.current = captureFlipState(items);
  };

  const handleFilterChange = (nextFilter: BoardFilter) => {
    captureBoardFlip();
    setBoardFilter(nextFilter);
  };

  const handleDrop = async (teamId: string, sprintId: string) => {
    setDragOverCell(null);
    if (!draggedItemId) return;
    const item = workItems.find((i) => i.id === draggedItemId);
    setDraggedItemId(null);
    if (!item || (item.sprint_id === sprintId && item.team_id === teamId)) {
      return;
    }
    // Never run Flip during native HTML5 drag-drop (prevents stuck transforms); use instant optimistic move + gate flash
    flipTweenRef.current?.kill();
    flipStateRef.current = null;
    setRecentChangedId(item.id);
    await onUpdateItem(item.id, { sprint_id: sprintId, team_id: teamId });
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.owner_name.trim()) return;
    setSubmitting(true);
    try {
      await onCreateItem(form);
      setShowCreateModal(false);
      setForm((prev) => ({ ...prev, title: '', description: '' }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <SplitHeading
            as={headingAs}
            className="text-[22px] sm:text-2xl font-semibold tracking-tight text-[var(--ng-ink)]"
          >
            PI-2026-Q4 Program Schedule
          </SplitHeading>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quick Triage Filter */}
          <div
            role="group"
            aria-label="Board item filter"
            className="inline-flex items-center rounded-[5px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)] p-0.5"
          >
            {(
              [
                { id: 'ALL', label: 'All Items' },
                { id: 'BLOCKED', label: 'Blocked' },
                { id: 'CRITICAL_PATH', label: 'Critical Path' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleFilterChange(opt.id)}
                className={`rounded-[4px] px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  boardFilter === opt.id
                    ? 'bg-[#090B10] text-white dark:bg-[#FFD400] dark:text-[#090B10]'
                    : 'text-[var(--ng-ink-muted)] hover:text-[var(--ng-ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <MagneticButton
            id="new-work-item-btn"
            label="New Work Item"
            icon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => {
              setForm((prev) => ({
                ...prev,
                team_id: prev.team_id || teams[0]?.id || '',
                sprint_id:
                  prev.sprint_id ||
                  sprints.find((s) => s.is_active)?.id ||
                  sprints[0]?.id ||
                  '',
              }));
              setShowCreateModal(true);
            }}
            className="inline-flex items-center justify-center rounded-[5px] bg-[#090B10] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1C2230] dark:bg-[#FFD400] dark:text-[#090B10] dark:hover:bg-[#F5C400] transition cursor-pointer"
          />
        </div>
      </div>

      {/* Interactive Spotlight Segmented Pass Telemetry Strip */}
      <SpotlightPanel
        enableSpotlight
        aria-label="Program health summary"
        className="grid grid-cols-2 lg:grid-cols-4 rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)] overflow-hidden"
      >
        <div className="px-5 py-4 border-b lg:border-b-0 border-r pass-seam">
          <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-widest text-[var(--ng-ink-muted)]">
            Program Health
          </div>
          <div className="mt-1.5 flex items-baseline gap-1">
            <CountUpNumber
              value={telemetry.healthScore}
              className={`text-3xl font-semibold tracking-tight ${
                telemetry.healthScore >= 75
                  ? 'text-[var(--ng-healthy)]'
                  : telemetry.healthScore >= 50
                  ? 'text-[var(--ng-warning)]'
                  : 'text-[var(--ng-critical)]'
              }`}
            />
            <span className="font-mono-tabular text-xs text-[var(--ng-ink-subtle)]">
              /100
            </span>
          </div>
        </div>

        <div
          className={`px-5 py-4 border-b lg:border-b-0 lg:border-r pass-seam ${
            telemetry.blockedCount > 0
              ? 'bg-rose-50/70 dark:bg-rose-950/20'
              : ''
          }`}
        >
          <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-widest text-[var(--ng-ink-muted)]">
            Blocked Items
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <CountUpNumber
              value={telemetry.blockedCount}
              className="text-3xl font-semibold tracking-tight text-[var(--ng-critical)]"
            />
            <span className="font-mono-tabular text-xs text-[var(--ng-ink-muted)]">
              of {telemetry.activeItemsCount} active
            </span>
          </div>
        </div>

        <div className="px-5 py-4 border-r pass-seam">
          <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-widest text-[var(--ng-ink-muted)]">
            SLA Breaches
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <CountUpNumber
              value={telemetry.breachedSlaCount}
              className="text-3xl font-semibold tracking-tight text-[var(--ng-warning)]"
            />
            <span className="font-mono-tabular text-xs text-[var(--ng-ink-muted)]">
              +{telemetry.atRiskSlaCount} at risk
            </span>
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-widest text-[var(--ng-ink-muted)]">
            Critical Path
          </div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <CountUpNumber
              value={graphAnalysis.totalCriticalDurationHours}
              suffix="h"
              className="text-3xl font-semibold tracking-tight text-[var(--ng-ink)]"
            />
            <span className="font-mono-tabular text-xs text-[var(--ng-ink-muted)] whitespace-nowrap">
              {graphAnalysis.criticalPathIds.length} nodes
            </span>
          </div>
        </div>
      </SpotlightPanel>

      {/* Mobile Stacked Team Gate List (< md) */}
      <div className="md:hidden space-y-4">
        {visibleTeams.map((team) => {
          const metric = telemetry.teamMetrics.find((m) => m.teamId === team.id);
          const loadPct = metric?.loadPct ?? 0;
          const isOverloaded = loadPct > 100;
          const teamItems = workItems.filter((wi) => {
            if (wi.team_id !== team.id) return false;
            if (boardFilter === 'BLOCKED') return wi.status === 'BLOCKED';
            if (boardFilter === 'CRITICAL_PATH') {
              return Boolean(graphAnalysis.nodes[wi.id]?.isCritical);
            }
            return true;
          });

          return (
            <section
              key={team.id}
              className="rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)] overflow-hidden"
            >
              <div className="border-b border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)] px-4 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: team.color }}
                    />
                    <span className="text-sm font-semibold text-[var(--ng-ink)] truncate">
                      {team.name}
                    </span>
                  </div>
                  <span
                    className={`font-mono-tabular text-xs font-semibold shrink-0 ${
                      isOverloaded
                        ? 'text-[var(--ng-critical)]'
                        : 'text-[var(--ng-ink)]'
                    }`}
                  >
                    {metric?.assignedPoints ?? 0}/{team.capacity_points}p ({loadPct}%)
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--ng-ink-muted)]">
                  <span>{team.region}</span>
                  <span className="font-mono-tabular">
                    UTC{team.utc_offset >= 0 ? `+${team.utc_offset}` : team.utc_offset}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ng-hairline)]">
                  <div
                    className={`h-full ${
                      isOverloaded
                        ? 'hatch-overload'
                        : loadPct > 85
                        ? 'bg-amber-500'
                        : 'bg-emerald-600 dark:bg-emerald-400'
                    }`}
                    style={{ width: `${Math.min(100, loadPct)}%` }}
                  />
                </div>
              </div>

              <div className="divide-y divide-[var(--ng-hairline)]">
                {teamItems.length === 0 ? (
                  <div className="px-4 py-4 text-xs text-[var(--ng-ink-muted)]">
                    No matching items in this corridor.
                  </div>
                ) : (
                  teamItems.map((item) => {
                    const sp = sprints.find((s) => s.id === item.sprint_id);
                    const isCritical = graphAnalysis.nodes[item.id]?.isCritical;
                    const isBlocked = item.status === 'BLOCKED';
                    const incoming = dependencies.filter(
                      (d) => d.target_item_id === item.id && d.status !== 'RESOLVED'
                    );
                    const outgoing = dependencies.filter(
                      (d) => d.source_item_id === item.id && d.status !== 'RESOLVED'
                    );

                    return (
                      <div
                        key={item.id}
                        className={`px-4 py-3.5 space-y-2 ${
                          isBlocked
                            ? 'bg-rose-50/75 dark:bg-rose-950/25'
                            : isCritical
                            ? 'bg-[#FFD400]/[0.07]'
                            : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-2 w-2 rounded-full shrink-0 ${
                                PRIORITY_DOT[item.priority]
                              }`}
                            />
                            <span className="font-mono-tabular text-xs font-bold text-[var(--ng-ink)] whitespace-nowrap">
                              {item.key}
                            </span>
                            {isCritical && (
                              <span className="inline-flex items-center gap-0.5 rounded-[3px] bg-[#FFD400] px-1.5 py-0.5 font-mono-tabular text-[9px] font-bold text-[#090B10]">
                                CP
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 font-mono-tabular text-[11px] text-[var(--ng-ink-muted)] whitespace-nowrap">
                            <span>{sp?.name}</span>
                            <span>·</span>
                            <span>{item.story_points}pt</span>
                          </div>
                        </div>
                        <div className="text-[13px] font-medium text-[var(--ng-ink)] leading-snug">
                          {item.title}
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <select
                            aria-label={`Mobile status for ${item.key}`}
                            value={item.status}
                            onChange={async (e) => {
                              setRecentChangedId(item.id);
                              await onUpdateItem(item.id, {
                                status: e.target.value as WorkItemStatus,
                              });
                            }}
                            className={`font-mono-tabular text-[10px] font-bold outline-none cursor-pointer ${
                              STATUS_STYLES[item.status]
                            }`}
                          >
                            <option value="BACKLOG" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">BACKLOG</option>
                            <option value="IN_PROGRESS" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">IN_PROGRESS</option>
                            <option value="IN_REVIEW" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">IN_REVIEW</option>
                            <option value="BLOCKED" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">BLOCKED</option>
                            <option value="DONE" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">DONE</option>
                          </select>
                          <div className="flex items-center gap-3">
                            {(incoming.length > 0 || outgoing.length > 0) && (
                              <button
                                type="button"
                                onClick={() => onSelectItemForGraph(item.id)}
                                className="inline-flex items-center gap-1 font-mono-tabular text-[10px] font-semibold text-[var(--ng-ink)] hover:text-[var(--ng-accent)] cursor-pointer"
                              >
                                <GitFork className="h-3 w-3" />
                                {incoming.length}/{outgoing.length}
                              </button>
                            )}
                            <span className="text-[11px] text-[var(--ng-ink-muted)]">
                              {item.owner_name}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Desktop Gate Board Schedule Matrix (md+) */}
      <SpotlightPanel
        ref={boardMatrixRef}
        className="hidden md:block overflow-x-auto rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)]"
      >
        <div className="min-w-[1140px]">
          {/* Sprint Header Row */}
          <div className="grid grid-cols-[228px_repeat(5,minmax(182px,1fr))] border-b border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)]">
            <div className="px-4 py-3.5 border-r border-[var(--ng-hairline)] font-mono-tabular text-[10px] font-semibold uppercase tracking-widest text-[var(--ng-ink-muted)] flex items-center">
              Team / Corridor
            </div>
            {sprints.map((sp) => (
              <div
                key={sp.id}
                className={`px-4 py-3.5 border-r border-[var(--ng-hairline)] last:border-r-0 ${
                  sp.is_active === 1
                    ? 'border-t-2 border-t-[#FFD400] bg-[#FFD400]/12 dark:bg-[#FFD400]/[0.09]'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--ng-ink)]">
                    {sp.name}
                  </span>
                  {sp.is_active === 1 && (
                    <span className="rounded-[3px] bg-[#FFD400] px-1.5 py-0.5 font-mono-tabular text-[9px] font-bold uppercase tracking-wider text-[#090B10]">
                      NOW
                    </span>
                  )}
                </div>
                <div className="mt-1 font-mono-tabular text-[11px] text-[var(--ng-ink-muted)]">
                  {sp.start_date} → {sp.end_date}
                </div>
              </div>
            ))}
          </div>

          {/* Team Swimlanes */}
          {visibleTeams.map((team) => {
            const metric = telemetry.teamMetrics.find(
              (m) => m.teamId === team.id
            );
            const loadPct = metric?.loadPct ?? 0;
            const isOverloaded = loadPct > 100;

            return (
              <div
                key={team.id}
                className="grid grid-cols-[228px_repeat(5,minmax(182px,1fr))] border-b border-[var(--ng-hairline)] last:border-b-0"
              >
                {/* Team Info Cell */}
                <div className="p-4 border-r border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)]/60 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: team.color }}
                      />
                      <span className="text-[13px] font-semibold text-[var(--ng-ink)] truncate">
                        {team.name}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[var(--ng-ink-muted)]">
                      <Globe2 className="h-3 w-3 shrink-0" />
                      <span className="truncate">{team.region}</span>
                    </div>
                    <div className="mt-1 font-mono-tabular text-[10px] text-[var(--ng-ink-subtle)]">
                      {team.lead_name} · UTC
                      {team.utc_offset >= 0
                        ? `+${team.utc_offset}`
                        : team.utc_offset}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono-tabular text-[11px]">
                      <span className="text-[var(--ng-ink-muted)]">LOAD</span>
                      <span
                        className={
                          isOverloaded
                            ? 'font-bold text-[var(--ng-critical)]'
                            : 'font-semibold text-[var(--ng-ink)]'
                        }
                      >
                        {metric?.assignedPoints ?? 0}/{team.capacity_points}p (
                        {loadPct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ng-hairline)]">
                      <div
                        data-board-bar
                        className={`h-full ${
                          isOverloaded
                            ? 'hatch-overload'
                            : loadPct > 85
                            ? 'bg-amber-500'
                            : 'bg-emerald-600 dark:bg-emerald-400'
                        }`}
                        style={{ width: `${Math.min(100, loadPct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Sprint Cells */}
                {sprints.map((sp) => {
                  const cellKey = `${team.id}:${sp.id}`;
                  const isDragOver = dragOverCell === cellKey;

                  const cellItems = workItems.filter((wi) => {
                    if (wi.team_id !== team.id || wi.sprint_id !== sp.id) {
                      return false;
                    }
                    if (boardFilter === 'BLOCKED') {
                      return wi.status === 'BLOCKED';
                    }
                    if (boardFilter === 'CRITICAL_PATH') {
                      return Boolean(graphAnalysis.nodes[wi.id]?.isCritical);
                    }
                    return true;
                  });

                  return (
                    <div
                      key={sp.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverCell !== cellKey) setDragOverCell(cellKey);
                      }}
                      onDragLeave={() => {
                        if (dragOverCell === cellKey) setDragOverCell(null);
                      }}
                      onDrop={() => handleDrop(team.id, sp.id)}
                      className={`p-2.5 border-r border-[var(--ng-hairline)] last:border-r-0 min-h-[140px] space-y-2.5 transition-colors ${
                        isDragOver
                          ? 'bg-[#FFD400]/20 ring-1 ring-inset ring-[#FFD400]'
                          : sp.is_active === 1
                          ? 'bg-[#FFD400]/[0.04] dark:bg-[#FFD400]/[0.03]'
                          : 'bg-[var(--ng-ground)]/45'
                      }`}
                    >
                      {cellItems.map((item) => {
                        const isCritical =
                          graphAnalysis.nodes[item.id]?.isCritical;
                        const incoming = dependencies.filter(
                          (d) =>
                            d.target_item_id === item.id &&
                            d.status !== 'RESOLVED'
                        );
                        const outgoing = dependencies.filter(
                          (d) =>
                            d.source_item_id === item.id &&
                            d.status !== 'RESOLVED'
                        );
                        const isBlocked = item.status === 'BLOCKED';
                        const isRecentlyChanged = recentChangedId === item.id;
                        const isDragging = draggedItemId === item.id;

                        return (
                          <div
                            key={item.id}
                            data-board-item
                            data-flip-id={item.id}
                            ref={(el) => {
                              cardRefs.current[item.id] = el;
                            }}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', item.id);
                              setDraggedItemId(item.id);
                            }}
                            onDragEnd={() => {
                              setDraggedItemId(null);
                              setDragOverCell(null);
                            }}
                            className={`group rounded-[5px] border p-3 text-left transition-all duration-150 cursor-grab active:cursor-grabbing ${
                              isDragging ? 'opacity-40 scale-[0.98]' : ''
                            } ${
                              isBlocked
                                ? 'border-rose-400/75 bg-rose-50/90 dark:border-rose-500/50 dark:bg-rose-950/35 hover:border-rose-500'
                                : isRecentlyChanged || isCritical
                                ? 'border-[#EAB308]/85 bg-[var(--ng-surface)] dark:border-[#FFD400]/55 dark:bg-[#FFD400]/[0.07] hover:border-[#FFD400]'
                                : 'border-[var(--ng-hairline-strong)]/80 bg-[var(--ng-surface)] hover:border-[var(--ng-accent)] hover:-translate-y-[1px]'
                            }`}
                          >
                            {/* Top Meta Line */}
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <GripVertical
                                  aria-hidden="true"
                                  className="h-3.5 w-3.5 text-[var(--ng-ink-muted)] opacity-80 group-hover:opacity-100 group-hover:text-[#FFD400] transition-opacity shrink-0 -ml-1"
                                />
                                <span
                                  className={`h-2 w-2 rounded-full shrink-0 ${
                                    PRIORITY_DOT[item.priority]
                                  }`}
                                  title={`Priority: ${item.priority}`}
                                />
                                <span className="font-mono-tabular text-[11px] font-bold text-[var(--ng-ink)] whitespace-nowrap">
                                  {item.key}
                                </span>
                                {isCritical && (
                                  <span
                                    title="On Critical Path (0h slack)"
                                    className="inline-flex items-center gap-0.5 rounded-[3px] bg-[#FFD400] px-1 py-0.5 font-mono-tabular text-[9px] font-bold text-[#090B10]"
                                  >
                                    <Flame className="h-2.5 w-2.5" />
                                    CP
                                  </span>
                                )}
                              </div>
                              <span className="font-mono-tabular text-[11px] font-medium text-[var(--ng-ink-muted)] shrink-0">
                                {item.story_points}pt
                              </span>
                            </div>

                            {/* Title */}
                            <div className="mt-1.5 text-[12.5px] font-medium text-[var(--ng-ink)] leading-snug">
                              {item.title}
                            </div>

                            {/* Status & Blast Radius */}
                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <select
                                aria-label={`Status for ${item.key}`}
                                value={item.status}
                                onChange={async (e) => {
                                  setRecentChangedId(item.id);
                                  await onUpdateItem(item.id, {
                                    status: e.target.value as WorkItemStatus,
                                  });
                                }}
                                className={`font-mono-tabular text-[10px] font-bold outline-none cursor-pointer ${
                                  STATUS_STYLES[item.status]
                                }`}
                              >
                                <option value="BACKLOG" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                                  BACKLOG
                                </option>
                                <option value="IN_PROGRESS" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                                  IN_PROGRESS
                                </option>
                                <option value="IN_REVIEW" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                                  IN_REVIEW
                                </option>
                                <option value="BLOCKED" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                                  BLOCKED
                                </option>
                                <option value="DONE" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                                  DONE
                                </option>
                              </select>

                              {(incoming.length > 0 || outgoing.length > 0) && (
                                <button
                                  type="button"
                                  onClick={() => onSelectItemForGraph(item.id)}
                                  title="Inspect blast radius in Dependency Graph"
                                  className="inline-flex items-center gap-1 rounded-[3px] px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[var(--ng-ink-muted)] hover:bg-[#FFD400] hover:text-[#090B10] transition cursor-pointer"
                                >
                                  <GitFork className="h-2.5 w-2.5" />
                                  {incoming.length}/{outgoing.length}
                                </button>
                              )}
                            </div>

                            {/* Owner Footer */}
                            <div className="mt-2 pt-2 border-t border-[var(--ng-hairline)] flex items-center justify-between text-[11px] text-[var(--ng-ink-muted)]">
                              <span className="truncate">{item.owner_name}</span>
                              {item.status === 'DONE' ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ng-healthy)] shrink-0" />
                              ) : isBlocked ? (
                                <AlertTriangle className="h-3.5 w-3.5 text-[var(--ng-critical)] shrink-0" />
                              ) : (
                                <Clock className="h-3.5 w-3.5 text-[var(--ng-ink-subtle)] shrink-0" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </SpotlightPanel>

      {/* Create Work Item Modal */}
      {showCreateModal && (
        <div
          onClick={() => setShowCreateModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[3px]"
        >
          <div
            ref={modalPanelRef}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-item-heading"
            className="w-full max-w-lg rounded-[6px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface)] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--ng-hairline)] pb-3.5">
              <h2
                id="create-item-heading"
                className="text-base font-semibold text-[var(--ng-ink)]"
              >
                Create Distributed Work Item
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="rounded-[4px] p-1.5 text-[var(--ng-ink-muted)] hover:bg-[var(--ng-surface-sub)] hover:text-[var(--ng-ink)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                  Title
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Implement OAuth2 Token Revocation Endpoint"
                  className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 text-sm text-[var(--ng-ink)] outline-none focus:border-[var(--ng-accent)]"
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
                        {t.name} ({t.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    Sprint
                  </label>
                  <select
                    value={form.sprint_id}
                    onChange={(e) =>
                      setForm({ ...form, sprint_id: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 text-xs text-[var(--ng-ink)] outline-none"
                  >
                    {sprints.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    Type
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({ ...form, type: e.target.value as WorkItemType })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-2.5 py-2 text-xs text-[var(--ng-ink)] outline-none"
                  >
                    <option value="STORY">STORY</option>
                    <option value="EPIC">EPIC</option>
                    <option value="ENABLER">ENABLER</option>
                    <option value="BUG">BUG</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    Priority
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        priority: e.target.value as Priority,
                      })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-2.5 py-2 text-xs text-[var(--ng-ink)] outline-none"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    Points
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={21}
                    value={form.story_points}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        story_points: Number(e.target.value) || 3,
                      })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-2.5 py-2 font-mono-tabular text-xs text-[var(--ng-ink)] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                  Owner Name
                </label>
                <input
                  required
                  value={form.owner_name}
                  onChange={(e) =>
                    setForm({ ...form, owner_name: e.target.value })
                  }
                  placeholder="e.g., Priya Nair"
                  className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 text-sm text-[var(--ng-ink)] outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 border-t border-[var(--ng-hairline)] pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-[4px] border border-[var(--ng-hairline-strong)] px-4 py-2 text-xs font-medium text-[var(--ng-ink)] hover:bg-[var(--ng-surface-sub)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-[4px] bg-[#090B10] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1C2230] dark:bg-[#FFD400] dark:text-[#090B10] dark:hover:bg-[#F5C400] disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Creating...' : 'Create Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
