import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  Flame,
  GitBranch,
  Plus,
  ShieldAlert,
  Trash2,
  X,
  Zap,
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
  HEALTHY: '#10b981',
  AT_RISK: '#f59e0b',
  BREACHED: '#e11d48',
  RESOLVED: '#94a3b8',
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

  const nodePositions = useMemo(() => {
    const cellCounts = new Map<string, number>();
    const pos = new Map<string, { x: number; y: number }>();

    const colWidth = 220;
    const rowHeight = 110;
    const leftPad = 140;
    const topPad = 60;

    for (const item of workItems) {
      const col = sprintMap.get(item.sprint_id)?.colIdx ?? 0;
      const row = teamMap.get(item.team_id)?.rowIdx ?? 0;
      const cellKey = `${col}:${row}`;
      const offsetIdx = cellCounts.get(cellKey) ?? 0;
      cellCounts.set(cellKey, offsetIdx + 1);

      pos.set(item.id, {
        x: leftPad + col * colWidth + (offsetIdx % 2) * 28,
        y: topPad + row * rowHeight + Math.floor(offsetIdx / 1) * 44,
      });
    }
    return pos;
  }, [workItems, sprintMap, teamMap]);

  const visibleDeps = dependencies.filter(
    (d) => showResolved || d.status !== 'RESOLVED'
  );

  const criticalSet = new Set(graphAnalysis.criticalPathIds);
  const blastSet = new Set(blastRadius?.impactedItemIds ?? []);

  const svgWidth = 1280;
  const svgHeight = Math.max(660, teams.length * 115 + 100);

  const handleAddDep = async (e: React.FormEvent) => {
    e.preventDefault();
    setCycleError(null);
    try {
      await onCreateDependency(depForm);
      setShowAddModal(false);
      setDepForm((p) => ({ ...p, notes: '' }));
    } catch (err) {
      setCycleError(err instanceof Error ? err.message : 'Failed to link dependency');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
            Cross-Team Dependency Graph & Critical Path
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Click any node to compute its downstream Blast Radius. Critical Path duration:{' '}
            <span className="font-bold text-amber-600 dark:text-amber-300">
              {graphAnalysis.totalCriticalDurationHours}h
            </span>{' '}
            ({graphAnalysis.criticalPathIds.length} nodes with 0h slack).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setHighlightCritical((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              highlightCritical
                ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/50 dark:bg-amber-500/15 dark:text-amber-300'
                : 'border-zinc-200 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Critical Path
          </button>

          <button
            onClick={() => setShowResolved((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              showResolved
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-zinc-200 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            Show Resolved
          </button>

          <button
            onClick={() => {
              setCycleError(null);
              setDepForm((p) => ({
                ...p,
                source_item_id: p.source_item_id || workItems[0]?.id || '',
                target_item_id: p.target_item_id || workItems[1]?.id || '',
              }));
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-700 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Link Dependency
          </button>
        </div>
      </div>

      {/* Blast Radius Banner */}
      {selectedItemId && blastRadius && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 dark:border-blue-500/40 dark:bg-blue-950/30">
          <div className="flex items-center gap-3">
            <Zap className="h-5 w-5 text-orange-600 dark:text-orange-400 shrink-0" />
            <div>
              <div className="text-xs font-bold text-zinc-900 dark:text-white">
                Blast Radius Analysis for{' '}
                <span className="font-mono text-blue-700 dark:text-blue-300">
                  {itemMap.get(selectedItemId)?.key}
                </span>{' '}
                — {itemMap.get(selectedItemId)?.title}
              </div>
              <div className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-300">
                <span className="font-bold text-rose-600 dark:text-rose-300">
                  {blastRadius.impactedItemIds.length} downstream items
                </span>{' '}
                across{' '}
                <span className="font-bold text-amber-600 dark:text-amber-300">
                  {blastRadius.impactedTeamIds.length} teams
                </span>{' '}
                ·{' '}
                <span className="font-bold text-zinc-900 dark:text-white">
                  {blastRadius.totalPointsAtRisk} story points
                </span>{' '}
                at risk (max chain depth: {blastRadius.maxDepth})
              </div>
            </div>
          </div>
          <button
            onClick={() => onSelectItem(null)}
            className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Clear Selection
          </button>
        </div>
      )}

      {/* Interactive SVG DAG */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-[#111215]">
        <svg
          width={svgWidth}
          height={svgHeight}
          className="block select-none"
        >
          <defs>
            {(['HEALTHY', 'AT_RISK', 'BREACHED', 'RESOLVED'] as DependencyStatus[]).map(
              (st) => (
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
              )
            )}
          </defs>

          {/* Sprint column guides */}
          {sprints.map((sp, idx) => (
            <g key={sp.id}>
              <line
                x1={140 + idx * 220}
                y1={30}
                x2={140 + idx * 220}
                y2={svgHeight - 20}
                stroke={isDark ? '#1e293b' : '#e2e8f0'}
                strokeDasharray="4 4"
              />
              <text
                x={140 + idx * 220 + 60}
                y={26}
                fill={isDark ? '#94a3b8' : '#475569'}
                fontSize="11"
                fontWeight="700"
                textAnchor="middle"
              >
                {sp.name}
              </text>
            </g>
          ))}

          {/* Team row labels */}
          {teams.map((t, idx) => (
            <g key={t.id}>
              <line
                x1={10}
                y1={50 + idx * 110}
                x2={svgWidth - 20}
                y2={50 + idx * 110}
                stroke={isDark ? '#0f172a' : '#f1f5f9'}
              />
              <circle
                cx={20}
                cy={82 + idx * 110}
                r={5}
                fill={t.color}
              />
              <text
                x={32}
                y={86 + idx * 110}
                fill={isDark ? '#cbd5e1' : '#0f172a'}
                fontSize="11"
                fontWeight="700"
              >
                {t.code}
              </text>
              <text
                x={32}
                y={100 + idx * 110}
                fill={isDark ? '#64748b' : '#64748b'}
                fontSize="9"
              >
                {t.timezone.split('/')[1] ?? t.timezone}
              </text>
            </g>
          ))}

          {/* Dependency Edges */}
          {visibleDeps.map((dep) => {
            const p1 = nodePositions.get(dep.source_item_id);
            const p2 = nodePositions.get(dep.target_item_id);
            if (!p1 || !p2) return null;

            const x1 = p1.x + 146;
            const y1 = p1.y + 18;
            const x2 = p2.x;
            const y2 = p2.y + 18;
            const dx = Math.max(40, Math.abs(x2 - x1) * 0.45);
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
              selectedItemId && !isBlastEdge && dep.source_item_id !== selectedItemId;

            return (
              <g key={dep.id} opacity={dimmed ? 0.2 : 1}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={isCritEdge ? '#f59e0b' : EDGE_COLOR[dep.status]}
                  strokeWidth={isBlastEdge || isCritEdge ? 2.5 : 1.75}
                  strokeDasharray={dep.status === 'BREACHED' ? '5 3' : undefined}
                  markerEnd={`url(#arrow-${dep.status})`}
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
            const dimmed =
              selectedItemId !== null && !isSelected && !isImpacted;

            const nodeFill = isSelected
              ? isDark
                ? '#1e3a8a'
                : '#dbeafe'
              : isImpacted
              ? isDark
                ? '#4c1d95'
                : '#f3e8ff'
              : item.status === 'BLOCKED'
              ? isDark
                ? '#4c0519'
                : '#ffe4e6'
              : isDark
              ? '#0f172a'
              : '#ffffff';

            const nodeStroke = isSelected
              ? '#2563eb'
              : isImpacted
              ? '#9333ea'
              : isCrit
              ? '#f59e0b'
              : item.status === 'BLOCKED'
              ? '#e11d48'
              : isDark
              ? '#334155'
              : '#cbd5e1';

            return (
              <g
                key={item.id}
                transform={`translate(${p.x}, ${p.y})`}
                onClick={() => onSelectItem(isSelected ? null : item.id)}
                opacity={dimmed ? 0.35 : 1}
                className="cursor-pointer"
              >
                <rect
                  width={146}
                  height={36}
                  rx={8}
                  fill={nodeFill}
                  stroke={nodeStroke}
                  strokeWidth={isSelected || isCrit || isImpacted ? 2 : 1.25}
                />
                <rect
                  x={0}
                  y={0}
                  width={4}
                  height={36}
                  rx={2}
                  fill={team?.color ?? '#2563eb'}
                />
                <text
                  x={11}
                  y={14}
                  fill={isDark ? '#e2e8f0' : '#0f172a'}
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  {item.key}
                </text>
                <text
                  x={136}
                  y={14}
                  fill={isDark ? '#94a3b8' : '#64748b'}
                  fontSize="9"
                  textAnchor="end"
                >
                  {item.story_points}p
                </text>
                <text
                  x={11}
                  y={27}
                  fill={isDark ? '#cbd5e1' : '#334155'}
                  fontSize="9.5"
                >
                  {item.title.length > 20
                    ? item.title.slice(0, 19) + '…'
                    : item.title}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Dependency Register Table */}
      <div className="rounded-xl border border-zinc-200 bg-white shadow-xs overflow-hidden dark:border-zinc-800 dark:bg-[#16181D]">
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-orange-600 dark:text-orange-400" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              Active Cross-Team Dependencies ({dependencies.length})
            </h3>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Upstream (Blocker)</th>
                <th className="px-4 py-2.5 font-semibold">Downstream (Blocked)</th>
                <th className="px-4 py-2.5 font-semibold">Type</th>
                <th className="px-4 py-2.5 font-semibold">TZ Lag</th>
                <th className="px-4 py-2.5 font-semibold">SLA Status</th>
                <th className="px-4 py-2.5 font-semibold">Notes</th>
                <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {dependencies.map((dep) => {
                const src = itemMap.get(dep.source_item_id);
                const tgt = itemMap.get(dep.target_item_id);
                return (
                  <tr
                    key={dep.id}
                    className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30"
                  >
                    <td className="px-4 py-2.5 font-mono font-bold text-zinc-900 dark:text-zinc-200">
                      {src?.key}{' '}
                      <span className="font-sans font-normal text-zinc-500 dark:text-zinc-400">
                        ({teamMap.get(src?.team_id ?? '')?.code})
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold text-zinc-900 dark:text-zinc-200">
                      {tgt?.key}{' '}
                      <span className="font-sans font-normal text-zinc-500 dark:text-zinc-400">
                        ({teamMap.get(tgt?.team_id ?? '')?.code})
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-zinc-700 dark:text-zinc-300">
                      {dep.type}
                    </td>
                    <td className="px-4 py-2.5 text-zinc-700 dark:text-zinc-300">
                      {dep.lag_hours}h
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        value={dep.status}
                        onChange={(e) =>
                          onUpdateDependency(dep.id, {
                            status: e.target.value as DependencyStatus,
                          })
                        }
                        className={`rounded border px-2 py-0.5 text-[11px] font-semibold bg-white dark:bg-zinc-950 outline-none cursor-pointer ${
                          dep.status === 'BREACHED'
                            ? 'border-rose-300 text-rose-700 dark:border-rose-500/50 dark:text-rose-300'
                            : dep.status === 'AT_RISK'
                            ? 'border-amber-300 text-amber-700 dark:border-amber-500/50 dark:text-amber-300'
                            : dep.status === 'RESOLVED'
                            ? 'border-zinc-300 text-zinc-500 dark:border-zinc-700 dark:text-zinc-400'
                            : 'border-emerald-300 text-emerald-700 dark:border-emerald-500/40 dark:text-emerald-300'
                        }`}
                      >
                        <option value="HEALTHY">HEALTHY</option>
                        <option value="AT_RISK">AT_RISK</option>
                        <option value="BREACHED">BREACHED</option>
                        <option value="RESOLVED">RESOLVED</option>
                      </select>
                    </td>
                    <td className="px-4 py-2.5 text-zinc-600 dark:text-zinc-400 max-w-xs truncate">
                      {dep.notes}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        onClick={() => onDeleteDependency(dep.id)}
                        title="Remove dependency"
                        className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-rose-500/20 dark:hover:text-rose-300 cursor-pointer"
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
      </div>

      {/* Add Dependency Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                Link Cross-Team Dependency
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {cycleError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-500/50 dark:bg-rose-950/40 dark:text-rose-200">
                <AlertOctagon className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{cycleError}</span>
              </div>
            )}

            <form onSubmit={handleAddDep} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Upstream Item (Must finish first)
                </label>
                <select
                  value={depForm.source_item_id}
                  onChange={(e) =>
                    setDepForm({ ...depForm, source_item_id: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                >
                  {workItems.map((wi) => (
                    <option key={wi.id} value={wi.id}>
                      {wi.key} — {wi.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Downstream Item (Waiting / Blocked)
                </label>
                <select
                  value={depForm.target_item_id}
                  onChange={(e) =>
                    setDepForm({ ...depForm, target_item_id: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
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
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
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
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  >
                    <option value="BLOCKS">BLOCKS</option>
                    <option value="REQUIRES_API">REQUIRES_API</option>
                    <option value="DATA_CONTRACT">DATA_CONTRACT</option>
                    <option value="INFRA_HANDOFF">INFRA_HANDOFF</option>
                    <option value="COMPLIANCE_GATE">COMPLIANCE_GATE</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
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
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  >
                    <option value="HEALTHY">HEALTHY</option>
                    <option value="AT_RISK">AT_RISK</option>
                    <option value="BREACHED">BREACHED</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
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
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Handoff Notes
                </label>
                <input
                  value={depForm.notes}
                  onChange={(e) =>
                    setDepForm({ ...depForm, notes: e.target.value })
                  }
                  placeholder="Contract details or timezone handoff notes..."
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <ShieldAlert className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
                  Cycle detection enforced automatically
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700 cursor-pointer"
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
