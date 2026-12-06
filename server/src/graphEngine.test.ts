import { describe, expect, it } from 'vitest';
import {
  computeBlastRadius,
  computeCriticalPath,
  detectCycles,
  wouldCreateCycle,
} from './graphEngine.js';
import type { Dependency, WorkItem } from './types.js';

function makeItem(id: string, teamId: string, points: number, status: WorkItem['status'] = 'IN_PROGRESS'): WorkItem {
  return {
    id,
    key: id.toUpperCase(),
    title: id,
    description: '',
    type: 'STORY',
    status,
    priority: 'HIGH',
    story_points: points,
    team_id: teamId,
    sprint_id: 'sp-1',
    owner_name: 'Tester',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
  };
}

function makeDep(
  id: string,
  src: string,
  tgt: string,
  lag = 0,
  status: Dependency['status'] = 'HEALTHY'
): Dependency {
  return {
    id,
    source_item_id: src,
    target_item_id: tgt,
    type: 'BLOCKS',
    status,
    sla_hours: 24,
    lag_hours: lag,
    notes: '',
    created_at: '2026-11-01T00:00:00Z',
  };
}

describe('graphEngine', () => {
  it('detects cycles and prevents circular dependencies', () => {
    const items = [makeItem('a', 't1', 3), makeItem('b', 't2', 3), makeItem('c', 't3', 3)];
    const deps = [makeDep('d1', 'a', 'b'), makeDep('d2', 'b', 'c')];

    expect(wouldCreateCycle(deps, 'c', 'a')).toBe(true);
    expect(wouldCreateCycle(deps, 'a', 'c')).toBe(false);
    expect(detectCycles(items, deps)).toEqual([]);

    const cyclicDeps = [...deps, makeDep('d3', 'c', 'a')];
    expect(detectCycles(items, cyclicDeps).length).toBe(1);
  });

  it('computes critical path with handoff lag', () => {
    const items = [
      makeItem('a', 't1', 5), // 40h
      makeItem('b', 't2', 3), // 24h
      makeItem('c', 't3', 8), // 64h
      makeItem('d', 't4', 2), // 16h
    ];
    // Path 1: a -> c -> d = 40 + 8(lag) + 64 + 0 + 16 = 128h
    // Path 2: b -> d = 24 + 0 + 16 = 40h
    const deps = [
      makeDep('d1', 'a', 'c', 8),
      makeDep('d2', 'c', 'd', 0),
      makeDep('d3', 'b', 'd', 0),
    ];

    const result = computeCriticalPath(items, deps);
    expect(result.hasCycles).toBe(false);
    expect(result.totalCriticalDurationHours).toBe(128);
    expect(result.criticalPathIds).toEqual(['a', 'c', 'd']);
    expect(result.nodes['b'].slack).toBeGreaterThan(0);
    expect(result.nodes['c'].isCritical).toBe(true);
  });

  it('computes downstream blast radius across teams', () => {
    const items = [
      makeItem('a', 't1', 5),
      makeItem('b', 't2', 8),
      makeItem('c', 't3', 3),
      makeItem('d', 't2', 5),
    ];
    const deps = [
      makeDep('d1', 'a', 'b'),
      makeDep('d2', 'b', 'c'),
      makeDep('d3', 'a', 'd'),
    ];

    const blast = computeBlastRadius('a', items, deps);
    expect(blast.impactedItemIds.sort()).toEqual(['b', 'c', 'd']);
    expect(blast.impactedTeamIds.sort()).toEqual(['t1', 't2', 't3']);
    expect(blast.totalPointsAtRisk).toBe(21);
    expect(blast.maxDepth).toBe(2);
  });
});
