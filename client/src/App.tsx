import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  ChevronRight,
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

type TabKey = 'board' | 'graph' | 'risks' | 'telemetry';

const ROLE_PRESETS: Record<UserRole, { label: string; actorName: string; hint: string }> = {
  RTE: {
    label: 'Release Train Engineer',
    actorName: 'Elena Vance',
    hint: 'PI orchestration, dependency escalation & critical path governance',
  },
  ENG_MANAGER: {
    label: 'Engineering Manager',
    actorName: 'Marcus Chen',
    hint: 'Cross-timezone capacity balancing, team load & risk ownership',
  },
  TECH_LEAD: {
    label: 'Tech Lead',
    actorName: 'Priya Nair',
    hint: 'API contracts, blocker resolution & blast-radius triage',
  },
  EXECUTIVE: {
    label: 'VP / Executive',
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
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [selectedGraphItemId, setSelectedGraphItemId] = useState<string | null>(
    null
  );
  const [blastRadius, setBlastRadius] = useState<BlastRadiusResult | null>(null);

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
    }, 3500);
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

  useEffect(() => {
    const es = new EventSource('/api/events');
    es.addEventListener('connected', () => setSseConnected(true));
    es.addEventListener('sync', () => {
      refreshData();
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F7F9] text-zinc-700 dark:bg-[#111215] dark:text-zinc-300">
        <div className="flex items-center gap-3 text-sm font-medium">
          <Activity className="h-5 w-5 animate-spin text-orange-600" />
          Loading NexusGrid Workspace...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F7F9] p-6 text-center dark:bg-[#111215]">
        <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
          {error ?? 'Workspace unavailable'}
        </p>
        <button
          onClick={refreshData}
          className="mt-3 rounded-md bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const navItems = [
    {
      id: 'board' as const,
      label: 'Program Board',
      icon: Kanban,
      badge: data.telemetry.blockedCount > 0 ? `${data.telemetry.blockedCount} blocked` : null,
      badgeTone: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
    },
    {
      id: 'graph' as const,
      label: 'Dependency Graph',
      icon: GitBranch,
      badge: data.telemetry.breachedSlaCount > 0 ? `${data.telemetry.breachedSlaCount} SLA` : null,
      badgeTone: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
    },
    {
      id: 'risks' as const,
      label: 'ROAM Risks',
      icon: ShieldAlert,
      badge: data.telemetry.highRiskCount > 0 ? `${data.telemetry.highRiskCount} high` : null,
      badgeTone: 'bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300',
    },
    {
      id: 'telemetry' as const,
      label: 'Executive Telemetry',
      icon: BarChart3,
      badge: `${data.telemetry.healthScore}%`,
      badgeTone: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    },
  ];

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Program Board';

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-zinc-900 dark:bg-[#111215] dark:text-zinc-100 flex">
      {/* Left Enterprise Workspace Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#16181D]">
        {/* Brand */}
        <div className="flex items-center gap-2.5 border-b border-zinc-200 px-4 py-3.5 dark:border-zinc-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-orange-600 text-white font-bold text-sm shadow-xs">
            NG
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-zinc-900 dark:text-white">
                NexusGrid
              </span>
              <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                Q4
              </span>
            </div>
            <div className="text-[11px] text-zinc-500 truncate">
              Agile Dependency Tracker
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div>
            <div className="px-2 mb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Workspace Views
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-orange-50 text-orange-700 border-l-2 border-orange-600 dark:bg-orange-500/10 dark:text-orange-400'
                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </span>
                    {item.badge && (
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${item.badgeTone}`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Filters & Role */}
          <div className="space-y-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Active Perspective
            </div>
            <div className="px-1 space-y-2">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Role
              </label>
              <div className="flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-700 dark:bg-zinc-900">
                <UserCheck className="h-3.5 w-3.5 text-orange-600 shrink-0" />
                <select
                  value={role}
                  onChange={(e) => {
                    const next = e.target.value as UserRole;
                    setRole(next);
                    if (next === 'EXECUTIVE') setActiveTab('telemetry');
                  }}
                  className="w-full bg-transparent text-xs font-medium text-zinc-800 dark:text-zinc-200 outline-none cursor-pointer"
                >
                  {Object.entries(ROLE_PRESETS).map(([k, v]) => (
                    <option key={k} value={k} className="bg-white dark:bg-zinc-900">
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[10px] text-zinc-500 leading-relaxed">
                Signed in as <strong className="text-zinc-700 dark:text-zinc-300">{ROLE_PRESETS[role].actorName}</strong>
              </p>
            </div>

            <div className="px-1 space-y-1.5">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Team Scope
              </label>
              <select
                value={teamFilter}
                onChange={(e) => setTeamFilter(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 outline-none cursor-pointer"
              >
                <option value="ALL">All 6 Distributed Teams</option>
                {data.teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.code})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Sidebar Footer: Theme Switcher + Audit + Reset */}
        <div className="border-t border-zinc-200 p-3 space-y-2.5 dark:border-zinc-800">
          <div
            role="group"
            aria-label="Theme switcher"
            className="grid grid-cols-2 rounded-md border border-zinc-200 bg-zinc-100 p-0.5 dark:border-zinc-700 dark:bg-zinc-900"
          >
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition cursor-pointer ${
                theme === 'light'
                  ? 'bg-white text-orange-600 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Light
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition cursor-pointer ${
                theme === 'dark'
                  ? 'bg-zinc-800 text-amber-300 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Dark
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setAuditOpen(true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <History className="h-3.5 w-3.5 text-orange-600" />
              Audit ({data.auditLogs.length})
            </button>
            <button
              onClick={async () => {
                const payload = await api.resetDemo(actor);
                setData(payload);
                setSelectedGraphItemId(null);
              }}
              title="Reset demo data"
              className="inline-flex items-center justify-center rounded-md border border-zinc-200 bg-white p-1.5 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Breadcrumb & Mobile Controls */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white/95 px-4 py-2.5 backdrop-blur-md dark:border-zinc-800 dark:bg-[#16181D]/95 sm:px-6">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-zinc-900 dark:text-white lg:hidden">
              NexusGrid
            </span>
            <span className="text-zinc-400 hidden lg:inline">PI-2026-Q4</span>
            <ChevronRight className="h-3.5 w-3.5 text-zinc-400 hidden lg:inline" />
            <span className="font-semibold text-zinc-900 dark:text-white">
              {activeLabel}
            </span>
            <span
              className={`ml-2 inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${
                sseConnected
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                  : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
              }`}
            >
              <Radio className="h-2.5 w-2.5" />
              {sseConnected ? 'LIVE SYNC' : 'CONNECTING'}
            </span>
          </div>

          {/* Mobile / Compact Nav + Always-accessible Theme Switch */}
          <div className="flex items-center gap-2">
            <div className="flex lg:hidden items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`rounded-md p-1.5 text-xs ${
                      activeTab === item.id
                        ? 'bg-orange-600 text-white'
                        : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
                    }`}
                    title={item.label}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className="lg:hidden inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-amber-300"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-3.5 w-3.5" /> Dark
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5" /> Light
                </>
              )}
            </button>

            <div className="hidden sm:flex items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>{ROLE_PRESETS[role].hint}</span>
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'board' && (
            <ProgramBoard
              teams={data.teams}
              sprints={data.sprints}
              workItems={data.workItems}
              dependencies={data.dependencies}
              graphAnalysis={data.graphAnalysis}
              telemetry={data.telemetry}
              selectedTeamFilter={teamFilter}
              onUpdateItem={async (id, patch) => {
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
        </main>
      </div>

      {/* Audit Drawer */}
      <AuditFeedDrawer
        open={auditOpen}
        logs={data.auditLogs}
        onClose={() => setAuditOpen(false)}
      />

      {/* Live Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-lg border border-zinc-200 bg-white px-4 py-3 text-xs text-zinc-800 shadow-xl dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100">
          <div className="font-bold text-orange-600 dark:text-orange-400">
            Real-Time Event
          </div>
          <div className="mt-0.5">{toast}</div>
        </div>
      )}
    </div>
  );
}

export default App;
