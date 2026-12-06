import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { getDb } from './db.js';
import { seedIfEmpty } from './seed.js';
import { createApp } from './app.js';
import type { DatabaseSync } from 'node:sqlite';
import type { Server } from 'node:http';

describe('NexusGrid REST API', () => {
  let db: DatabaseSync;
  let server: Server;
  let baseUrl: string;

  beforeEach(async () => {
    db = getDb(':memory:');
    seedIfEmpty(db);
    const app = createApp(db);
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    db.close();
  });

  it('bootstraps seeded teams, sprints, items, risks, and telemetry', async () => {
    const res = await fetch(`${baseUrl}/api/bootstrap`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.teams.length).toBe(6);
    expect(body.sprints.length).toBe(5);
    expect(body.workItems.length).toBe(18);
    expect(body.risks.length).toBe(7);
    expect(body.graphAnalysis.hasCycles).toBe(false);
    expect(body.telemetry.healthScore).toBeGreaterThan(0);
  });

  it('creates a work item and rejects circular dependencies with 409', async () => {
    // wi-4 -> wi-7 -> wi-9 exists in seed; attempting wi-9 -> wi-4 must fail with 409
    const badDep = await fetch(`${baseUrl}/api/dependencies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source_item_id: 'wi-9',
        target_item_id: 'wi-4',
        type: 'BLOCKS',
      }),
    });
    expect(badDep.status).toBe(409);

    const createRes = await fetch(`${baseUrl}/api/work-items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'API Rate Limit Telemetry Hook',
        type: 'STORY',
        priority: 'HIGH',
        story_points: 5,
        team_id: 'team-plat',
        sprint_id: 'sp-3',
        owner_name: 'Elena Vance',
      }),
    });
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.key).toMatch(/^PLAT-/);
  });
});
