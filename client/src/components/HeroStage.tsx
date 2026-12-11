import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowDownRight, ChevronUp, GitBranch, Zap } from 'lucide-react';
import type {
  Dependency,
  ExecutiveTelemetry,
  GraphAnalysis,
  Sprint,
  Team,
  WorkItem,
} from '../types';
import { MagneticButton, SpotlightPanel } from './KineticPrimitives';
import { prefersReducedMotion } from '../motion/gsapPrimitives';

interface HeroStageProps {
  teams: Team[];
  sprints: Sprint[];
  workItems: WorkItem[];
  dependencies: Dependency[];
  telemetry: ExecutiveTelemetry;
  graphAnalysis: GraphAnalysis;
  onEnterBoard: () => void;
  onOpenGraph: () => void;
  onCollapse: () => void;
}

export const HeroStage: React.FC<HeroStageProps> = ({
  teams,
  sprints,
  workItems,
  dependencies,
  telemetry,
  graphAnalysis,
  onEnterBoard,
  onOpenGraph,
  onCollapse,
}) => {
  const [hoveredTeamId, setHoveredTeamId] = useState<string | null>(null);
  const heroRef = useRef<HTMLElement>(null);

  // Build orbital team positions & cross-team chord links from real data
  const { teamNodes, teamChords } = useMemo(() => {
    const itemTeamMap = new Map(workItems.map((w) => [w.id, w.team_id]));
    const nodes = teams.map((team, idx) => {
      const angle = (idx / Math.max(1, teams.length)) * Math.PI * 2 - Math.PI / 2;
      const r = 144;
      const x = 200 + Math.cos(angle) * r;
      const y = 200 + Math.sin(angle) * r;
      const metric = telemetry.teamMetrics.find((m) => m.teamId === team.id);
      return { team, x, y, metric };
    });

    const nodeMap = new Map(nodes.map((n) => [n.team.id, n]));
    const pairSeen = new Map<string, { from: typeof nodes[number]; to: typeof nodes[number]; breached: boolean }>();

    for (const dep of dependencies) {
      if (dep.status === 'RESOLVED') continue;
      const t1 = itemTeamMap.get(dep.source_item_id);
      const t2 = itemTeamMap.get(dep.target_item_id);
      if (!t1 || !t2 || t1 === t2) continue;
      const n1 = nodeMap.get(t1);
      const n2 = nodeMap.get(t2);
      if (!n1 || !n2) continue;
      const key = `${t1}->${t2}`;
      const existing = pairSeen.get(key);
      pairSeen.set(key, {
        from: n1,
        to: n2,
        breached: Boolean(existing?.breached || dep.status === 'BREACHED'),
      });
    }

    return {
      teamNodes: nodes,
      teamChords: Array.from(pairSeen.values()),
    };
  }, [teams, workItems, dependencies, telemetry.teamMetrics]);

  // GPU entrance choreography for hero lines, metrics, and constellation
  useLayoutEffect(() => {
    if (!heroRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-hero-line]',
        { clipPath: 'inset(0% 0% 100% 0%)', y: 24, opacity: 0.15 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          y: 0,
          opacity: 1,
          duration: 0.58,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'clipPath,transform,opacity',
        }
      );
      gsap.fromTo(
        '[data-hero-fade]',
        { opacity: 0.15, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.48,
          stagger: 0.06,
          delay: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );
      gsap.fromTo(
        '[data-hero-orbit]',
        { opacity: 0.2, scale: 0.94 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );
    }, heroRef);
    return () => ctx.revert();
  }, []);

  const focusedNode = hoveredTeamId
    ? teamNodes.find((n) => n.team.id === hoveredTeamId) ?? null
    : null;

  return (
    <section
      ref={heroRef}
      aria-label="NexusGrid Overview Stage"
      className="border-b border-[var(--ng-hairline)] bg-[var(--ng-surface)]"
    >
      <SpotlightPanel
        enableSpotlight
        className="mx-auto max-w-[1560px] px-4 pt-8 pb-6 sm:px-6 lg:px-8 lg:pt-12 lg:pb-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.9fr] gap-8 lg:gap-12 items-center">
          {/* Left: Bold Editorial Typography & Primary Actions */}
          <div className="space-y-6">
            <h1 className="text-[38px] sm:text-[52px] xl:text-[62px] font-semibold tracking-[-0.035em] leading-[0.98] text-[var(--ng-ink)]">
              <span data-hero-line className="block">
                Orchestrate every
              </span>
              <span data-hero-line className="block">
                critical path across
              </span>
              <span
                data-hero-line
                className="block text-[#0B0D10] dark:text-[#FFD400] underline decoration-[#FFD400] decoration-4 underline-offset-8"
              >
                global release trains.
              </span>
            </h1>

            <p
              data-hero-fade
              className="max-w-[54ch] text-sm sm:text-[15px] leading-relaxed text-[var(--ng-ink-muted)]"
            >
              PI-2026-Q4 governance across {teams.length} distributed engineering
              corridors and {sprints.length} sprints — live critical-path CPM,
              cycle-enforced dependency blast-radius tracing, and 5×5 ROAM risk
              triage.
            </p>

            {/* Action Row */}
            <div data-hero-fade className="flex flex-wrap items-center gap-3 pt-1">
              <MagneticButton
                id="hero-enter-btn"
                label="Enter Program Board"
                icon={<ArrowDownRight className="h-4 w-4" />}
                onClick={onEnterBoard}
                className="inline-flex items-center justify-center rounded-[5px] bg-[#090B10] px-5 py-3 text-xs font-semibold text-white hover:bg-[#1C2230] dark:bg-[#FFD400] dark:text-[#090B10] dark:hover:bg-[#F5C400] transition cursor-pointer"
              />

              <button
                type="button"
                onClick={onOpenGraph}
                className="inline-flex items-center gap-2 rounded-[5px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface-sub)] px-4 py-3 text-xs font-semibold text-[var(--ng-ink)] hover:border-[#FFD400] transition cursor-pointer"
              >
                <GitBranch className="h-3.5 w-3.5" />
                Inspect Dependency Graph
              </button>

              <button
                type="button"
                onClick={onCollapse}
                className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--ng-hairline)] px-3 py-3 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--ng-ink-muted)] hover:border-[var(--ng-hairline-strong)] hover:text-[var(--ng-ink)] transition cursor-pointer"
                title="Collapse overview hero"
              >
                <ChevronUp className="h-3.5 w-3.5" />
                Minimize
              </button>
            </div>
          </div>

          {/* Right: Interactive Live Orbital Dependency Constellation */}
          <div
            data-hero-orbit
            className="relative flex flex-col items-center justify-center rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)] p-4 sm:p-6"
          >
            <div className="w-full flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-wider text-[var(--ng-ink-muted)] mb-1">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-3 w-3 text-[#FFD400]" />
                Live Meridian Constellation
              </span>
            </div>

            <svg
              viewBox="0 0 400 400"
              className="w-full max-w-[360px] h-auto select-none"
              role="img"
              aria-label="Live distributed team dependency constellation"
            >
              {/* Concentric Hairline Rings */}
              <circle
                cx="200"
                cy="200"
                r="144"
                fill="none"
                stroke="currentColor"
                className="text-[var(--ng-hairline-strong)]"
                strokeWidth="1"
              />
              <circle
                cx="200"
                cy="200"
                r="102"
                fill="none"
                stroke="currentColor"
                className="text-[var(--ng-hairline)] orbit-spin"
                strokeWidth="1"
                strokeDasharray="4 6"
              />
              <circle
                cx="200"
                cy="200"
                r="58"
                fill="none"
                stroke="currentColor"
                className="text-[var(--ng-hairline)]"
                strokeWidth="1"
              />

              {/* Cross-Team Dependency Chords */}
              {teamChords.map((chord, idx) => {
                const isHighlighted =
                  hoveredTeamId === chord.from.team.id ||
                  hoveredTeamId === chord.to.team.id;
                const dimmed = hoveredTeamId !== null && !isHighlighted;
                return (
                  <path
                    key={`${chord.from.team.id}-${chord.to.team.id}-${idx}`}
                    d={`M ${chord.from.x} ${chord.from.y} Q 200 200 ${chord.to.x} ${chord.to.y}`}
                    fill="none"
                    stroke={
                      chord.breached
                        ? '#F43F5E'
                        : isHighlighted
                        ? '#FFD400'
                        : '#38BDF8'
                    }
                    strokeWidth={isHighlighted ? 2.2 : 1.25}
                    strokeDasharray={chord.breached || isHighlighted ? '5 4' : undefined}
                    className={
                      chord.breached || isHighlighted ? 'edge-flow' : undefined
                    }
                    opacity={dimmed ? 0.14 : isHighlighted ? 0.95 : 0.45}
                    style={{ transition: 'opacity 0.2s ease' }}
                  />
                );
              })}

              {/* Central Live Readout */}
              <g textAnchor="middle">
                <text
                  x="200"
                  y="194"
                  fill="currentColor"
                  className="text-[var(--ng-ink)] font-mono-tabular"
                  fontSize={focusedNode ? '13' : '18'}
                  fontWeight="700"
                >
                  {focusedNode
                    ? `${focusedNode.team.code} · ${focusedNode.metric?.loadPct ?? 0}%`
                    : `${telemetry.avgHandoffLagHours}h LAG`}
                </text>
                <text
                  x="200"
                  y="214"
                  fill="currentColor"
                  className="text-[var(--ng-ink-muted)] font-mono-tabular"
                  fontSize="10"
                >
                  {focusedNode
                    ? `UTC${
                        focusedNode.team.utc_offset >= 0
                          ? `+${focusedNode.team.utc_offset}`
                          : focusedNode.team.utc_offset
                      } · ${focusedNode.metric?.blockedCount ?? 0} BLK`
                    : `${telemetry.blockedCount} BLOCKED · ${graphAnalysis.criticalPathIds.length} CP`}
                </text>
              </g>

              {/* Team Orbital Nodes */}
              {teamNodes.map(({ team, x, y, metric }) => {
                const isHot = hoveredTeamId === team.id;
                const isOver = (metric?.loadPct ?? 0) > 100;
                return (
                  <g
                    key={team.id}
                    transform={`translate(${x}, ${y})`}
                    onMouseEnter={() => setHoveredTeamId(team.id)}
                    onMouseLeave={() => setHoveredTeamId(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      r={isHot ? 26 : 22}
                      fill="var(--ng-surface)"
                      stroke={
                        isHot
                          ? '#FFD400'
                          : isOver
                          ? '#F43F5E'
                          : team.color
                      }
                      strokeWidth={isHot ? 2.5 : 1.75}
                    />
                    <circle cx="0" cy="-7" r="3" fill={team.color} />
                    <text
                      x="0"
                      y="7"
                      textAnchor="middle"
                      fill="var(--ng-ink)"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {team.code}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </SpotlightPanel>

      {/* Seamless GPU Corridor Marquee Ticker */}
      <div className="marquee-wrap overflow-hidden border-t border-[var(--ng-hairline)] bg-[var(--ng-surface-sub)] py-2">
        <div className="marquee-track font-mono-tabular text-[11px] text-[var(--ng-ink-muted)]">
          {[0, 1].map((dup) => (
            <div key={dup} aria-hidden={dup === 1} className="flex items-center">
              {teams.map((t) => {
                const metric = telemetry.teamMetrics.find((m) => m.teamId === t.id);
                const load = metric?.loadPct ?? 0;
                return (
                  <span
                    key={`${dup}-${t.id}`}
                    className="inline-flex items-center gap-2 px-6 whitespace-nowrap"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: t.color }}
                    />
                    <strong className="text-[var(--ng-ink)]">{t.code}</strong>
                    <span>{t.region}</span>
                    <span
                      className={
                        load > 100
                          ? 'text-[var(--ng-critical)] font-bold'
                          : 'text-[var(--ng-ink)]'
                      }
                    >
                      {load}% LOAD
                    </span>
                    <span className="text-[var(--ng-hairline-strong)]">/</span>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
