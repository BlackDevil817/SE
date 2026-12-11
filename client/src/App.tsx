import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';
import {
  Activity,
  BarChart3,
  GitBranch,
  History,
  Kanban,
  Moon,
  Radio,
  RotateCcw,
  ShieldAlert,
  Sun,
  UserCheck,
} from 'lucide-react';
import { api, type ActorContext } from './api';
import type {
  BlastRadiusResult,
  BootstrapPayload,
  UserRole,
} from './types';
import { ProgramBoard } from './components/ProgramBoard';
import { DependencyGraph } from './components/DependencyGraph';
import { RoamRiskRegister } from './components/RoamRiskRegister';
import { ExecutiveTelemetry } from './components/ExecutiveTelemetry';
import { AuditFeedDrawer } from './components/AuditFeedDrawer';
import { HeroStage } from './components/HeroStage';
import {
  animatePanelEnter,
  moveTabIndicator,
  prefersReducedMotion,
} from './motion/gsapPrimitives';

type TabKey = 'board' | 'graph' | 'risks' | 'telemetry';

const TAB_ORDER: TabKey[] = ['board', 'graph', 'risks', 'telemetry'];

const ROLE_PRESETS: Record<
  UserRole,
  { label: string; shortLabel: string; actorName: string; hint: string }
> = {
  RTE: {
    label: 'Release Train Engineer',
    shortLabel: 'RTE',
    actorName: 'Elena Vance',
    hint: 'PI orchestration, dependency escalation & critical path governance',
  },
  ENG_MANAGER: {
    label: 'Engineering Manager',
    shortLabel: 'ENG MGR',
    actorName: 'Marcus Chen',
    hint: 'Cross-timezone capacity balancing, team load & risk ownership',
  },
  TECH_LEAD: {
    label: 'Tech Lead',
    shortLabel: 'TECH LEAD',
    actorName: 'Priya Nair',
    hint: 'API contracts, blocker resolution & blast-radius triage',
  },
  EXECUTIVE: {
    label: 'VP / Executive',
    shortLabel: 'EXEC',
    actorName: 'Devon Brooks',
    hint: 'Portfolio health index, SLA compliance & bottleneck telemetry',
  },
};

export function App() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('board');
  const [role, setRole] = useState<UserRole>('RTE');
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [auditOpen, setAuditOpen] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('nexusgrid-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark';
  });
  const [heroOpen, setHeroOpen] = useState<boolean>(() => {
    const saved = localStorage.getItem('nexusgrid-hero-open');
    return saved !== 'false';
  });

  const workspaceRef = useRef<HTMLElement>(null);

  useEffect(() => {
    localStorage.setItem('nexusgrid-hero-open', String(heroOpen));
  }, [heroOpen]);

  const scrollToWorkspace = useCallback(() => {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const [selectedGraphItemId, setSelectedGraphItemId] = useState<string | null>(
    null
  );
  const [blastRadius, setBlastRadius] = useState<BlastRadiusResult | null>(null);

  const tabListRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const tabButtonRefs = useRef<Record<TabKey, HTMLButtonElement | null>>({
    board: null,
    graph: null,
    risks: null,
    telemetry: null,
  });
  const panelRef = useRef<HTMLDivElement>(null);
  const prevTabRef = useRef<TabKey>('board');
  const toastRef = useRef<HTMLDivElement>(null);
  const toastBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('nexusgrid-theme', theme);
  }, [theme]);

  const actor: ActorContext = {
    name: ROLE_PRESETS[role].actorName,
    role,
  };

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3800);
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const payload = await api.bootstrap();
      setData(payload);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workspace');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const sseSyncTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const es = new EventSource('/api/events');
    es.addEventListener('connected', () => setSseConnected(true));
    es.addEventListener('sync', () => {
      if (sseSyncTimerRef.current) {
        window.clearTimeout(sseSyncTimerRef.current);
      }
      sseSyncTimerRef.current = window.setTimeout(() => {
        refreshData();
      }, 180);
    });
    es.addEventListener('audit', (evt) => {
      try {
        const log = JSON.parse((evt as MessageEvent).data);
        showToast(`${log.actor_name}: ${log.summary}`);
      } catch {
        // ignore parse error
      }
    });
    es.onerror = () => setSseConnected(false);
    return () => {
      if (sseSyncTimerRef.current) {
        window.clearTimeout(sseSyncTimerRef.current);
      }
      es.close();
    };
  }, [refreshData, showToast]);

  useEffect(() => {
    if (!selectedGraphItemId) {
      setBlastRadius(null);
      return;
    }
    api
      .getBlastRadius(selectedGraphItemId)
      .then(setBlastRadius)
      .catch(() => setBlastRadius(null));
  }, [selectedGraphItemId, data?.dependencies]);

  // Sliding GSAP tab indicator
  useLayoutEffect(() => {
    const indicator = indicatorRef.current;
    const activeBtn = tabButtonRefs.current[activeTab];
    if (!indicator || !activeBtn) return;

    const isInitial = prevTabRef.current === activeTab;
    const tl = moveTabIndicator(indicator, activeBtn, isInitial);

    const onResize = () => {
      if (tabButtonRefs.current[activeTab] && indicatorRef.current) {
        moveTabIndicator(indicatorRef.current, tabButtonRefs.current[activeTab]!, true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      tl.kill();
    };
  }, [activeTab, loading]);

  // Directional GSAP panel swap on tab switch
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const prevIdx = TAB_ORDER.indexOf(prevTabRef.current);
    const nextIdx = TAB_ORDER.indexOf(activeTab);
    const dir: 1 | -1 | 0 =
      prevTabRef.current === activeTab ? 0 : nextIdx > prevIdx ? 1 : -1;
    prevTabRef.current = activeTab;
    const tween = animatePanelEnter(panel, dir);
    return () => {
      tween?.kill();
    };
  }, [activeTab]);

  // Live toast entrance + progress bar countdown
  useLayoutEffect(() => {
    if (!toast || !toastRef.current || prefersReducedMotion()) return;
    const tl = gsap.timeline();
    tl.fromTo(
      toastRef.current,
      { opacity: 0, y: 20, scale: 0.95 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.34,
        ease: 'back.out(1.4)',
        clearProps: 'transform,opacity',
      }
    );
    if (toastBarRef.current) {
      tl.fromTo(
        toastBarRef.current,
        { scaleX: 1, transformOrigin: '0% 50%' },
        { scaleX: 0, duration: 3.7, ease: 'none' },
        0
      );
    }
    return () => {
      tl.kill();
    };
  }, [toast]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--ng-ground)] text-[var(--ng-ink)]">
        <div className="flex items-center gap-3 rounded-[6px] border border-[var(--ng-hairline)] bg-[var(--ng-surface)] px-5 py-3.5 text-sm font-medium">
          <Activity className="h-4 w-4 animate-spin text-[var(--ng-accent)]" />
          <span className="font-mono-tabular text-xs uppercase tracking-wider">
            Initializing NexusGrid PI-2026-Q4...
          </span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--ng-ground)] p-6 text-center">
        <div className="max-w-md rounded-[6px] border border-[var(--ng-hairline-strong)] bg-[var(--ng-surface)] p-6">
          <p className="text-sm font-semibold text-[var(--ng-critical)]">
            {error ?? 'Workspace unavailable'}
          </p>
          <p className="mt-1.5 text-xs text-[var(--ng-ink-muted)]">
            Verify the API server is running on port 4000 and retry.
          </p>
          <button
            onClick={refreshData}
            className="mt-4 rounded-[4px] bg-[#0B0D10] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1C2127] dark:bg-[#FFD400] dark:text-[#0B0D10] dark:hover:bg-[#F5C400] cursor-pointer transition"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const navItems = [
    {
      id: 'board' as const,
      label: 'Program Board',
      shortLabel: 'Board',
      icon: Kanban,
      badge: data.telemetry.blockedCount > 0 ? `${data.telemetry.blockedCount}` : null,
      badgeAlert: data.telemetry.blockedCount > 0,
    },
    {
      id: 'graph' as const,
      label: 'Dependency Graph',
      shortLabel: 'Graph',
      icon: GitBranch,
      badge:
        data.telemetry.breachedSlaCount > 0
          ? `${data.telemetry.breachedSlaCount}`
          : null,
      badgeAlert: data.telemetry.breachedSlaCount > 0,
    },
    {
      id: 'risks' as const,
      label: 'ROAM Risks',
      shortLabel: 'ROAM',
      icon: ShieldAlert,
      badge: data.telemetry.highRiskCount > 0 ? `${data.telemetry.highRiskCount}` : null,
      badgeAlert: false,
    },
    {
      id: 'telemetry' as const,
      label: 'Telemetry',
      shortLabel: 'Health',
      icon: BarChart3,
      badge: `${data.telemetry.healthScore}%`,
      badgeAlert: false,
    },
  ];

  return (
    <div className="min-h-screen text-[var(--ng-ink)] flex flex-col">
      {/* Committed Nocturnal Command Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--ng-header-border)] bg-[var(--ng-header)] text-[#F3F4F6]">
        <div className="mx-auto flex max-w-[1560px] flex-wrap xl:flex-nowrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          {/* Brand + Primary Tabs */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#FFD400] font-mono-tabular text-xs font-bold text-[#090B10]">
                NG
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-bold tracking-tight text-white">
                  NexusGrid
                </span>
                <span className="hidden 2xl:inline font-mono-tabular text-[10px] uppercase tracking-wider text-[#8892A4]">
                  PI-2026-Q4
                </span>
              </div>
            </div>

            {/* Primary Tabs with GSAP Sliding Indicator */}
            <nav
              ref={tabListRef}
              role="tablist"
              aria-label="Workspace Views"
              className="relative hidden lg:flex items-center gap-0.5 pl-2 shrink-0"
            >
              <span
                ref={indicatorRef}
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-[#FFD400] opacity-0"
              />
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      tabButtonRefs.current[item.id] = el;
                    }}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(item.id)}
                    className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-[4px] px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'text-white'
                        : 'text-[#8892A4] hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                    {item.badge && (
                      <span
                        className={`rounded-[3px] px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold leading-none ${
                          item.badgeAlert
                            ? 'bg-[#FFD400] text-[#090B10]'
                            : 'bg-white/10 text-[#D1D5DB]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right Controls: Live Sync, Role, Team Filter, Theme, Audit, Reset */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* SSE Sync Beacon */}
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-1 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider ${
                sseConnected
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-white/10 bg-white/5 text-[#8892A4]'
              }`}
              title={
                sseConnected
                  ? 'Server-Sent Events connected'
                  : 'Connecting to live stream'
              }
            >
              <Radio
                className={`h-2.5 w-2.5 ${sseConnected ? 'live-pulse' : ''}`}
              />
              {sseConnected ? 'LIVE' : 'SYNC'}
            </span>

            {/* Role Selector */}
            <label className="hidden sm:flex items-center gap-1.5 rounded-[4px] border border-[#232A3B] bg-[#121620] px-2 py-1 text-xs text-[#E5E7EB] hover:border-[#38BDF8]/50 transition-colors">
              <UserCheck className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
              <span className="sr-only">Active Role</span>
              <select
                aria-label="Active Role"
                value={role}
                onChange={(e) => {
                  const next = e.target.value as UserRole;
                  setRole(next);
                  if (next === 'EXECUTIVE') setActiveTab('telemetry');
                }}
                className="bg-transparent text-xs font-medium text-white outline-none cursor-pointer max-w-[155px]"
              >
                {Object.entries(ROLE_PRESETS).map(([k, v]) => (
                  <option key={k} value={k} className="bg-[#121620] text-white">
                    {v.shortLabel} · {v.actorName}
                  </option>
                ))}
              </select>
            </label>

            {/* Team Scope Filter */}
            <select
              aria-label="Team Scope"
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="hidden md:block rounded-[4px] border border-[#232A3B] bg-[#121620] px-2 py-1 text-xs font-medium text-[#E5E7EB] hover:border-[#38BDF8]/50 transition-colors outline-none cursor-pointer max-w-[140px]"
            >
              <option value="ALL" className="bg-[#121620] text-white">
                All 6 Teams
              </option>
              {data.teams.map((t) => (
                <option key={t.id} value={t.id} className="bg-[#121620] text-white">
                  {t.code} · {t.name}
                </option>
              ))}
            </select>

            {/* Theme Switcher */}
            <div
              role="group"
              aria-label="Theme switcher"
              className="inline-flex items-center rounded-[4px] border border-[#232A3B] bg-[#121620] p-0.5"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-label="Light theme"
                title="Light platinum mode"
                className={`flex items-center gap-1 rounded-[3px] px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  theme === 'light'
                    ? 'bg-[#EDF0F5] text-[#090B10]'
                    : 'text-[#8892A4] hover:text-white'
                }`}
              >
                <Sun className="h-3 w-3" />
                <span className="hidden 2xl:inline">Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-label="Dark theme"
                title="Dark obsidian mode"
                className={`flex items-center gap-1 rounded-[3px] px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-[#FFD400] text-[#090B10]'
                    : 'text-[#8892A4] hover:text-white'
                }`}
              >
                <Moon className="h-3 w-3" />
                <span className="hidden 2xl:inline">Dark</span>
              </button>
            </div>

            {/* Hero Toggle */}
            <button
              type="button"
              onClick={() => setHeroOpen((v) => !v)}
              title={heroOpen ? 'Hide overview hero' : 'Show overview hero'}
              className={`hidden sm:inline-flex items-center rounded-[4px] border px-2 py-1 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider transition cursor-pointer ${
                heroOpen
                  ? 'border-[#FFD400]/60 bg-[#FFD400]/15 text-[#FFD400]'
                  : 'border-[#232A3B] bg-[#121620] text-[#8892A4] hover:text-white'
              }`}
            >
              Hero
            </button>

            {/* Audit Log Button */}
            <button
              onClick={() => setAuditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#232A3B] bg-[#121620] px-2.5 py-1 text-xs font-medium text-[#E5E7EB] hover:border-[#38BDF8]/50 hover:text-white transition cursor-pointer"
            >
              <History className="h-3.5 w-3.5 text-[#FFD400]" />
              <span>Audit</span>
              <span className="font-mono-tabular text-[11px] text-[#8892A4]">
                {data.auditLogs.length}
              </span>
            </button>

            {/* Reset Demo Action */}
            <button
              onClick={async () => {
                const payload = await api.resetDemo(actor);
                setData(payload);
                setSelectedGraphItemId(null);
              }}
              title="Reset demo dataset"
              aria-label="Reset demo dataset"
              className="inline-flex items-center justify-center rounded-[4px] border border-[#2D3548] bg-[#121620] p-1.5 text-[#D1D5DB] hover:border-rose-500/60 hover:text-rose-300 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation & Filters */}
        <div className="flex lg:hidden flex-col gap-2 border-t border-[#1C2230] px-3 py-2 sm:px-6">
          <div className="grid grid-cols-4 sm:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-[4px] px-1.5 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#FFD400] text-[#090B10]'
                      : 'text-[#8892A4] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 hidden sm:inline" />
                  <span className="sm:hidden">{item.shortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                  {item.badge && (
                    <span
                      className={`rounded-[3px] px-1 py-0.5 font-mono-tabular text-[9px] font-bold leading-none ${
                        active
                          ? 'bg-[#090B10]/15 text-[#090B10]'
                          : item.badgeAlert
                          ? 'bg-[#FFD400] text-[#090B10]'
                          : 'bg-white/10 text-[#D1D5DB]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex sm:hidden items-center gap-2">
            <select
              aria-label="Active Role Mobile"
              value={role}
              onChange={(e) => {
                const next = e.target.value as UserRole;
                setRole(next);
                if (next === 'EXECUTIVE') setActiveTab('telemetry');
              }}
              className="flex-1 rounded-[4px] border border-[#232A3B] bg-[#121620] px-2 py-1 text-xs text-white outline-none"
            >
              {Object.entries(ROLE_PRESETS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.shortLabel} · {v.actorName}
                </option>
              ))}
            </select>
            <select
              aria-label="Team Scope Mobile"
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="flex-1 rounded-[4px] border border-[#232A3B] bg-[#121620] px-2 py-1 text-xs text-white outline-none"
            >
              <option value="ALL">All Teams</option>
              {data.teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Awwwards Opening Hero Stage (shown on Program Board when expanded) */}
      {heroOpen && activeTab === 'board' && (
        <HeroStage
          teams={data.teams}
          sprints={data.sprints}
          workItems={data.workItems}
          dependencies={data.dependencies}
          telemetry={data.telemetry}
          graphAnalysis={data.graphAnalysis}
          onEnterBoard={scrollToWorkspace}
          onOpenGraph={() => {
            setActiveTab('graph');
            setTimeout(scrollToWorkspace, 50);
          }}
          onCollapse={() => setHeroOpen(false)}
        />
      )}

      {/* Main Workspace Canvas */}
      <main
        id="workspace-stage"
        ref={workspaceRef}
        className="flex-1 w-full max-w-[1560px] mx-auto px-4 py-6 sm:px-6 lg:px-8"
      >
        <div ref={panelRef}>
          {activeTab === 'board' && (
            <ProgramBoard
              teams={data.teams}
              sprints={data.sprints}
              workItems={data.workItems}
              dependencies={data.dependencies}
              graphAnalysis={data.graphAnalysis}
              telemetry={data.telemetry}
              selectedTeamFilter={teamFilter}
              headingAs={heroOpen ? 'h2' : 'h1'}
              onUpdateItem={async (id, patch) => {
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        workItems: prev.workItems.map((wi) =>
                          wi.id === id ? { ...wi, ...patch } : wi
                        ),
                      }
                    : prev
                );
                await api.updateWorkItem(id, patch, actor);
                await refreshData();
              }}
              onCreateItem={async (item) => {
                await api.createWorkItem(item, actor);
                await refreshData();
              }}
              onSelectItemForGraph={(itemId) => {
                setSelectedGraphItemId(itemId);
                setActiveTab('graph');
              }}
            />
          )}

          {activeTab === 'graph' && (
            <DependencyGraph
              teams={data.teams}
              sprints={data.sprints}
              workItems={data.workItems}
              dependencies={data.dependencies}
              graphAnalysis={data.graphAnalysis}
              selectedItemId={selectedGraphItemId}
              blastRadius={blastRadius}
              isDark={theme === 'dark'}
              onSelectItem={setSelectedGraphItemId}
              onCreateDependency={async (dep) => {
                await api.createDependency(dep, actor);
                await refreshData();
              }}
              onUpdateDependency={async (id, patch) => {
                await api.updateDependency(id, patch, actor);
                await refreshData();
              }}
              onDeleteDependency={async (id) => {
                await api.deleteDependency(id, actor);
                await refreshData();
              }}
            />
          )}

          {activeTab === 'risks' && (
            <RoamRiskRegister
              teams={data.teams}
              workItems={data.workItems}
              risks={data.risks}
              onCreateRisk={async (risk) => {
                await api.createRisk(risk, actor);
                await refreshData();
              }}
              onUpdateRisk={async (id, patch) => {
                await api.updateRisk(id, patch, actor);
                await refreshData();
              }}
              onDeleteRisk={async (id) => {
                await api.deleteRisk(id, actor);
                await refreshData();
              }}
            />
          )}

          {activeTab === 'telemetry' && (
            <ExecutiveTelemetry
              telemetry={data.telemetry}
              graphAnalysis={data.graphAnalysis}
              teams={data.teams}
            />
          )}
        </div>
      </main>

      {/* Audit Drawer */}
      <AuditFeedDrawer
        open={auditOpen}
        logs={data.auditLogs}
        onClose={() => setAuditOpen(false)}
      />

      {/* Live Gate-Board Toast Notification */}
      {toast && (
        <div
          ref={toastRef}
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 w-80 overflow-hidden rounded-[6px] border border-[var(--ng-hairline-strong)] bg-[#090B10] text-xs text-[#F3F4F6] shadow-2xl dark:border-[#2D3548] dark:bg-[#13161F]"
        >
          <div className="px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-block rounded-[3px] bg-[#FFD400] px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#090B10]">
                Gate Event
              </span>
              <span className="font-mono-tabular text-[10px] text-[#38BDF8]">
                SSE LIVE
              </span>
            </div>
            <div className="mt-1.5 leading-relaxed text-[#E5E7EB]">{toast}</div>
          </div>
          <div
            ref={toastBarRef}
            className="h-[2px] w-full bg-[#FFD400]"
          />
        </div>
      )}
    </div>
  );
}

export default App;
