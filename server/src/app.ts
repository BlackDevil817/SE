import express, { type Request, type Response } from 'express';
import cors from 'cors';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  computeBlastRadius,
  computeCriticalPath,
  computeExecutiveTelemetry,
  wouldCreateCycle,
} from './graphEngine.js';
import { seedIfEmpty } from './seed.js';
import type {
  AuditLog,
  Dependency,
  Risk,
  Sprint,
  Team,
  UserRole,
  WorkItem,
} from './types.js';

interface SseClient {
  id: string;
  res: Response;
}

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const sseClients = new Set<SseClient>();

  function broadcastEvent(event: string, payload: unknown): void {
    const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of sseClients) {
      client.res.write(data);
    }
  }

  function recordAudit(
    actorName: string,
    actorRole: UserRole,
    action: string,
    entityType: string,
    entityId: string,
    summary: string
  ): AuditLog {
    const createdAt = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO audit_logs (actor_name, actor_role, action, entity_type, entity_id, summary, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(actorName, actorRole, action, entityType, entityId, summary, createdAt);

    const log: AuditLog = {
      id: Number(result.lastInsertRowid),
      actor_name: actorName,
      actor_role: actorRole,
      action,
      entity_type: entityType,
      entity_id: entityId,
      summary,
      created_at: createdAt,
    };
    broadcastEvent('audit', log);
    return log;
  }

  function readActor(req: Request): { name: string; role: UserRole } {
    const name =
      (req.headers['x-actor-name'] as string) || 'Elena Vance';
    const rawRole = (req.headers['x-actor-role'] as string) || 'RTE';
    const validRoles: UserRole[] = [
      'RTE',
      'ENG_MANAGER',
      'TECH_LEAD',
      'EXECUTIVE',
    ];
    const role = validRoles.includes(rawRole as UserRole)
      ? (rawRole as UserRole)
      : 'RTE';
    return { name, role };
  }

  function getSnapshot() {
    const teams = db.prepare('SELECT * FROM teams ORDER BY name').all() as unknown as Team[];
    const sprints = db
      .prepare('SELECT * FROM sprints ORDER BY sequence')
      .all() as unknown as Sprint[];
    const workItems = db
      .prepare('SELECT * FROM work_items ORDER BY key')
      .all() as unknown as WorkItem[];
    const dependencies = db
      .prepare('SELECT * FROM dependencies ORDER BY created_at DESC')
      .all() as unknown as Dependency[];
    const risks = db
      .prepare('SELECT * FROM risks ORDER BY (probability * impact) DESC, code')
      .all() as unknown as Risk[];
    const auditLogs = db
      .prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 40')
      .all() as unknown as AuditLog[];

    const graphAnalysis = computeCriticalPath(workItems, dependencies);
    const telemetry = computeExecutiveTelemetry(
      teams,
      workItems,
      dependencies,
      risks
    );

    return {
      teams,
      sprints,
      workItems,
      dependencies,
      risks,
      auditLogs,
      graphAnalysis,
      telemetry,
    };
  }

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'nexusgrid-api' });
  });

  app.get('/api/bootstrap', (_req, res) => {
    res.json(getSnapshot());
  });

  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const client: SseClient = { id: randomUUID(), res };
    sseClients.add(client);
    res.write(`event: connected\ndata: ${JSON.stringify({ id: client.id })}\n\n`);

    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(client);
    });
  });

  const createItemSchema = z.object({
    title: z.string().min(3).max(160),
    description: z.string().max(1000).optional().default(''),
    type: z.enum(['EPIC', 'STORY', 'ENABLER', 'BUG']),
    status: z
      .enum(['BACKLOG', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE'])
      .optional()
      .default('BACKLOG'),
    priority: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']).optional().default('MEDIUM'),
    story_points: z.number().int().min(1).max(21).optional().default(5),
    team_id: z.string().min(1),
    sprint_id: z.string().min(1),
    owner_name: z.string().min(2).max(80),
  });

  app.post('/api/work-items', (req, res) => {
    const parsed = createItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const data = parsed.data;
    const team = db
      .prepare('SELECT * FROM teams WHERE id = ?')
      .get(data.team_id) as unknown as Team | undefined;
    if (!team) {
      res.status(404).json({ error: 'Team not found' });
      return;
    }

    const existingKeys = db
      .prepare('SELECT key FROM work_items WHERE team_id = ?')
      .all(data.team_id) as { key: string }[];
    let maxNum = 100;
    for (const row of existingKeys) {
      const num = parseInt(row.key.split('-')[1] ?? '0', 10);
      if (!Number.isNaN(num) && num > maxNum) maxNum = num;
    }

    const id = `wi-${randomUUID().slice(0, 8)}`;
    const key = `${team.code}-${maxNum + 1}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO work_items (id, key, title, description, type, status, priority, story_points, team_id, sprint_id, owner_name, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      key,
      data.title,
      data.description,
      data.type,
      data.status,
      data.priority,
      data.story_points,
      data.team_id,
      data.sprint_id,
      data.owner_name,
      now,
      now
    );

    const actor = readActor(req);
    recordAudit(
      actor.name,
      actor.role,
      'CREATE_ITEM',
      'WORK_ITEM',
      id,
      `Created ${key}: ${data.title} (${team.code})`
    );
    broadcastEvent('sync', { reason: 'work_item_created', id });

    const created = db.prepare('SELECT * FROM work_items WHERE id = ?').get(id);
    res.status(201).json(created);
  });

  const updateItemSchema = z.object({
    title: z.string().min(3).max(160).optional(),
    status: z
      .enum(['BACKLOG', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE'])
      .optional(),
    priority: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']).optional(),
    story_points: z.number().int().min(1).max(21).optional(),
    sprint_id: z.string().min(1).optional(),
    team_id: z.string().min(1).optional(),
    owner_name: z.string().min(2).max(80).optional(),
  });

  app.patch('/api/work-items/:id', (req, res) => {
    const existing = db
      .prepare('SELECT * FROM work_items WHERE id = ?')
      .get(req.params.id) as unknown as WorkItem | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Work item not found' });
      return;
    }

    const parsed = updateItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const d = parsed.data;
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE work_items
       SET title = ?, status = ?, priority = ?, story_points = ?, sprint_id = ?, team_id = ?, owner_name = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      d.title ?? existing.title,
      d.status ?? existing.status,
      d.priority ?? existing.priority,
      d.story_points ?? existing.story_points,
      d.sprint_id ?? existing.sprint_id,
      d.team_id ?? existing.team_id,
      d.owner_name ?? existing.owner_name,
      now,
      existing.id
    );

    const actor = readActor(req);
    const changes: string[] = [];
    if (d.status && d.status !== existing.status) changes.push(`status -> ${d.status}`);
    if (d.sprint_id && d.sprint_id !== existing.sprint_id) changes.push(`moved sprint`);
    if (d.priority && d.priority !== existing.priority) changes.push(`priority -> ${d.priority}`);

    recordAudit(
      actor.name,
      actor.role,
      'UPDATE_ITEM',
      'WORK_ITEM',
      existing.id,
      `Updated ${existing.key}${changes.length ? ` (${changes.join(', ')})` : ''}`
    );
    broadcastEvent('sync', { reason: 'work_item_updated', id: existing.id });

    const updated = db
      .prepare('SELECT * FROM work_items WHERE id = ?')
      .get(existing.id);
    res.json(updated);
  });

  app.delete('/api/work-items/:id', (req, res) => {
    const existing = db
      .prepare('SELECT * FROM work_items WHERE id = ?')
      .get(req.params.id) as unknown as WorkItem | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Work item not found' });
      return;
    }
    db.prepare('DELETE FROM work_items WHERE id = ?').run(req.params.id);
    const actor = readActor(req);
    recordAudit(
      actor.name,
      actor.role,
      'DELETE_ITEM',
      'WORK_ITEM',
      existing.id,
      `Deleted ${existing.key}: ${existing.title}`
    );
    broadcastEvent('sync', { reason: 'work_item_deleted', id: existing.id });
    res.status(204).send();
  });

  const createDepSchema = z.object({
    source_item_id: z.string().min(1),
    target_item_id: z.string().min(1),
    type: z.enum([
      'BLOCKS',
      'REQUIRES_API',
      'DATA_CONTRACT',
      'INFRA_HANDOFF',
      'COMPLIANCE_GATE',
    ]),
    status: z
      .enum(['HEALTHY', 'AT_RISK', 'BREACHED', 'RESOLVED'])
      .optional()
      .default('HEALTHY'),
    sla_hours: z.number().int().min(1).max(240).optional().default(24),
    lag_hours: z.number().min(0).max(72).optional(),
    notes: z.string().max(500).optional().default(''),
  });

  app.post('/api/dependencies', (req, res) => {
    const parsed = createDepSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    if (d.source_item_id === d.target_item_id) {
      res.status(400).json({ error: 'Cannot create self-dependency' });
      return;
    }

    const src = db
      .prepare('SELECT * FROM work_items WHERE id = ?')
      .get(d.source_item_id) as unknown as WorkItem | undefined;
    const tgt = db
      .prepare('SELECT * FROM work_items WHERE id = ?')
      .get(d.target_item_id) as unknown as WorkItem | undefined;
    if (!src || !tgt) {
      res.status(404).json({ error: 'Source or target work item not found' });
      return;
    }

    const allDeps = db
      .prepare('SELECT * FROM dependencies')
      .all() as unknown as Dependency[];

    if (wouldCreateCycle(allDeps, d.source_item_id, d.target_item_id)) {
      res.status(409).json({
        error: `Circular dependency detected: ${src.key} -> ${tgt.key} would create a cycle in the program graph.`,
      });
      return;
    }

    // Compute timezone handoff lag if not provided
    let lagHours = d.lag_hours;
    if (lagHours === undefined) {
      const srcTeam = db
        .prepare('SELECT * FROM teams WHERE id = ?')
        .get(src.team_id) as unknown as Team;
      const tgtTeam = db
        .prepare('SELECT * FROM teams WHERE id = ?')
        .get(tgt.team_id) as unknown as Team;
      lagHours =
        srcTeam.id === tgtTeam.id
          ? 0
          : Math.round(Math.abs(srcTeam.utc_offset - tgtTeam.utc_offset) * 10) /
            10;
    }

    const id = `dep-${randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    try {
      db.prepare(
        `INSERT INTO dependencies (id, source_item_id, target_item_id, type, status, sla_hours, lag_hours, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        d.source_item_id,
        d.target_item_id,
        d.type,
        d.status,
        d.sla_hours,
        lagHours,
        d.notes,
        now
      );
    } catch {
      res.status(409).json({ error: 'Dependency already exists between these items' });
      return;
    }

    const actor = readActor(req);
    recordAudit(
      actor.name,
      actor.role,
      'CREATE_DEPENDENCY',
      'DEPENDENCY',
      id,
      `Linked ${src.key} -> ${tgt.key} (${d.type}, ${lagHours}h TZ lag)`
    );
    broadcastEvent('sync', { reason: 'dependency_created', id });

    const created = db.prepare('SELECT * FROM dependencies WHERE id = ?').get(id);
    res.status(201).json(created);
  });

  const updateDepSchema = z.object({
    status: z.enum(['HEALTHY', 'AT_RISK', 'BREACHED', 'RESOLVED']).optional(),
    sla_hours: z.number().int().min(1).max(240).optional(),
    notes: z.string().max(500).optional(),
  });

  app.patch('/api/dependencies/:id', (req, res) => {
    const existing = db
      .prepare('SELECT * FROM dependencies WHERE id = ?')
      .get(req.params.id) as unknown as Dependency | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Dependency not found' });
      return;
    }

    const parsed = updateDepSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    db.prepare(
      `UPDATE dependencies SET status = ?, sla_hours = ?, notes = ? WHERE id = ?`
    ).run(
      d.status ?? existing.status,
      d.sla_hours ?? existing.sla_hours,
      d.notes ?? existing.notes,
      existing.id
    );

    const actor = readActor(req);
    recordAudit(
      actor.name,
      actor.role,
      'UPDATE_DEPENDENCY',
      'DEPENDENCY',
      existing.id,
      `Updated dependency ${existing.id} -> ${d.status ?? existing.status}`
    );
    broadcastEvent('sync', { reason: 'dependency_updated', id: existing.id });

    const updated = db
      .prepare('SELECT * FROM dependencies WHERE id = ?')
      .get(existing.id);
    res.json(updated);
  });

  app.delete('/api/dependencies/:id', (req, res) => {
    const existing = db
      .prepare('SELECT * FROM dependencies WHERE id = ?')
      .get(req.params.id) as unknown as Dependency | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Dependency not found' });
      return;
    }
    db.prepare('DELETE FROM dependencies WHERE id = ?').run(req.params.id);
    const actor = readActor(req);
    recordAudit(
      actor.name,
      actor.role,
      'DELETE_DEPENDENCY',
      'DEPENDENCY',
      existing.id,
      `Removed dependency ${existing.id}`
    );
    broadcastEvent('sync', { reason: 'dependency_deleted', id: existing.id });
    res.status(204).send();
  });

  app.get('/api/graph/blast-radius/:itemId', (req, res) => {
    const items = db
      .prepare('SELECT * FROM work_items')
      .all() as unknown as WorkItem[];
    const deps = db
      .prepare('SELECT * FROM dependencies')
      .all() as unknown as Dependency[];
    const exists = items.some((i) => i.id === req.params.itemId);
    if (!exists) {
      res.status(404).json({ error: 'Work item not found' });
      return;
    }
    res.json(computeBlastRadius(req.params.itemId, items, deps));
  });

  const createRiskSchema = z.object({
    title: z.string().min(3).max(160),
    description: z.string().max(1000).optional().default(''),
    roam_status: z.enum([
      'OPEN_ESCALATED',
      'OWNED',
      'MITIGATED',
      'ACCEPTED',
      'RESOLVED',
    ]),
    probability: z.number().int().min(1).max(5),
    impact: z.number().int().min(1).max(5),
    team_id: z.string().min(1),
    work_item_id: z.string().nullable().optional().default(null),
    owner_name: z.string().min(2).max(80),
    mitigation_plan: z.string().max(1000).optional().default(''),
    target_date: z.string().min(4),
  });

  app.post('/api/risks', (req, res) => {
    const parsed = createRiskSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    const allCodes = db
      .prepare('SELECT code FROM risks')
      .all() as { code: string }[];
    let maxNum = 0;
    for (const r of allCodes) {
      const n = parseInt(r.code.split('-')[1] ?? '0', 10);
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }
    const code = `RSK-${String(maxNum + 1).padStart(2, '0')}`;
    const id = `rsk-${randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO risks (id, code, title, description, roam_status, probability, impact, team_id, work_item_id, owner_name, mitigation_plan, target_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      code,
      d.title,
      d.description,
      d.roam_status,
      d.probability,
      d.impact,
      d.team_id,
      d.work_item_id,
      d.owner_name,
      d.mitigation_plan,
      d.target_date,
      now,
      now
    );

    const actor = readActor(req);
    recordAudit(
      actor.name,
      actor.role,
      'RISK_RAISED',
      'RISK',
      id,
      `Logged ${code} (${d.roam_status}, score ${d.probability * d.impact}): ${d.title}`
    );
    broadcastEvent('sync', { reason: 'risk_created', id });

    const created = db.prepare('SELECT * FROM risks WHERE id = ?').get(id);
    res.status(201).json(created);
  });

  const updateRiskSchema = z.object({
    roam_status: z
      .enum(['OPEN_ESCALATED', 'OWNED', 'MITIGATED', 'ACCEPTED', 'RESOLVED'])
      .optional(),
    probability: z.number().int().min(1).max(5).optional(),
    impact: z.number().int().min(1).max(5).optional(),
    mitigation_plan: z.string().max(1000).optional(),
    owner_name: z.string().min(2).max(80).optional(),
  });

  app.patch('/api/risks/:id', (req, res) => {
    const existing = db
      .prepare('SELECT * FROM risks WHERE id = ?')
      .get(req.params.id) as unknown as Risk | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Risk not found' });
      return;
    }
    const parsed = updateRiskSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE risks
       SET roam_status = ?, probability = ?, impact = ?, mitigation_plan = ?, owner_name = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      d.roam_status ?? existing.roam_status,
      d.probability ?? existing.probability,
      d.impact ?? existing.impact,
      d.mitigation_plan ?? existing.mitigation_plan,
      d.owner_name ?? existing.owner_name,
      now,
      existing.id
    );

    const actor = readActor(req);
    recordAudit(
      actor.name,
      actor.role,
      'UPDATE_RISK',
      'RISK',
      existing.id,
      `Updated ${existing.code} -> ${d.roam_status ?? existing.roam_status}`
    );
    broadcastEvent('sync', { reason: 'risk_updated', id: existing.id });

    const updated = db
      .prepare('SELECT * FROM risks WHERE id = ?')
      .get(existing.id);
    res.json(updated);
  });

  app.delete('/api/risks/:id', (req, res) => {
    const existing = db
      .prepare('SELECT * FROM risks WHERE id = ?')
      .get(req.params.id) as unknown as Risk | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Risk not found' });
      return;
    }
    db.prepare('DELETE FROM risks WHERE id = ?').run(req.params.id);
    const actor = readActor(req);
    recordAudit(
      actor.name,
      actor.role,
      'DELETE_RISK',
      'RISK',
      existing.id,
      `Deleted ${existing.code}`
    );
    broadcastEvent('sync', { reason: 'risk_deleted', id: existing.id });
    res.status(204).send();
  });

  app.post('/api/reset-demo', (req, res) => {
    db.exec(`
      DELETE FROM audit_logs;
      DELETE FROM risks;
      DELETE FROM dependencies;
      DELETE FROM work_items;
      DELETE FROM sprints;
      DELETE FROM teams;
    `);
    seedIfEmpty(db);
    const actor = readActor(req);
    recordAudit(
      actor.name,
      actor.role,
      'RESET_DEMO',
      'SYSTEM',
      'pi-2026-q4',
      'Reset enterprise workspace to baseline PI-2026-Q4 state'
    );
    broadcastEvent('sync', { reason: 'demo_reset' });
    res.json(getSnapshot());
  });

  return app;
}
