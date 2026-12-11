import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Activity,
  AlertTriangle,
  Clock,
  Globe2,
  TrendingUp,
} from 'lucide-react';
import type {
  ExecutiveTelemetry as TelemetryData,
  GraphAnalysis,
  Team,
} from '../types';
import { CountUpNumber } from './CountUpNumber';
import { SplitHeading, SpotlightPanel } from './KineticPrimitives';
import { prefersReducedMotion } from '../motion/gsapPrimitives';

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
  const [hoveredTeamId, setHoveredTeamId] = useState<string | null>(null);
  const barsContainerRef = useRef<HTMLDivElement>(null);
  const gaugeArcRef = useRef<SVGCircleElement>(null);
  const meridianRef = useRef<HTMLDivElement>(null);
  const leaderboardRef = useRef<HTMLDivElement>(null);

  // Assign collision-free vertical lanes on the 24-hour UTC meridian bar
  const meridianNodes = useMemo(() => {
    const sorted = [...teams].sort((a, b) => a.utc_offset - b.utc_offset);
    const laneLastPct: number[] = [];

    return sorted.map((t) => {
      const pct = Math.max(5, Math.min(95, ((t.utc_offset + 10) / 20) * 100));
      let lane = 0;
      while (
        lane < laneLastPct.length &&
        Math.abs(pct - laneLastPct[lane]!) < 13
      ) {
        lane++;
      }
      laneLastPct[lane] = pct;
      return { team: t, pct, lane };
    });
  }, [teams]);

  const maxMeridianLanes = useMemo(
    () => Math.max(1, ...meridianNodes.map((n) => n.lane + 1)),
    [meridianNodes]
  );

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      // Animate capacity bars
      if (barsContainerRef.current) {
        const bars =
          barsContainerRef.current.querySelectorAll('[data-load-bar]');
        gsap.fromTo(
          bars,
          { scaleX: 0, transformOrigin: '0% 50%' },
          {
            scaleX: 1,
            duration: 0.72,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'transform',
          }
        );
      }

      // Animate radial health arc
      if (gaugeArcRef.current) {
        const circumference = 2 * Math.PI * 18;
        const targetOffset =
          circumference * (1 - Math.max(0, Math.min(100, telemetry.healthScore)) / 100);
        gsap.fromTo(
          gaugeArcRef.current,
          { strokeDashoffset: circumference },
          {
            strokeDashoffset: targetOffset,
            duration: 0.9,
            ease: 'power3.out',
          }
        );
      }

      // Animate bottleneck leaderboard rows
      if (leaderboardRef.current) {
        const rows =
          leaderboardRef.current.querySelectorAll('[data-bottleneck-row]');
        gsap.fromTo(
          rows,
          { opacity: 0, x: -14 },
          {
            opacity: 1,
            x: 0,
            duration: 0.42,
            stagger: 0.05,
            ease: 'power3.out',
            clearProps: 'opacity,transform',
          }
        );
      }

      // Sweep meridian team beacons outward from UTC±0
      if (meridianRef.current) {
        const beacons =
          meridianRef.current.querySelectorAll('[data-meridian-beacon]');
        gsap.fromTo(
          beacons,
          { left: '50%', opacity: 0, scale: 0.7 },
          {
            left: (_i, el: Element) =>
              (el as HTMLElement).dataset.targetLeft ?? '50%',
            opacity: 1,
            scale: 1,
            duration: 0.75,
            stagger: 0.06,
            ease: 'back.out(1.3)',
            clearProps: 'transform,opacity',
          }
        );
      }
    });
    return () => ctx.revert();
  }, [telemetry.teamMetrics, telemetry.healthScore]);

  const scoreColor =
    telemetry.healthScore >= 75
      ? 'text-[var(--ng-healthy)]'
      : telemetry.healthScore >= 50
      ? 'text-[var(--ng-warning)]'
      : 'text-[var(--ng-critical)]';

  const gaugeStroke =
    telemetry.healthScore >= 75
      ? '#10B981'
      : telemetry.healthScore >= 50
      ? '#F59E0B'
      : '#F43F5E';

  const circumference = 2 * Math.PI * 18;
  const arcOffset =
    circumference * (1 - Math.max(0, Math.min(100, telemetry.healthScore)) / 100);

  return (
    <div className="space-y-6">
      <div>
        <SplitHeading className="text-[22px] sm:text-2xl font-semibold tracking-tight text-[var(--ng-ink)]">
          Executive Telemetry & Bottlenecks
        </SplitHeading>
      </div>

      {/* Unified Segmented Pass Telemetry Strip */}
      <SpotlightPanel
        enableSpotlight
        aria-label="Executive KPI strip"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)] overflow-hidden"
      >
        <div className="p-5 border-b lg:border-b-0 sm:border-r pass-seam">
          <div className="flex items-center justify-between font-mono-tabular text-[10px] font-semibold uppercase tracking-widest text-[var(--ng-ink-muted)]">
            <span>Program Health Index</span>
            <Activity className="h-3.5 w-3.5 text-[var(--ng-accent)]" />
          </div>
          <div className="mt-2.5 flex items-center gap-3.5">
            <svg width="46" height="46" viewBox="0 0 46 46" className="shrink-0 -rotate-90">
              <circle
                cx="23"
                cy="23"
                r="18"
                fill="none"
                stroke="currentColor"
                className="text-[var(--ng-hairline)]"
                strokeWidth="4"
              />
              <circle
                ref={gaugeArcRef}
                cx="23"
                cy="23"
                r="18"
                fill="none"
                stroke={gaugeStroke}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={arcOffset}
              />
            </svg>
            <div className="flex items-baseline gap-1">
              <CountUpNumber
                value={telemetry.healthScore}
                className={`text-3xl font-semibold tracking-tight ${scoreColor}`}
              />
              <span className="font-mono-tabular text-xs text-[var(--ng-ink-subtle)]">
                /100
              </span>
            </div>
          </div>
          <div className="mt-1.5 font-mono-tabular text-[11px] text-[var(--ng-ink-muted)]">
            {telemetry.blockedCount} blocked · {telemetry.highRiskCount} high risks
          </div>
        </div>

        <div className="p-5 border-b lg:border-b-0 lg:border-r pass-seam">
          <div className="flex items-center justify-between font-mono-tabular text-[10px] font-semibold uppercase tracking-widest text-[var(--ng-ink-muted)]">
            <span>SLA Breaches</span>
            <AlertTriangle className="h-3.5 w-3.5 text-[var(--ng-critical)]" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <CountUpNumber
              value={telemetry.breachedSlaCount}
              className="text-3xl font-semibold tracking-tight text-[var(--ng-critical)]"
            />
            <span className="rounded-[3px] bg-[#FFD400] px-1.5 py-0.5 font-mono-tabular text-[11px] font-bold text-[#090B10]">
              +{telemetry.atRiskSlaCount} at risk
            </span>
          </div>
          <div className="mt-1.5 font-mono-tabular text-[11px] text-[var(--ng-ink-muted)]">
            Across {telemetry.crossTeamDepCount} active cross-team links
          </div>
        </div>

        <div className="p-5 border-b sm:border-b-0 sm:border-r pass-seam">
          <div className="flex items-center justify-between font-mono-tabular text-[10px] font-semibold uppercase tracking-widest text-[var(--ng-ink-muted)]">
            <span>Critical Path Duration</span>
            <TrendingUp className="h-3.5 w-3.5 text-[var(--ng-warning)]" />
          </div>
          <div className="mt-2.5">
            <CountUpNumber
              value={graphAnalysis.totalCriticalDurationHours}
              suffix="h"
              className="text-3xl font-semibold tracking-tight text-[var(--ng-ink)]"
            />
          </div>
          <div className="mt-1.5 font-mono-tabular text-[11px] text-[var(--ng-ink-muted)]">
            {graphAnalysis.criticalPathIds.length} zero-slack nodes in chain
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between font-mono-tabular text-[10px] font-semibold uppercase tracking-widest text-[var(--ng-ink-muted)]">
            <span>Avg Handoff Lag</span>
            <Clock className="h-3.5 w-3.5 text-[var(--ng-info)]" />
          </div>
          <div className="mt-2.5">
            <CountUpNumber
              value={telemetry.avgHandoffLagHours}
              suffix="h"
              className="text-3xl font-semibold tracking-tight text-[var(--ng-info)]"
            />
          </div>
          <div className="mt-1.5 font-mono-tabular text-[11px] text-[var(--ng-ink-muted)]">
            US-West, US-East, UK, EU & APAC
          </div>
        </div>
      </SpotlightPanel>

      {/* Team Load & Bottleneck Leaderboard */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SpotlightPanel
          className="rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)] p-6"
        >
          <div className="border-b border-[var(--ng-hairline)] pb-3.5 mb-5">
            <h2 className="text-sm font-semibold text-[var(--ng-ink)]">
              Team Capacity Saturation (Active PI Points)
            </h2>
          </div>
          <div ref={barsContainerRef} className="space-y-4">
            {telemetry.teamMetrics.map((tm) => {
              const isOver = tm.loadPct > 100;
              return (
                <div key={tm.teamId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: tm.color }}
                      />
                      <span className="font-semibold text-[var(--ng-ink)] truncate">
                        {tm.teamName}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[var(--ng-ink-muted)]">
                        {tm.code}
                      </span>
                    </div>
                    <span
                      className={`font-mono-tabular font-semibold ${
                        isOver
                          ? 'text-[var(--ng-critical)]'
                          : tm.loadPct > 85
                          ? 'text-[var(--ng-warning)]'
                          : 'text-[var(--ng-healthy)]'
                      }`}
                    >
                      {tm.assignedPoints}/{tm.capacityPoints}p ({tm.loadPct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--ng-hairline)]">
                    <div
                      data-load-bar
                      className={`h-full rounded-full ${
                        isOver
                          ? 'hatch-overload'
                          : tm.loadPct > 85
                          ? 'bg-amber-500'
                          : 'bg-[#0284C7] dark:bg-[#38BDF8]'
                      }`}
                      style={{ width: `${Math.min(100, tm.loadPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SpotlightPanel>

        <SpotlightPanel
          className="rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)] p-6"
        >
          <div className="border-b border-[var(--ng-hairline)] pb-3.5 mb-5">
            <h2 className="text-sm font-semibold text-[var(--ng-ink)]">
              Cross-Team Bottleneck Leaderboard
            </h2>
          </div>
          <div
            ref={leaderboardRef}
            className="divide-y divide-[var(--ng-hairline)]"
          >
            {telemetry.bottlenecks.map((b, idx) => (
              <div
                key={b.teamId}
                data-bottleneck-row
                className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 font-mono-tabular text-xs font-semibold text-[var(--ng-ink-subtle)]">
                    #{idx + 1}
                  </span>
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: b.color }}
                  />
                  <span className="text-xs font-semibold text-[var(--ng-ink)]">
                    {b.teamName}
                  </span>
                </div>
                <span
                  className={`rounded-[3px] px-2.5 py-1 font-mono-tabular text-[11px] font-semibold ${
                    b.outgoingBlocks >= 3
                      ? 'bg-rose-500/15 text-[var(--ng-critical)]'
                      : b.outgoingBlocks > 0
                      ? 'bg-[#FFD400] text-[#090B10]'
                      : 'bg-[var(--ng-surface-sub)] text-[var(--ng-ink-muted)] border border-[var(--ng-hairline)]'
                  }`}
                >
                  {b.outgoingBlocks} outgoing blocks
                </span>
              </div>
            ))}
          </div>
        </SpotlightPanel>
      </div>

      {/* Distributed Timezone Meridian & Team Offset Reference (Collision-Free!) */}
      <SpotlightPanel className="rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)] p-6">
        <div className="flex items-center justify-between border-b border-[var(--ng-hairline)] pb-3.5 mb-5">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-[var(--ng-info)]" />
            <h2 className="text-sm font-semibold text-[var(--ng-ink)]">
              Distributed Timezone Meridian & Handoff Offsets
            </h2>
          </div>
          <span className="font-mono-tabular text-[11px] text-[var(--ng-ink-muted)]">
            UTC-10 → UTC+10
          </span>
        </div>

        {/* Visual Meridian Bar with Multi-Lane Vertical Staggering */}
        <div
          ref={meridianRef}
          className="mb-6 rounded-[5px] border border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)] px-6 pt-5 pb-3.5"
        >
          {/* Dedicated Beacons Zone above the Axis Line */}
          <div
            className="relative w-full"
            style={{ height: `${maxMeridianLanes * 34 + 12}px` }}
          >
            {meridianNodes.map(({ team, pct, lane }) => {
              const isHot = hoveredTeamId === team.id;
              const topPx = lane * 34;
              return (
                <button
                  key={team.id}
                  type="button"
                  data-meridian-beacon
                  data-target-left={`${pct}%`}
                  onMouseEnter={() => setHoveredTeamId(team.id)}
                  onMouseLeave={() => setHoveredTeamId(null)}
                  style={{ left: `${pct}%`, top: `${topPx}px` }}
                  className="absolute -translate-x-1/2 flex items-center gap-1.5 rounded-[4px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface)] px-2 py-1 shadow-xs transition-transform hover:scale-110 cursor-pointer z-10"
                  title={`${team.name} (${team.region}) · UTC${
                    team.utc_offset >= 0 ? `+${team.utc_offset}` : team.utc_offset
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                      isHot ? 'ring-2 ring-[#FFD400]' : ''
                    }`}
                    style={{ backgroundColor: team.color }}
                  />
                  <span className="font-mono-tabular text-[10px] font-bold text-[var(--ng-ink)] whitespace-nowrap">
                    {team.code}
                  </span>
                </button>
              );
            })}

            {/* Vertical Drop Stems from Each Beacon Down to the Axis Line */}
            {meridianNodes.map(({ team, pct, lane }) => {
              const startTop = lane * 34 + 24;
              return (
                <span
                  key={`stem-${team.id}`}
                  aria-hidden="true"
                  style={{
                    left: `${pct}%`,
                    top: `${startTop}px`,
                    bottom: 0,
                  }}
                  className="pointer-events-none absolute w-[1px] -translate-x-1/2 bg-[var(--ng-hairline-strong)]"
                />
              );
            })}
          </div>

          {/* Dedicated Axis Rail & Labels Below */}
          <div className="border-t border-[var(--ng-hairline-strong)] pt-2.5 flex justify-between font-mono-tabular text-[10px] text-[var(--ng-ink-subtle)]">
            <span>UTC-10</span>
            <span>UTC-5</span>
            <span>UTC±0</span>
            <span>UTC+5</span>
            <span>UTC+10</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((t) => {
            const isHighlighted = hoveredTeamId === t.id;
            return (
              <div
                key={t.id}
                onMouseEnter={() => setHoveredTeamId(t.id)}
                onMouseLeave={() => setHoveredTeamId(null)}
                className={`rounded-[4px] border px-4 py-3 flex items-center justify-between transition-colors ${
                  isHighlighted
                    ? 'border-[#FFD400] bg-[#FFD400]/10'
                    : 'border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ng-ink)]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: t.color }}
                    />
                    {t.name} ({t.code})
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ng-ink-muted)]">
                    {t.region}
                  </div>
                </div>
                <span className="rounded-[3px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface)] px-2 py-1 font-mono-tabular text-xs font-semibold text-[var(--ng-ink)]">
                  UTC{t.utc_offset >= 0 ? `+${t.utc_offset}` : t.utc_offset}
                </span>
              </div>
            );
          })}
        </div>
      </SpotlightPanel>
    </div>
  );
};
