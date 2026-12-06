import React from 'react';
import {
  Activity,
  AlertTriangle,
  Clock,
  Globe2,
  TrendingUp,
} from 'lucide-react';
import type { ExecutiveTelemetry as TelemetryData, GraphAnalysis, Team } from '../types';

interface ExecutiveTelemetryProps {
  telemetry: TelemetryData;
  graphAnalysis: GraphAnalysis;
  teams: Team[];
}

export const ExecutiveTelemetry: React.FC<ExecutiveTelemetryProps> = ({
  telemetry,
  graphAnalysis,
  teams,
}) => {
  const scoreColor =
    telemetry.healthScore >= 75
      ? 'text-emerald-600 dark:text-emerald-400'
      : telemetry.healthScore >= 50
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-rose-600 dark:text-rose-400';

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
          Executive Telemetry & Distributed Bottleneck Analytics
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Real-time portfolio health, cross-timezone handoff friction, and team capacity saturation across PI-2026-Q4.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#16181D]">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span>Program Health Index</span>
            <Activity className="h-4 w-4 text-orange-600 dark:text-orange-400" />
          </div>
          <div className={`mt-2 text-3xl font-bold ${scoreColor}`}>
            {telemetry.healthScore}
            <span className="text-sm font-normal text-zinc-400 dark:text-zinc-500">
              /100
            </span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            {telemetry.blockedCount} blocked items · {telemetry.highRiskCount} high risks
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#16181D]">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span>SLA Breaches & At-Risk</span>
            <AlertTriangle className="h-4 w-4 text-rose-500 dark:text-rose-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-rose-600 dark:text-rose-400">
            {telemetry.breachedSlaCount}
            <span className="ml-2 text-base font-semibold text-amber-600 dark:text-amber-400">
              +{telemetry.atRiskSlaCount} at risk
            </span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            Across {telemetry.crossTeamDepCount} active cross-team links
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#16181D]">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span>Critical Path Duration</span>
            <TrendingUp className="h-4 w-4 text-amber-500 dark:text-amber-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-zinc-900 dark:text-white">
            {graphAnalysis.totalCriticalDurationHours}h
          </div>
          <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            {graphAnalysis.criticalPathIds.length} zero-slack items in chain
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#16181D]">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span>Avg Timezone Handoff Lag</span>
            <Clock className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-cyan-600 dark:text-cyan-300">
            {telemetry.avgHandoffLagHours}h
          </div>
          <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            Spanning US-West, US-East, UK, EU & APAC
          </div>
        </div>
      </div>

      {/* Team Load & Bottleneck Leaderboard */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-[#16181D]">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
            Team Capacity Saturation (Active PI Points)
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
            Teams exceeding 100% capacity risk cascading downstream slips.
          </p>
          <div className="space-y-3.5">
            {telemetry.teamMetrics.map((tm) => (
              <div key={tm.teamId} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: tm.color }}
                    />
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                      {tm.teamName}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      ({tm.region})
                    </span>
                  </div>
                  <span
                    className={`font-mono font-bold ${
                      tm.loadPct > 100
                        ? 'text-rose-600 dark:text-rose-400'
                        : tm.loadPct > 85
                        ? 'text-amber-600 dark:text-amber-300'
                        : 'text-emerald-600 dark:text-emerald-300'
                    }`}
                  >
                    {tm.assignedPoints}/{tm.capacityPoints}p ({tm.loadPct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      tm.loadPct > 100
                        ? 'bg-rose-500'
                        : tm.loadPct > 85
                        ? 'bg-amber-500'
                        : 'bg-orange-600'
                    }`}
                    style={{ width: `${Math.min(100, tm.loadPct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-[#16181D]">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
            Cross-Team Bottleneck Leaderboard
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
            Teams with the highest number of outgoing unresolved dependencies blocking peer teams.
          </p>
          <div className="space-y-2.5">
            {telemetry.bottlenecks.map((b, idx) => (
              <div
                key={b.teamId}
                className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50/80 px-3.5 py-2.5 dark:border-zinc-800/80 dark:bg-zinc-950/60"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-zinc-400 dark:text-zinc-500">
                    #{idx + 1}
                  </span>
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: b.color }}
                  />
                  <span className="text-xs font-bold text-zinc-900 dark:text-white">
                    {b.teamName}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    b.outgoingBlocks >= 3
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                      : b.outgoingBlocks > 0
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                      : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                  }`}
                >
                  {b.outgoingBlocks} outgoing blocks
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Distributed Timezone Matrix */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-[#16181D]">
        <div className="flex items-center gap-2 mb-3">
          <Globe2 className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
            Distributed Team Timezone & Handoff Offset Reference
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((t) => (
            <div
              key={t.id}
              className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3 flex items-center justify-between dark:border-zinc-800 dark:bg-zinc-950/70"
            >
              <div>
                <div className="text-xs font-bold text-zinc-900 dark:text-white">
                  {t.name} ({t.code})
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {t.region}
                </div>
              </div>
              <span className="rounded bg-cyan-50 px-2 py-1 font-mono text-xs font-semibold text-cyan-700 border border-cyan-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-cyan-300">
                UTC{t.utc_offset >= 0 ? `+${t.utc_offset}` : t.utc_offset}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
