import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  AlertOctagon,
  Flame,
  GitBranch,
  Maximize2,
  Plus,
  ShieldAlert,
  Trash2,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  BlastRadiusResult,
  Dependency,
  DependencyStatus,
  DependencyType,
  GraphAnalysis,
  Sprint,
  Team,
  WorkItem,
} from '../types';
import {
  MagneticButton,
  SplitHeading,
  SpotlightPanel,
} from './KineticPrimitives';
import { prefersReducedMotion } from '../motion/gsapPrimitives';

interface DependencyGraphProps {
  teams: Team[];
  sprints: Sprint[];
  workItems: WorkItem[];
  dependencies: Dependency[];
  graphAnalysis: GraphAnalysis;
  selectedItemId: string | null;
  blastRadius: BlastRadiusResult | null;
  isDark: boolean;
  onSelectItem: (itemId: string | null) => void;
  onCreateDependency: (data: {
    source_item_id: string;
    target_item_id: string;
    type: DependencyType;
    status: DependencyStatus;
    sla_hours: number;
    notes: string;
  }) => Promise<void>;
  onUpdateDependency: (
    id: string,
    patch: Partial<Pick<Dependency, 'status' | 'sla_hours' | 'notes'>>
  ) => Promise<void>;
  onDeleteDependency: (id: string) => Promise<void>;
}

const EDGE_COLOR: Record<DependencyStatus, string> = {
  HEALTHY: '#10B981',
  AT_RISK: '#F59E0B',
  BREACHED: '#F43F5E',
  RESOLVED: '#64748B',
};

export const DependencyGraph: React.FC<DependencyGraphProps> = ({
  teams,
  sprints,
  workItems,
  dependencies,
  graphAnalysis,
  selectedItemId,
  blastRadius,
  isDark,
  onSelectItem,
  onCreateDependency,
  onUpdateDependency,
  onDeleteDependency,
}) => {
  const [highlightCritical, setHighlightCritical] = useState(true);
  const [showResolved, setShowResolved] = useState(false);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [cycleError, setCycleError] = useState<string | null>(null);
  const [depForm, setDepForm] = useState({
    source_item_id: workItems[0]?.id ?? '',
    target_item_id: workItems[1]?.id ?? '',
    type: 'BLOCKS' as DependencyType,
    status: 'AT_RISK' as DependencyStatus,
    sla_hours: 24,
    notes: '',
  });

  const svgRef = useRef<SVGSVGElement>(null);
  const modalPanelRef = useRef<HTMLDivElement>(null);

  // Initial SVG curve draw-in & safe opacity reveal (NEVER touch transform on positioned <g>!)
  useLayoutEffect(() => {
    if (!svgRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const solidPaths = svgRef.current!.querySelectorAll<SVGPathElement>(
        'path[data-draw-edge]'
      );
      solidPaths.forEach((p) => {
        const len = p.getTotalLength();
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });
      gsap.to(solidPaths, {
        strokeDashoffset: 0,
        duration: 0.48,
        stagger: 0.015,
        ease: 'power2.out',
        clearProps: 'strokeDasharray,strokeDashoffset',
      });
      gsap.from('[data-graph-node-inner]', {
        opacity: 0.2,
        duration: 0.28,
        stagger: 0.01,
        ease: 'power2.out',
        clearProps: 'opacity',
      });
    }, svgRef);
    return () => ctx.revert();
  }, [workItems.length, showResolved]);

  // Blast radius flash without modifying SVG node translate transforms
  useLayoutEffect(() => {
    if (!selectedItemId || !svgRef.current || prefersReducedMotion()) return;
    const targets = svgRef.current.querySelectorAll('[data-blast-active="true"]');
    if (!targets.length) return;
    const tween = gsap.fromTo(
      targets,
      { opacity: 0.35 },
      {
        opacity: 1,
        duration: 0.32,
        stagger: 0.03,
        ease: 'power2.out',
        clearProps: 'opacity',
      }
    );
    return () => {
      tween.kill();
    };
  }, [selectedItemId, blastRadius?.impactedItemIds.length]);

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

  const teamMap = useMemo(
    () => new Map(teams.map((t, idx) => [t.id, { ...t, rowIdx: idx }])),
    [teams]
  );
  const sprintMap = useMemo(
    () => new Map(sprints.map((s, idx) => [s.id, { ...s, colIdx: idx }])),
    [sprints]
  );
  const itemMap = useMemo(
    () => new Map(workItems.map((i) => [i.id, i])),
    [workItems]
  );

  const { nodePositions, rowOffsets, svgHeight, colWidth, leftPad } =
    useMemo(() => {
      const colW = 228;
      const lPad = 152;
      const topPad = 56;
      const nodeH = 40;
      const nodeGap = 12;

      const cellItemsMap = new Map<string, WorkItem[]>();
      const maxPerRow = new Array<number>(teams.length).fill(1);

      for (const item of workItems) {
        const col = sprintMap.get(item.sprint_id)?.colIdx ?? 0;
        const row = teamMap.get(item.team_id)?.rowIdx ?? 0;
        const key = `${row}:${col}`;
        const list = cellItemsMap.get(key) ?? [];
        list.push(item);
        cellItemsMap.set(key, list);
        if (list.length > maxPerRow[row]!) {
          maxPerRow[row] = list.length;
        }
      }

      const offsets: { top: number; height: number }[] = [];
      let yCursor = topPad;
      for (let r = 0; r < teams.length; r++) {
        const count = maxPerRow[r] ?? 1;
        const h = Math.max(106, count * (nodeH + nodeGap) + 28);
        offsets.push({ top: yCursor, height: h });
        yCursor += h;
      }

      const pos = new Map<string, { x: number; y: number }>();
      for (const [key, list] of cellItemsMap.entries()) {
        const [rStr, cStr] = key.split(':');
        const r = Number(rStr);
        const c = Number(cStr);
        const rowTop = offsets[r]?.top ?? topPad;
        list.forEach((item, idx) => {
          pos.set(item.id, {
            x: lPad + c * colW + (idx % 2) * 14,
            y: rowTop + 14 + idx * (nodeH + nodeGap),
          });
        });
      }

      return {
        nodePositions: pos,
        rowOffsets: offsets,
        svgHeight: Math.max(580, yCursor + 24),
        colWidth: colW,
        leftPad: lPad,
      };
    }, [workItems, sprintMap, teamMap, teams.length]);

  const visibleDeps = dependencies.filter(
    (d) => showResolved || d.status !== 'RESOLVED'
  );

  const criticalSet = new Set(graphAnalysis.criticalPathIds);
  const blastSet = new Set(blastRadius?.impactedItemIds ?? []);

  const svgWidth = leftPad + sprints.length * colWidth + 36;
  const hoveredItem = hoveredItemId ? itemMap.get(hoveredItemId) : null;
  const hoveredCpm = hoveredItemId ? graphAnalysis.nodes[hoveredItemId] : null;

  const handleAddDep = async (e: React.FormEvent) => {
    e.preventDefault();
    setCycleError(null);
    try {
      await onCreateDependency(depForm);
      setShowAddModal(false);
      setDepForm((p) => ({ ...p, notes: '' }));
    } catch (err) {
      setCycleError(
        err instanceof Error ? err.message : 'Failed to link dependency'
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <SplitHeading className="text-[22px] sm:text-2xl font-semibold tracking-tight text-[var(--ng-ink)]">
            Cross-Team Dependency Network
          </SplitHeading>
          <p className="mt-1 text-xs text-[var(--ng-ink-muted)]">
            Critical path:{' '}
            <span className="font-mono-tabular font-semibold text-[var(--ng-ink)]">
              {graphAnalysis.totalCriticalDurationHours}h
            </span>{' '}
            ({graphAnalysis.criticalPathIds.length} zero-slack nodes)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Interactive Zoom Controls */}
          <div className="inline-flex items-center rounded-[5px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)] p-0.5 font-mono-tabular text-[11px]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out graph"
              className="rounded-[3px] p-1.5 text-[var(--ng-ink-muted)] hover:bg-[var(--ng-surface-sub)] hover:text-[var(--ng-ink)] cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="px-2 text-[var(--ng-ink)] font-semibold cursor-pointer"
              title="Reset zoom to 100%"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in graph"
              className="rounded-[3px] p-1.5 text-[var(--ng-ink-muted)] hover:bg-[var(--ng-surface-sub)] hover:text-[var(--ng-ink)] cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(0.85)}
              aria-label="Fit graph"
              title="Fit whole network"
              className="rounded-[3px] p-1.5 text-[var(--ng-ink-muted)] hover:bg-[var(--ng-surface-sub)] hover:text-[var(--ng-ink)] cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          </div>

          <button
            onClick={() => setHighlightCritical((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-[5px] border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              highlightCritical
                ? 'border-[#FFD400] bg-[#FFD400] text-[#090B10]'
                : 'border-[var(--ng-hairline-strong)] bg-[var(--ng-surface)] text-[var(--ng-ink-muted)] hover:text-[var(--ng-ink)]'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Critical Path
          </button>

          <button
            onClick={() => setShowResolved((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-[5px] border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              showResolved
                ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-400 dark:bg-emerald-400 dark:text-[#090B10]'
                : 'border-[var(--ng-hairline-strong)] bg-[var(--ng-surface)] text-[var(--ng-ink-muted)] hover:text-[var(--ng-ink)]'
            }`}
          >
            Show Resolved
          </button>

          <MagneticButton
            label="Link Dependency"
            icon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => {
              setCycleError(null);
              setDepForm((p) => ({
                ...p,
                source_item_id: p.source_item_id || workItems[0]?.id || '',
                target_item_id: p.target_item_id || workItems[1]?.id || '',
              }));
              setShowAddModal(true);
            }}
            className="inline-flex items-center justify-center rounded-[5px] bg-[#090B10] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1C2230] dark:bg-[#FFD400] dark:text-[#090B10] dark:hover:bg-[#F5C400] transition cursor-pointer"
          />
        </div>
      </div>

      {/* Blast Radius Alert Strip */}
      {selectedItemId && blastRadius && (
        <SpotlightPanel className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-[var(--ng-accent)] bg-[var(--ng-surface)] px-5 py-3.5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#FFD400] text-[#090B10] shrink-0">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[var(--ng-ink)]">
                Blast Radius:{' '}
                <span className="font-mono-tabular font-bold text-[var(--ng-accent)]">
                  {itemMap.get(selectedItemId)?.key}
                </span>{' '}
                — {itemMap.get(selectedItemId)?.title}
              </div>
              <div className="mt-1 font-mono-tabular text-xs text-[var(--ng-ink-muted)]">
                <strong className="text-[var(--ng-critical)]">
                  {blastRadius.impactedItemIds.length} downstream items
                </strong>{' '}
                ·{' '}
                <strong className="text-[var(--ng-ink)]">
                  {blastRadius.impactedTeamIds.length} teams
                </strong>{' '}
                ·{' '}
                <strong className="text-[var(--ng-ink)]">
                  {blastRadius.totalPointsAtRisk} story points
                </strong>{' '}
                at risk · max depth {blastRadius.maxDepth}
              </div>
            </div>
          </div>
          <button
            onClick={() => onSelectItem(null)}
            className="rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-1.5 text-xs font-semibold text-[var(--ng-ink)] hover:border-[var(--ng-accent)] transition cursor-pointer"
          >
            Clear Selection
          </button>
        </SpotlightPanel>
      )}

      {/* Interactive SVG DAG */}
      <SpotlightPanel className="relative overflow-x-auto rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)]">
        {/* Hover Node Readout Bar */}
        <div className="flex items-center justify-between border-b border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)] px-5 py-2.5 text-xs min-h-[40px]">
          {hoveredItem ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono-tabular font-bold text-[var(--ng-accent)]">
                {hoveredItem.key}
              </span>
              <span className="font-medium text-[var(--ng-ink)]">
                {hoveredItem.title}
              </span>
              <span className="font-mono-tabular text-[11px] text-[var(--ng-ink-muted)]">
                {hoveredItem.story_points}pt · {hoveredItem.owner_name}
              </span>
              {hoveredCpm && (
                <span
                  className={`rounded-[3px] px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold ${
                    hoveredCpm.isCritical
                      ? 'bg-[#FFD400] text-[#090B10]'
                      : 'bg-[var(--ng-hairline)] text-[var(--ng-ink-muted)]'
                  }`}
                >
                  {hoveredCpm.isCritical
                    ? '0h SLACK · CRITICAL'
                    : `+${hoveredCpm.slack}h slack`}
                </span>
              )}
            </div>
          ) : (
            <span className="font-mono-tabular text-[11px] text-[var(--ng-ink-muted)]">
              {workItems.length} nodes · {visibleDeps.length} active links
            </span>
          )}
          <div className="hidden sm:flex items-center gap-4 font-mono-tabular text-[10px] text-[var(--ng-ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" /> Healthy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> At Risk
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#F43F5E]" /> Breached
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#FFD400]" /> Critical
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8]" /> Impacted
            </span>
          </div>
        </div>

        <div
          style={{
            width: svgWidth * zoom,
            height: svgHeight * zoom,
            transition: 'width 0.25s ease, height 0.25s ease',
          }}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            width={svgWidth * zoom}
            height={svgHeight * zoom}
            className="block select-none"
          >
            <defs>
              {(
                [
                  'HEALTHY',
                  'AT_RISK',
                  'BREACHED',
                  'RESOLVED',
                ] as DependencyStatus[]
              ).map((st) => (
                <marker
                  key={st}
                  id={`arrow-${st}`}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill={EDGE_COLOR[st]} />
                </marker>
              ))}
              <marker
                id="arrow-CRITICAL"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#FFD400" />
              </marker>
              <marker
                id="arrow-BLAST"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
              </marker>
            </defs>

            {/* Sprint Column Guides */}
            {sprints.map((sp, idx) => (
              <g key={sp.id}>
                <line
                  x1={leftPad + idx * colWidth}
                  y1={28}
                  x2={leftPad + idx * colWidth}
                  y2={svgHeight - 16}
                  stroke={isDark ? '#1F2533' : '#D6DCE6'}
                  strokeDasharray="3 4"
                />
                <text
                  x={leftPad + idx * colWidth + 78}
                  y={26}
                  fill={
                    sp.is_active === 1
                      ? isDark
                        ? '#FFD400'
                        : '#090B10'
                      : isDark
                      ? '#8892A4'
                      : '#475061'
                  }
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                >
                  {sp.name}
                  {sp.is_active === 1 ? ' · NOW' : ''}
                </text>
              </g>
            ))}

            {/* Team Row Guides & Labels */}
            {teams.map((t, idx) => {
              const band = rowOffsets[idx];
              if (!band) return null;
              return (
                <g key={t.id}>
                  <line
                    x1={16}
                    y1={band.top}
                    x2={svgWidth - 16}
                    y2={band.top}
                    stroke={isDark ? '#1A202C' : '#E5E9F0'}
                  />
                  <circle
                    cx={26}
                    cy={band.top + 30}
                    r={5}
                    fill={t.color}
                  />
                  <text
                    x={38}
                    y={band.top + 34}
                    fill={isDark ? '#F4F6FB' : '#0B0E14'}
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {t.code}
                  </text>
                  <text
                    x={38}
                    y={band.top + 50}
                    fill={isDark ? '#8892A4' : '#555F70'}
                    fontSize="10"
                  >
                    {t.timezone.split('/')[1]?.replace('_', ' ') ?? t.timezone}
                  </text>
                </g>
              );
            })}

            {/* Dependency Edges */}
            {visibleDeps.map((dep) => {
              const p1 = nodePositions.get(dep.source_item_id);
              const p2 = nodePositions.get(dep.target_item_id);
              if (!p1 || !p2) return null;

              const x1 = p1.x + 164;
              const y1 = p1.y + 20;
              const x2 = p2.x;
              const y2 = p2.y + 20;
              const dx = Math.max(44, Math.abs(x2 - x1) * 0.45);
              const pathD = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

              const isCritEdge =
                highlightCritical &&
                criticalSet.has(dep.source_item_id) &&
                criticalSet.has(dep.target_item_id);

              const isBlastEdge =
                selectedItemId &&
                (dep.source_item_id === selectedItemId ||
                  blastSet.has(dep.source_item_id)) &&
                blastSet.has(dep.target_item_id);

              const dimmed =
                selectedItemId &&
                !isBlastEdge &&
                dep.source_item_id !== selectedItemId;

              const strokeColor = isBlastEdge
                ? '#38BDF8'
                : isCritEdge
                ? '#EAB308'
                : EDGE_COLOR[dep.status];
              const shouldFlow =
                dep.status === 'BREACHED' || isCritEdge || Boolean(isBlastEdge);

              return (
                <g
                  key={dep.id}
                  opacity={dimmed ? 0.14 : 1}
                  style={{ transition: 'opacity 0.28s ease' }}
                >
                  <path
                    d={pathD}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isBlastEdge || isCritEdge ? 2.5 : 1.65}
                    strokeDasharray={shouldFlow ? '6 4' : undefined}
                    data-draw-edge={!shouldFlow ? 'true' : undefined}
                    className={shouldFlow ? 'edge-flow' : undefined}
                    markerEnd={
                      isBlastEdge
                        ? 'url(#arrow-BLAST)'
                        : isCritEdge
                        ? 'url(#arrow-CRITICAL)'
                        : `url(#arrow-${dep.status})`
                    }
                  />
                </g>
              );
            })}

            {/* Work Item Nodes */}
            {workItems.map((item) => {
              const p = nodePositions.get(item.id);
              if (!p) return null;
              const team = teamMap.get(item.team_id);
              const isCrit = highlightCritical && criticalSet.has(item.id);
              const isSelected = selectedItemId === item.id;
              const isImpacted = blastSet.has(item.id);
              const isHovered = hoveredItemId === item.id;
              const dimmed =
                selectedItemId !== null && !isSelected && !isImpacted;

              const nodeFill = isSelected
                ? isDark
                  ? '#1E293B'
                  : '#FEF9C3'
                : isImpacted
                ? isDark
                  ? '#0C2D48'
                  : '#E0F2FE'
                : item.status === 'BLOCKED'
                ? isDark
                  ? '#4C0519'
                  : '#FFF1F2'
                : isDark
                ? '#141822'
                : '#FFFFFF';

              const nodeStroke = isSelected
                ? '#FFD400'
                : isImpacted
                ? '#38BDF8'
                : isCrit
                ? '#EAB308'
                : item.status === 'BLOCKED'
                ? '#F43F5E'
                : isHovered
                ? isDark
                  ? '#38BDF8'
                  : '#0284C7'
                : isDark
                ? '#2D3548'
                : '#BAC3D2';

              return (
                <g
                  key={item.id}
                  transform={`translate(${p.x}, ${p.y})`}
                  onClick={() => onSelectItem(isSelected ? null : item.id)}
                  onMouseEnter={() => setHoveredItemId(item.id)}
                  onMouseLeave={() => setHoveredItemId(null)}
                  opacity={dimmed ? 0.2 : 1}
                  style={{ transition: 'opacity 0.22s ease' }}
                  className="cursor-pointer"
                >
                  <g
                    data-graph-node-inner
                    data-blast-active={isSelected || isImpacted ? 'true' : undefined}
                  >
                    <rect
                      width={164}
                      height={40}
                      rx={5}
                      fill={nodeFill}
                      stroke={nodeStroke}
                      strokeWidth={
                        isSelected || isCrit || isImpacted || isHovered ? 2 : 1.15
                      }
                    />
                    <circle
                      cx={12}
                      cy={13}
                      r={3.5}
                      fill={team?.color ?? '#38BDF8'}
                    />
                    <text
                      x={21}
                      y={16}
                      fill={isDark ? '#F4F6FB' : '#0B0E14'}
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {item.key}
                    </text>
                    <text
                      x={154}
                      y={16}
                      fill={isDark ? '#9AA4B5' : '#475061'}
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="end"
                    >
                      {item.story_points}p
                    </text>
                    <text
                      x={12}
                      y={30}
                      fill={isDark ? '#D1D5DB' : '#334155'}
                      fontSize="10.5"
                      fontWeight="500"
                    >
                      {item.title.length > 22
                        ? item.title.slice(0, 21) + '…'
                        : item.title}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
      </SpotlightPanel>

      {/* Cross-Team Dependency Register Table */}
      <SpotlightPanel className="rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[var(--ng-accent)]" />
            <h2 className="text-sm font-semibold text-[var(--ng-ink)]">
              Active Cross-Team Dependencies ({dependencies.length})
            </h2>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)]/60 font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ng-ink-muted)]">
              <tr>
                <th className="px-5 py-3 font-semibold">Upstream (Blocker)</th>
                <th className="px-5 py-3 font-semibold">Downstream (Waiting)</th>
                <th className="px-5 py-3 font-semibold">Contract Type</th>
                <th className="px-5 py-3 font-semibold">TZ Lag</th>
                <th className="px-5 py-3 font-semibold">SLA Status</th>
                <th className="px-5 py-3 font-semibold">Handoff Notes</th>
                <th className="pl-8 pr-5 py-3 font-semibold text-right">
                  Remove
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ng-hairline)]">
              {dependencies.map((dep) => {
                const src = itemMap.get(dep.source_item_id);
                const tgt = itemMap.get(dep.target_item_id);
                return (
                  <tr
                    key={dep.id}
                    className="hover:bg-[var(--ng-surface-sub)] transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono-tabular font-semibold text-[var(--ng-ink)]">
                      {src?.key}{' '}
                      <span className="font-normal text-[var(--ng-ink-muted)]">
                        ({teamMap.get(src?.team_id ?? '')?.code})
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono-tabular font-semibold text-[var(--ng-ink)]">
                      {tgt?.key}{' '}
                      <span className="font-normal text-[var(--ng-ink-muted)]">
                        ({teamMap.get(tgt?.team_id ?? '')?.code})
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono-tabular text-[11px] text-[var(--ng-ink-muted)]">
                      {dep.type}
                    </td>
                    <td className="px-5 py-3.5 font-mono-tabular font-medium text-[var(--ng-ink)]">
                      {dep.lag_hours}h
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        aria-label={`SLA status for ${src?.key} to ${tgt?.key}`}
                        value={dep.status}
                        onChange={(e) =>
                          onUpdateDependency(dep.id, {
                            status: e.target.value as DependencyStatus,
                          })
                        }
                        className={`rounded-[4px] border px-2 py-1 font-mono-tabular text-[11px] font-semibold outline-none cursor-pointer ${
                          dep.status === 'BREACHED'
                            ? 'border-rose-400/50 bg-rose-500/10 text-[var(--ng-critical)]'
                            : dep.status === 'AT_RISK'
                            ? 'border-amber-400/50 bg-amber-500/10 text-[var(--ng-warning)]'
                            : dep.status === 'RESOLVED'
                            ? 'border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)] text-[var(--ng-ink-muted)]'
                            : 'border-emerald-400/50 bg-emerald-500/10 text-[var(--ng-healthy)]'
                        }`}
                      >
                        <option value="HEALTHY" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                          HEALTHY
                        </option>
                        <option value="AT_RISK" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                          AT_RISK
                        </option>
                        <option value="BREACHED" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                          BREACHED
                        </option>
                        <option value="RESOLVED" className="bg-[var(--ng-surface)] text-[var(--ng-ink)]">
                          RESOLVED
                        </option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-[var(--ng-ink-muted)] max-w-xs truncate">
                      {dep.notes}
                    </td>
                    <td className="pl-8 pr-5 py-3.5 text-right">
                      <button
                        onClick={() => onDeleteDependency(dep.id)}
                        title="Remove dependency"
                        aria-label={`Remove dependency ${src?.key} to ${tgt?.key}`}
                        className="rounded-[4px] border border-transparent p-1.5 text-[var(--ng-ink-subtle)] hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-[var(--ng-critical)] transition cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SpotlightPanel>

      {/* Add Dependency Modal */}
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
            aria-labelledby="link-dep-heading"
            className="w-full max-w-lg rounded-[6px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface)] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--ng-hairline)] pb-3.5">
              <h2
                id="link-dep-heading"
                className="text-base font-semibold text-[var(--ng-ink)]"
              >
                Link Cross-Team Dependency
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

            {cycleError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-[5px] border border-rose-400/60 bg-rose-500/10 p-3 text-xs text-[var(--ng-critical)]">
                <AlertOctagon className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{cycleError}</span>
              </div>
            )}

            <form onSubmit={handleAddDep} className="mt-4 space-y-4">
              <div>
                <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                  Upstream Item (Must finish first)
                </label>
                <select
                  value={depForm.source_item_id}
                  onChange={(e) =>
                    setDepForm({ ...depForm, source_item_id: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 text-xs text-[var(--ng-ink)] outline-none"
                >
                  {workItems.map((wi) => (
                    <option key={wi.id} value={wi.id}>
                      {wi.key} — {wi.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                  Downstream Item (Waiting / Blocked)
                </label>
                <select
                  value={depForm.target_item_id}
                  onChange={(e) =>
                    setDepForm({ ...depForm, target_item_id: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 text-xs text-[var(--ng-ink)] outline-none"
                >
                  {workItems.map((wi) => (
                    <option key={wi.id} value={wi.id}>
                      {wi.key} — {wi.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    Type
                  </label>
                  <select
                    value={depForm.type}
                    onChange={(e) =>
                      setDepForm({
                        ...depForm,
                        type: e.target.value as DependencyType,
                      })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-2.5 py-2 text-xs text-[var(--ng-ink)] outline-none"
                  >
                    <option value="BLOCKS">BLOCKS</option>
                    <option value="REQUIRES_API">REQUIRES_API</option>
                    <option value="DATA_CONTRACT">DATA_CONTRACT</option>
                    <option value="INFRA_HANDOFF">INFRA_HANDOFF</option>
                    <option value="COMPLIANCE_GATE">COMPLIANCE_GATE</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    Status
                  </label>
                  <select
                    value={depForm.status}
                    onChange={(e) =>
                      setDepForm({
                        ...depForm,
                        status: e.target.value as DependencyStatus,
                      })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-2.5 py-2 text-xs text-[var(--ng-ink)] outline-none"
                  >
                    <option value="HEALTHY">HEALTHY</option>
                    <option value="AT_RISK">AT_RISK</option>
                    <option value="BREACHED">BREACHED</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                    SLA (Hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={depForm.sla_hours}
                    onChange={(e) =>
                      setDepForm({
                        ...depForm,
                        sla_hours: Number(e.target.value) || 24,
                      })
                    }
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-2.5 py-2 font-mono-tabular text-xs text-[var(--ng-ink)] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)]">
                  Handoff Notes
                </label>
                <input
                  value={depForm.notes}
                  onChange={(e) =>
                    setDepForm({ ...depForm, notes: e.target.value })
                  }
                  placeholder="Contract details or timezone handoff notes..."
                  className="mt-1.5 w-full rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-3 py-2 text-sm text-[var(--ng-ink)] outline-none"
                />
              </div>

              <div className="flex items-center justify-between border-t border-[var(--ng-hairline)] pt-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ng-ink-muted)]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[var(--ng-warning)]" />
                  Cycle detection enforced automatically
                </span>
                <div className="flex gap-2">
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
                    Link Dependency
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
