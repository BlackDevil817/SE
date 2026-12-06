import React, { useState } from 'react';
import { Plus, ShieldAlert, Trash2, X } from 'lucide-react';
import type { Risk, RoamCategory, Team, WorkItem } from '../types';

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
    'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/40',
  OWNED:
    'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40',
  MITIGATED:
    'bg-cyan-50 text-cyan-700 border-cyan-300 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30',
  ACCEPTED:
    'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
  RESOLVED:
    'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreateRisk({
      ...form,
      work_item_id: form.work_item_id || null,
    });
    setShowAddModal(false);
    setForm((p) => ({ ...p, title: '', description: '', mitigation_plan: '' }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
            ROAM Risk Register & 5×5 Probability–Impact Heatmap
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Track enterprise delivery risks across Resolved, Owned, Accepted, Mitigated, and Escalated states.
          </p>
        </div>
        <button
          onClick={() => {
            setForm((p) => ({ ...p, team_id: p.team_id || teams[0]?.id || '' }));
            setShowAddModal(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Log Enterprise Risk
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_1fr]">
        {/* 5x5 Heatmap */}
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#16181D]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              Probability × Impact Matrix
            </h3>
            {selectedCell && (
              <button
                onClick={() => setSelectedCell(null)}
                className="text-[11px] font-medium text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
              >
                Clear cell ({selectedCell.p}×{selectedCell.i})
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            {[5, 4, 3, 2, 1].map((prob) => (
              <div
                key={prob}
                className="grid grid-cols-[24px_repeat(5,1fr)] gap-1.5 items-center"
              >
                <span className="text-[11px] font-mono font-semibold text-zinc-500 dark:text-zinc-400 text-right pr-1">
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
                      ? 'bg-rose-100 border-rose-300 hover:bg-rose-200 dark:bg-rose-500/30 dark:border-rose-500/40 dark:hover:bg-rose-500/40'
                      : score >= 10
                      ? 'bg-amber-100 border-amber-300 hover:bg-amber-200 dark:bg-amber-500/25 dark:border-amber-500/35 dark:hover:bg-amber-500/35'
                      : score >= 5
                      ? 'bg-yellow-100 border-yellow-300 hover:bg-yellow-200 dark:bg-yellow-500/15 dark:border-yellow-500/25 dark:hover:bg-yellow-500/25'
                      : 'bg-emerald-100 border-emerald-300 hover:bg-emerald-200 dark:bg-emerald-500/15 dark:border-emerald-500/25 dark:hover:bg-emerald-500/25';

                  return (
                    <button
                      key={`${prob}-${imp}`}
                      onClick={() =>
                        setSelectedCell(isSelected ? null : { p: prob, i: imp })
                      }
                      title={`Probability ${prob} × Impact ${imp} = Score ${score}`}
                      className={`h-11 rounded-md border text-xs font-semibold transition flex flex-col items-center justify-center cursor-pointer ${bg} ${
                        isSelected
                          ? 'ring-2 ring-blue-600 dark:ring-white'
                          : ''
                      }`}
                    >
                      {cellRisks.length > 0 ? (
                        <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] font-bold text-white dark:bg-[#111215]">
                          {cellRisks.length}
                        </span>
                      ) : (
                        <span className="text-[10px] text-zinc-600/70 dark:text-zinc-400/70">
                          {score}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
            <div className="grid grid-cols-[24px_repeat(5,1fr)] gap-1.5 pt-1 text-center">
              <span />
              {[1, 2, 3, 4, 5].map((imp) => (
                <span
                  key={imp}
                  className="text-[11px] font-mono font-semibold text-zinc-500 dark:text-zinc-400"
                >
                  I{imp}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
            <div>Critical (16–25): Rose</div>
            <div>High (10–15): Amber</div>
            <div>Moderate (5–9): Yellow</div>
            <div>Low (1–4): Emerald</div>
          </div>
        </div>

        {/* ROAM Register Table */}
        <div className="rounded-xl border border-zinc-200 bg-white shadow-xs overflow-hidden dark:border-zinc-800 dark:bg-[#16181D]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              <span className="text-sm font-bold text-zinc-900 dark:text-white">
                Risk Register ({filteredRisks.length})
              </span>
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
                  onClick={() => setRoamFilter(cat)}
                  className={`rounded-md px-2 py-1 text-[10px] font-semibold transition cursor-pointer ${
                    roamFilter === cat
                      ? 'bg-orange-600 text-white'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                  }`}
                >
                  {cat.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
            {filteredRisks.map((risk) => {
              const score = risk.probability * risk.impact;
              const team = teamMap.get(risk.team_id);
              const linkedItem = risk.work_item_id
                ? itemMap.get(risk.work_item_id)
                : null;

              return (
                <div
                  key={risk.id}
                  className="p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/25 transition space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-zinc-700 dark:text-zinc-300">
                          {risk.code}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            score >= 16
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                              : score >= 10
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                              : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                          }`}
                        >
                          Score {score} ({risk.probability}×{risk.impact})
                        </span>
                        {team && (
                          <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                            {team.code}
                          </span>
                        )}
                        {linkedItem && (
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                            {linkedItem.key}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
                        {risk.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={risk.roam_status}
                        onChange={(e) =>
                          onUpdateRisk(risk.id, {
                            roam_status: e.target.value as RoamCategory,
                          })
                        }
                        className={`rounded-md border px-2 py-1 text-[11px] font-semibold outline-none cursor-pointer ${
                          ROAM_BADGE[risk.roam_status]
                        }`}
                      >
                        <option value="OPEN_ESCALATED" className="bg-white dark:bg-zinc-900">
                          OPEN / ESCALATED
                        </option>
                        <option value="OWNED" className="bg-white dark:bg-zinc-900">
                          OWNED
                        </option>
                        <option value="MITIGATED" className="bg-white dark:bg-zinc-900">
                          MITIGATED
                        </option>
                        <option value="ACCEPTED" className="bg-white dark:bg-zinc-900">
                          ACCEPTED
                        </option>
                        <option value="RESOLVED" className="bg-white dark:bg-zinc-900">
                          RESOLVED
                        </option>
                      </select>

                      <button
                        onClick={() => onDeleteRisk(risk.id)}
                        className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-rose-500/20 dark:hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {risk.description && (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      {risk.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-zinc-50 px-3 py-2 text-[11px] border border-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/60">
                    <div className="text-zinc-700 dark:text-zinc-300">
                      <span className="font-semibold text-zinc-500 dark:text-zinc-400">
                        Mitigation:{' '}
                      </span>
                      {risk.mitigation_plan || 'Pending plan'}
                    </div>
                    <div className="text-zinc-500 dark:text-zinc-400">
                      Owner:{' '}
                      <span className="font-medium text-zinc-800 dark:text-zinc-200">
                        {risk.owner_name}
                      </span>{' '}
                      · Target: {risk.target_date}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Add Risk Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                Log Enterprise ROAM Risk
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Risk Title
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., EU-Central HSM Quota Exhaustion"
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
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
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Linked Work Item (Optional)
                  </label>
                  <select
                    value={form.work_item_id}
                    onChange={(e) =>
                      setForm({ ...form, work_item_id: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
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
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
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
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  >
                    <option value="OPEN_ESCALATED">OPEN / ESCALATED</option>
                    <option value="OWNED">OWNED</option>
                    <option value="MITIGATED">MITIGATED</option>
                    <option value="ACCEPTED">ACCEPTED</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Probability (1-5)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={form.probability}
                    onChange={(e) =>
                      setForm({ ...form, probability: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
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
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Owner
                  </label>
                  <input
                    required
                    value={form.owner_name}
                    onChange={(e) =>
                      setForm({ ...form, owner_name: e.target.value })
                    }
                    placeholder="e.g., Lukas Weber"
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={form.target_date}
                    onChange={(e) =>
                      setForm({ ...form, target_date: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Mitigation Plan
                </label>
                <textarea
                  rows={2}
                  value={form.mitigation_plan}
                  onChange={(e) =>
                    setForm({ ...form, mitigation_plan: e.target.value })
                  }
                  placeholder="Concrete containment or fallback action..."
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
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
