import type {
  BlastRadiusResult,
  CriticalPathNode,
  Dependency,
  GraphAnalysis,
  Risk,
  Team,
  WorkItem,
} from './types.js';

/**
 * Checks whether adding an edge sourceId -> targetId would introduce a cycle.
 * An edge source -> target creates a cycle iff source is already reachable from target.
 */
export function wouldCreateCycle(
  dependencies: Pick<Dependency, 'source_item_id' | 'target_item_id' | 'status'>[],
  sourceId: string,
  targetId: string
): boolean {
  if (sourceId === targetId) return true;

  const adj = new Map<string, string[]>();
  for (const dep of dependencies) {
    if (dep.status === 'RESOLVED') continue;
    const list = adj.get(dep.source_item_id) ?? [];
    list.push(dep.target_item_id);
    adj.set(dep.source_item_id, list);
  }

  const visited = new Set<string>();
  const stack = [targetId];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (curr === sourceId) return true;
    if (visited.has(curr)) continue;
    visited.add(curr);
    for (const next of adj.get(curr) ?? []) {
      if (!visited.has(next)) {
        stack.push(next);
      }
    }
  }
  return false;
}

/**
 * Detects cycles in the active dependency graph using 3-color DFS.
 */
export function detectCycles(
  items: Pick<WorkItem, 'id'>[],
  dependencies: Pick<Dependency, 'source_item_id' | 'target_item_id' | 'status'>[]
): string[][] {
  const adj = new Map<string, string[]>();
  for (const item of items) adj.set(item.id, []);
  for (const dep of dependencies) {
    if (dep.status === 'RESOLVED') continue;
    const list = adj.get(dep.source_item_id) ?? [];
    list.push(dep.target_item_id);
    adj.set(dep.source_item_id, list);
  }

  const WHITE = 0;
  const GRAY = 1;
  const BLACK = 2;
  const color = new Map<string, number>();
  const parentStack: string[] = [];
  const cycles: string[][] = [];

  function dfs(u: string): void {
    color.set(u, GRAY);
    parentStack.push(u);

    for (const v of adj.get(u) ?? []) {
      const c = color.get(v) ?? WHITE;
      if (c === GRAY) {
        const idx = parentStack.indexOf(v);
        if (idx !== -1) {
          cycles.push([...parentStack.slice(idx), v]);
        }
      } else if (c === WHITE) {
        dfs(v);
      }
    }

    parentStack.pop();
    color.set(u, BLACK);
  }

  for (const item of items) {
    if ((color.get(item.id) ?? WHITE) === WHITE) {
      dfs(item.id);
    }
  }

  return cycles;
}

/**
 * Computes Critical Path Method (CPM) metrics over the dependency DAG.
 * Node weight: story_points * 8 hours (1 story point = 1 dev-day = 8h; 0 for DONE items).
 * Edge weight: dependency lag_hours (cross-timezone handoff delay).
 */
export function computeCriticalPath(
  items: WorkItem[],
  dependencies: Dependency[]
): GraphAnalysis {
  const cycles = detectCycles(items, dependencies);
  const hasCycles = cycles.length > 0;

  const itemMap = new Map<string, WorkItem>(items.map((i) => [i.id, i]));
  const adj = new Map<string, { target: string; lag: number }[]>();
  const revAdj = new Map<string, { source: string; lag: number }[]>();
  const inDegree = new Map<string, number>();

  for (const item of items) {
    adj.set(item.id, []);
    revAdj.set(item.id, []);
    inDegree.set(item.id, 0);
  }

  for (const dep of dependencies) {
    if (dep.status === 'RESOLVED') continue;
    if (!itemMap.has(dep.source_item_id) || !itemMap.has(dep.target_item_id)) {
      continue;
    }
    adj.get(dep.source_item_id)!.push({
      target: dep.target_item_id,
      lag: dep.lag_hours,
    });
    revAdj.get(dep.target_item_id)!.push({
      source: dep.source_item_id,
      lag: dep.lag_hours,
    });
    inDegree.set(
      dep.target_item_id,
      (inDegree.get(dep.target_item_id) ?? 0) + 1
    );
  }

  const durationOf = (item: WorkItem): number =>
    item.status === 'DONE' ? 0 : Math.max(4, item.story_points * 8);

  if (hasCycles) {
    const emptyNodes: Record<string, CriticalPathNode> = {};
    for (const item of items) {
      const dur = durationOf(item);
      emptyNodes[item.id] = {
        itemId: item.id,
        earliestStart: 0,
        earliestFinish: dur,
        latestStart: 0,
        latestFinish: dur,
        slack: 0,
        isCritical: false,
      };
    }
    return {
      hasCycles: true,
      cycles,
      criticalPathIds: [],
      totalCriticalDurationHours: 0,
      nodes: emptyNodes,
    };
  }

  // Kahn's topological sort
  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const topoOrder: string[] = [];
  while (queue.length > 0) {
    const u = queue.shift()!;
    topoOrder.push(u);
    for (const edge of adj.get(u) ?? []) {
      const nextDeg = (inDegree.get(edge.target) ?? 0) - 1;
      inDegree.set(edge.target, nextDeg);
      if (nextDeg === 0) queue.push(edge.target);
    }
  }

  // Forward pass
  const es = new Map<string, number>();
  const ef = new Map<string, number>();
  for (const u of topoOrder) {
    const preds = revAdj.get(u) ?? [];
    let start = 0;
    for (const p of preds) {
      start = Math.max(start, (ef.get(p.source) ?? 0) + p.lag);
    }
    const dur = durationOf(itemMap.get(u)!);
    es.set(u, start);
    ef.set(u, start + dur);
  }

  let projectDuration = 0;
  for (const val of ef.values()) {
    projectDuration = Math.max(projectDuration, val);
  }

  // Backward pass
  const ls = new Map<string, number>();
  const lf = new Map<string, number>();
  for (let i = topoOrder.length - 1; i >= 0; i--) {
    const u = topoOrder[i];
    const succs = adj.get(u) ?? [];
    let finish = projectDuration;
    if (succs.length > 0) {
      finish = Infinity;
      for (const s of succs) {
        finish = Math.min(finish, (ls.get(s.target) ?? projectDuration) - s.lag);
      }
    }
    const dur = durationOf(itemMap.get(u)!);
    lf.set(u, finish);
    ls.set(u, finish - dur);
  }

  const nodes: Record<string, CriticalPathNode> = {};
  const criticalPathIds: string[] = [];

  for (const u of topoOrder) {
    const earliestStart = es.get(u) ?? 0;
    const earliestFinish = ef.get(u) ?? 0;
    const latestStart = ls.get(u) ?? 0;
    const latestFinish = lf.get(u) ?? 0;
    const slack = Math.max(0, latestStart - earliestStart);
    const hasDependency =
      (adj.get(u)?.length ?? 0) > 0 || (revAdj.get(u)?.length ?? 0) > 0;
    const isCritical =
      projectDuration > 0 && slack === 0 && (hasDependency || earliestFinish === projectDuration);

    if (isCritical) {
      criticalPathIds.push(u);
    }
    nodes[u] = {
      itemId: u,
      earliestStart,
      earliestFinish,
      latestStart,
      latestFinish,
      slack,
      isCritical,
    };
  }

  return {
    hasCycles: false,
    cycles: [],
    criticalPathIds,
    totalCriticalDurationHours: projectDuration,
    nodes,
  };
}

/**
 * Computes downstream blast radius if `rootItemId` slips or is blocked.
 */
export function computeBlastRadius(
  rootItemId: string,
  items: WorkItem[],
  dependencies: Dependency[]
): BlastRadiusResult {
  const itemMap = new Map(items.map((i) => [i.id, i]));
  const adj = new Map<string, string[]>();
  for (const dep of dependencies) {
    if (dep.status === 'RESOLVED') continue;
    const list = adj.get(dep.source_item_id) ?? [];
    list.push(dep.target_item_id);
    adj.set(dep.source_item_id, list);
  }

  const visited = new Set<string>([rootItemId]);
  const queue: { id: string; depth: number }[] = [{ id: rootItemId, depth: 0 }];
  const impactedItemIds: string[] = [];
  const impactedTeams = new Set<string>();
  let totalPointsAtRisk = itemMap.get(rootItemId)?.story_points ?? 0;
  let maxDepth = 0;

  const rootItem = itemMap.get(rootItemId);
  if (rootItem) impactedTeams.add(rootItem.team_id);

  while (queue.length > 0) {
    const { id, depth } = queue.shift()!;
    for (const nextId of adj.get(id) ?? []) {
      if (visited.has(nextId)) continue;
      visited.add(nextId);
      const nextDepth = depth + 1;
      maxDepth = Math.max(maxDepth, nextDepth);
      impactedItemIds.push(nextId);
      const item = itemMap.get(nextId);
      if (item) {
        impactedTeams.add(item.team_id);
        totalPointsAtRisk += item.story_points;
      }
      queue.push({ id: nextId, depth: nextDepth });
    }
  }

  return {
    rootItemId,
    impactedItemIds,
    impactedTeamIds: Array.from(impactedTeams),
    totalPointsAtRisk,
    maxDepth,
  };
}

/**
 * Computes executive program health telemetry and cross-team bottleneck metrics.
 */
export function computeExecutiveTelemetry(
  teams: Team[],
  items: WorkItem[],
  dependencies: Dependency[],
  risks: Risk[]
) {
  const activeItems = items.filter((i) => i.status !== 'DONE');
  const blockedItems = items.filter((i) => i.status === 'BLOCKED');
  const breachedDeps = dependencies.filter((d) => d.status === 'BREACHED');
  const atRiskDeps = dependencies.filter((d) => d.status === 'AT_RISK');
  const highRisks = risks.filter(
    (r) => r.roam_status !== 'RESOLVED' && r.probability * r.impact >= 12
  );

  // Team capacity & load
  const teamMetrics = teams.map((team) => {
    const teamItems = activeItems.filter((i) => i.team_id === team.id);
    const assignedPoints = teamItems.reduce((s, i) => s + i.story_points, 0);
    const blockedCount = teamItems.filter((i) => i.status === 'BLOCKED').length;
    const loadPct =
      team.capacity_points > 0
        ? Math.round((assignedPoints / team.capacity_points) * 100)
        : 0;
    return {
      teamId: team.id,
      teamName: team.name,
      code: team.code,
      region: team.region,
      timezone: team.timezone,
      color: team.color,
      capacityPoints: team.capacity_points,
      assignedPoints,
      loadPct,
      blockedCount,
      itemCount: teamItems.length,
    };
  });

  // Bottleneck leaderboard: how many active cross-team dependencies each team is blocking
  const itemTeam = new Map(items.map((i) => [i.id, i.team_id]));
  const blockingCounts = new Map<string, number>();
  const crossTeamDepCount = dependencies.filter((d) => {
    if (d.status === 'RESOLVED') return false;
    const srcTeam = itemTeam.get(d.source_item_id);
    const tgtTeam = itemTeam.get(d.target_item_id);
    if (srcTeam && tgtTeam && srcTeam !== tgtTeam) {
      blockingCounts.set(srcTeam, (blockingCounts.get(srcTeam) ?? 0) + 1);
      return true;
    }
    return false;
  }).length;

  const bottlenecks = teams
    .map((t) => ({
      teamId: t.id,
      teamName: t.name,
      code: t.code,
      color: t.color,
      outgoingBlocks: blockingCounts.get(t.id) ?? 0,
    }))
    .sort((a, b) => b.outgoingBlocks - a.outgoingBlocks);

  const avgHandoffLag =
    dependencies.length > 0
      ? Math.round(
          (dependencies.reduce((s, d) => s + d.lag_hours, 0) /
            dependencies.length) *
            10
        ) / 10
      : 0;

  // Health score: start at 100, deduct for blocked items, SLA breaches, high risks, overloaded teams
  const overloadedTeams = teamMetrics.filter((t) => t.loadPct > 100).length;
  const rawScore =
    100 -
    blockedItems.length * 6 -
    breachedDeps.length * 8 -
    atRiskDeps.length * 3 -
    highRisks.length * 4 -
    overloadedTeams * 5;
  const healthScore = Math.max(12, Math.min(100, rawScore));

  return {
    healthScore,
    totalItems: items.length,
    activeItemsCount: activeItems.length,
    blockedCount: blockedItems.length,
    crossTeamDepCount,
    breachedSlaCount: breachedDeps.length,
    atRiskSlaCount: atRiskDeps.length,
    highRiskCount: highRisks.length,
    avgHandoffLagHours: avgHandoffLag,
    teamMetrics,
    bottlenecks,
  };
}
