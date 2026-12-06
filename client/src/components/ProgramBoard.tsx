import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  GitFork,
  Globe2,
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

interface ProgramBoardProps {
  teams: Team[];
  sprints: Sprint[];
  workItems: WorkItem[];
  dependencies: Dependency[];
  graphAnalysis: GraphAnalysis;
  telemetry: ExecutiveTelemetry;
  selectedTeamFilter: string;
  onUpdateItem: (id: string, patch: Partial<WorkItem>) => Promise<void>;
  onCreateItem: (
    data: Omit<WorkItem, 'id' | 'key' | 'created_at' | 'updated_at'>
  ) => Promise<void>;
  onSelectItemForGraph: (itemId: string) => void;
}

const STATUS_STYLES: Record<WorkItemStatus, string> = {
  BACKLOG:
    'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  IN_PROGRESS:
    'bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  IN_REVIEW:
    'bg-teal-50 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300',
  BLOCKED:
    'bg-rose-100 text-rose-700 dark:bg-rose-500/25 dark:text-rose-300',
  DONE:
    'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
};

const PRIORITY_DOT: Record<Priority, string> = {
  CRITICAL: 'bg-rose-500',
  HIGH: 'bg-orange-500',
  MEDIUM: 'bg-sky-500',
  LOW: 'bg-zinc-400',
};

export const ProgramBoard: React.FC<ProgramBoardProps> = ({
  teams,
  sprints,
  workItems,
  dependencies,
  graphAnalysis,
  telemetry,
  selectedTeamFilter,
  onUpdateItem,
  onCreateItem,
  onSelectItemForGraph,
}) => {
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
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

  const visibleTeams =
    selectedTeamFilter === 'ALL'
      ? teams
      : teams.filter((t) => t.id === selectedTeamFilter);

  const handleDrop = async (teamId: string, sprintId: string) => {
    if (!draggedItemId) return;
    const item = workItems.find((i) => i.id === draggedItemId);
    setDraggedItemId(null);
    if (!item || (item.sprint_id === sprintId && item.team_id === teamId)) {
      return;
    }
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
    <div className="space-y-4">
      {/* Compact Header + Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">
            PI-2026-Q4 Multi-Team Program Board
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Drag cards across sprints to rebalance capacity · Click dependency counts to inspect downstream blast radius
          </p>
        </div>
        <button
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
          className="inline-flex items-center gap-1.5 rounded-md bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-orange-700 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Work Item
        </button>
      </div>

      {/* Compact Metric Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-[#16181D]">
          <div className="text-[11px] font-medium text-zinc-500">Program Health</div>
          <div className="mt-0.5 text-lg font-bold text-zinc-900 dark:text-white">
            {telemetry.healthScore}
            <span className="text-xs font-normal text-zinc-400">/100</span>
          </div>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-[#16181D]">
          <div className="text-[11px] font-medium text-zinc-500">Blocked Items</div>
          <div className="mt-0.5 text-lg font-bold text-rose-600 dark:text-rose-400">
            {telemetry.blockedCount}
            <span className="ml-1.5 text-xs font-normal text-zinc-400">
              of {telemetry.activeItemsCount} active
            </span>
          </div>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-[#16181D]">
          <div className="text-[11px] font-medium text-zinc-500">SLA Breaches</div>
          <div className="mt-0.5 text-lg font-bold text-amber-600 dark:text-amber-400">
            {telemetry.breachedSlaCount}
            <span className="ml-1.5 text-xs font-normal text-zinc-400">
              +{telemetry.atRiskSlaCount} at risk
            </span>
          </div>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-[#16181D]">
          <div className="text-[11px] font-medium text-zinc-500">Critical Path</div>
          <div className="mt-0.5 text-lg font-bold text-zinc-900 dark:text-white">
            {graphAnalysis.totalCriticalDurationHours}h
            <span className="ml-1.5 text-xs font-normal text-zinc-400">
              ({graphAnalysis.criticalPathIds.length} nodes)
            </span>
          </div>
        </div>
      </div>

      {/* Board Grid */}
      <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-[#16181D]">
        <div className="min-w-[1060px]">
          {/* Sprint Header */}
          <div className="grid grid-cols-[210px_repeat(5,minmax(170px,1fr))] border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-[#1B1E24]">
            <div className="p-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500 border-r border-zinc-200 dark:border-zinc-800">
              Distributed Team
            </div>
            {sprints.map((sp) => (
              <div
                key={sp.id}
                className={`p-3 border-r border-zinc-200 dark:border-zinc-800 last:border-r-0 ${
                  sp.is_active ? 'bg-orange-50/70 dark:bg-orange-500/10' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-900 dark:text-white">
                    {sp.name}
                  </span>
                  {sp.is_active === 1 && (
                    <span className="rounded bg-orange-600 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                      Active
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-500">
                  {sp.start_date} → {sp.end_date}
                </div>
              </div>
            ))}
          </div>

          {/* Team Swimlanes */}
          {visibleTeams.map((team) => {
            const metric = telemetry.teamMetrics.find((m) => m.teamId === team.id);
            const loadPct = metric?.loadPct ?? 0;

            return (
              <div
                key={team.id}
                className="grid grid-cols-[210px_repeat(5,minmax(170px,1fr))] border-b border-zinc-200 dark:border-zinc-800 last:border-b-0"
              >
                {/* Team Info Cell */}
                <div className="p-3 border-r border-zinc-200 bg-zinc-50/50 dark:border-zinc-800 dark:bg-[#16181D] flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: team.color }}
                      />
                      <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                        {team.name}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                      <Globe2 className="h-3 w-3 shrink-0 text-zinc-400" />
                      <span className="truncate">{team.region}</span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-zinc-500">
                      {team.lead_name} · UTC
                      {team.utc_offset >= 0
                        ? `+${team.utc_offset}`
                        : team.utc_offset}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-zinc-500">Capacity</span>
                      <span
                        className={
                          loadPct > 100
                            ? 'font-bold text-rose-600 dark:text-rose-400'
                            : 'font-semibold text-zinc-700 dark:text-zinc-300'
                        }
                      >
                        {metric?.assignedPoints ?? 0}/{team.capacity_points}p ({loadPct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                      <div
                        className={`h-full transition-all ${
                          loadPct > 100
                            ? 'bg-rose-500'
                            : loadPct > 85
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, loadPct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Sprint Cells */}
                {sprints.map((sp) => {
                  const cellItems = workItems.filter(
                    (wi) => wi.team_id === team.id && wi.sprint_id === sp.id
                  );

                  return (
                    <div
                      key={sp.id}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDrop(team.id, sp.id)}
                      className={`p-2 border-r border-zinc-200/80 dark:border-zinc-800 last:border-r-0 min-h-[120px] space-y-2 transition ${
                        sp.is_active
                          ? 'bg-orange-50/25 dark:bg-orange-500/[0.03]'
                          : 'bg-white dark:bg-[#111215]'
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

                        return (
                          <div
                            key={item.id}
                            draggable
                            onDragStart={() => setDraggedItemId(item.id)}
                            style={{
                              borderLeftColor:
                                item.status === 'BLOCKED' ? '#e11d48' : team.color,
                            }}
                            className={`rounded-md border border-l-[3px] p-2.5 text-left shadow-2xs transition cursor-grab active:cursor-grabbing ${
                              item.status === 'BLOCKED'
                                ? 'border-rose-200 bg-rose-50/60 dark:border-rose-500/40 dark:bg-rose-950/20'
                                : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#181A1F] dark:hover:border-zinc-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`h-2 w-2 rounded-full ${
                                    PRIORITY_DOT[item.priority]
                                  }`}
                                  title={`Priority: ${item.priority}`}
                                />
                                <span className="font-mono text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                                  {item.key}
                                </span>
                                {isCritical && (
                                  <span
                                    title="On Critical Path (0h slack)"
                                    className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1 py-0.5 text-[9px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                                  >
                                    <Flame className="h-2.5 w-2.5" />
                                    CP
                                  </span>
                                )}
                              </div>
                              <span className="font-mono text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">
                                {item.story_points}pt
                              </span>
                            </div>

                            <div className="mt-1 text-xs font-semibold text-zinc-900 dark:text-zinc-100 leading-snug line-clamp-2">
                              {item.title}
                            </div>

                            <div className="mt-2 flex items-center justify-between gap-1">
                              <select
                                value={item.status}
                                onChange={(e) =>
                                  onUpdateItem(item.id, {
                                    status: e.target.value as WorkItemStatus,
                                  })
                                }
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold outline-none cursor-pointer ${
                                  STATUS_STYLES[item.status]
                                }`}
                              >
                                <option value="BACKLOG" className="bg-white dark:bg-zinc-900">
                                  BACKLOG
                                </option>
                                <option
                                  value="IN_PROGRESS"
                                  className="bg-white dark:bg-zinc-900"
                                >
                                  IN_PROGRESS
                                </option>
                                <option
                                  value="IN_REVIEW"
                                  className="bg-white dark:bg-zinc-900"
                                >
                                  IN_REVIEW
                                </option>
                                <option value="BLOCKED" className="bg-white dark:bg-zinc-900">
                                  BLOCKED
                                </option>
                                <option value="DONE" className="bg-white dark:bg-zinc-900">
                                  DONE
                                </option>
                              </select>

                              {(incoming.length > 0 || outgoing.length > 0) && (
                                <button
                                  onClick={() => onSelectItemForGraph(item.id)}
                                  title="Inspect blast radius in Dependency Graph"
                                  className="inline-flex items-center gap-1 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600 hover:bg-orange-100 hover:text-orange-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-orange-500/20 dark:hover:text-orange-300 transition cursor-pointer"
                                >
                                  <GitFork className="h-2.5 w-2.5" />
                                  {incoming.length}/{outgoing.length}
                                </button>
                              )}
                            </div>

                            <div className="mt-1.5 flex items-center justify-between text-[10px] text-zinc-500">
                              <span className="truncate">{item.owner_name}</span>
                              {item.status === 'DONE' ? (
                                <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                              ) : item.status === 'BLOCKED' ? (
                                <AlertTriangle className="h-3 w-3 text-rose-500 shrink-0" />
                              ) : (
                                <Clock className="h-3 w-3 text-zinc-400 shrink-0" />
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
      </div>

      {/* Create Work Item Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-lg border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#16181D]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                Create Distributed Work Item
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Title
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Implement OAuth2 Token Revocation Endpoint"
                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Team
                  </label>
                  <select
                    value={form.team_id}
                    onChange={(e) =>
                      setForm({ ...form, team_id: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Sprint
                  </label>
                  <select
                    value={form.sprint_id}
                    onChange={(e) =>
                      setForm({ ...form, sprint_id: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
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
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Type
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({ ...form, type: e.target.value as WorkItemType })
                    }
                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                  >
                    <option value="STORY">STORY</option>
                    <option value="EPIC">EPIC</option>
                    <option value="ENABLER">ENABLER</option>
                    <option value="BUG">BUG</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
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
                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Story Points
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
                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Owner Name
                </label>
                <input
                  required
                  value={form.owner_name}
                  onChange={(e) =>
                    setForm({ ...form, owner_name: e.target.value })
                  }
                  placeholder="e.g., Priya Nair"
                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-md border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-50 cursor-pointer"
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
