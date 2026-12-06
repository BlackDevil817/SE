import { DatabaseSync } from 'node:sqlite';

export function seedIfEmpty(db: DatabaseSync): void {
  const countRow = db
    .prepare('SELECT COUNT(*) as cnt FROM teams')
    .get() as { cnt: number };

  if (countRow.cnt > 0) return;

  const now = new Date().toISOString();

  const insertTeam = db.prepare(`
    INSERT INTO teams (id, name, code, region, timezone, utc_offset, lead_name, capacity_points, color)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const teams = [
    ['team-plat', 'Platform Core', 'PLAT', 'US-East (NYC)', 'America/New_York', -5, 'Elena Vance', 34, '#6366f1'],
    ['team-auth', 'Identity & Auth', 'AUTH', 'EU-Central (Berlin)', 'Europe/Berlin', 1, 'Lukas Weber', 28, '#06b6d4'],
    ['team-bill', 'Checkout & Billing', 'BILL', 'APAC (Bengaluru)', 'Asia/Kolkata', 5.5, 'Priya Nair', 32, '#f59e0b'],
    ['team-mob', 'Mobile Experience', 'MOB', 'US-West (Seattle)', 'America/Los_Angeles', -8, 'Marcus Chen', 30, '#ec4899'],
    ['team-data', 'Data & Telemetry', 'DATA', 'UK (London)', 'Europe/London', 0, 'Hannah Abbott', 26, '#10b981'],
    ['team-sre', 'SRE & Release', 'SRE', 'Global Follow-the-Sun', 'UTC', 0, 'Devon Brooks', 22, '#8b5cf6'],
  ];

  for (const t of teams) insertTeam.run(...t);

  const insertSprint = db.prepare(`
    INSERT INTO sprints (id, name, pi_name, sequence, start_date, end_date, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const sprints = [
    ['sp-1', 'Sprint 24.1', 'PI-2026-Q4', 1, '2026-10-05', '2026-10-18', 0],
    ['sp-2', 'Sprint 24.2', 'PI-2026-Q4', 2, '2026-10-19', '2026-11-01', 0],
    ['sp-3', 'Sprint 24.3', 'PI-2026-Q4', 3, '2026-11-02', '2026-11-15', 1],
    ['sp-4', 'Sprint 24.4', 'PI-2026-Q4', 4, '2026-11-16', '2026-11-29', 0],
    ['sp-5', 'Sprint 24.5 (IP)', 'PI-2026-Q4', 5, '2026-11-30', '2026-12-13', 0],
  ];

  for (const s of sprints) insertSprint.run(...s);

  const insertItem = db.prepare(`
    INSERT INTO work_items (id, key, title, description, type, status, priority, story_points, team_id, sprint_id, owner_name, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const items = [
    // Sprint 24.1 & 24.2
    ['wi-1', 'PLAT-101', 'Multi-Region API Gateway v3', 'Deploy Envoy mesh & rate limiter across US/EU clusters', 'ENABLER', 'DONE', 'CRITICAL', 8, 'team-plat', 'sp-1', 'Elena Vance'],
    ['wi-2', 'AUTH-201', 'OIDC Federation & Token Exchange', 'Cross-tenant OAuth2 token exchange with short-lived JWTs', 'EPIC', 'IN_PROGRESS', 'CRITICAL', 8, 'team-auth', 'sp-2', 'Lukas Weber'],
    ['wi-3', 'DATA-501', 'Kafka Event Schema Registry', 'Avro contract validation for billing & auth events', 'ENABLER', 'DONE', 'HIGH', 5, 'team-data', 'sp-1', 'Hannah Abbott'],
    ['wi-4', 'SRE-601', 'Zero-Trust mTLS Certificate Mesh', 'Automated SPIFFE/SPIRE cert rotation for internal services', 'ENABLER', 'IN_REVIEW', 'HIGH', 8, 'team-sre', 'sp-2', 'Devon Brooks'],

    // Sprint 24.3 (Active Sprint)
    ['wi-5', 'PLAT-102', 'Idempotency Key Distributed Cache', 'Redis Cluster backing for payment & webhook retries', 'STORY', 'IN_PROGRESS', 'CRITICAL', 8, 'team-plat', 'sp-3', 'Aarav Mehta'],
    ['wi-6', 'AUTH-202', 'Step-Up MFA & Passkey Verification', 'WebAuthn challenge flow for high-value checkout', 'STORY', 'BLOCKED', 'CRITICAL', 8, 'team-auth', 'sp-3', 'Sofia Lindqvist'],
    ['wi-7', 'BILL-301', 'PCI-DSS v4 Tokenization Vault', 'Replace legacy card vault with HSM-backed token proxy', 'EPIC', 'BLOCKED', 'CRITICAL', 13, 'team-bill', 'sp-3', 'Priya Nair'],
    ['wi-8', 'BILL-302', 'Multi-Currency Settlement Engine', 'FX lock & ledger reconciliation for EUR/INR/USD', 'STORY', 'IN_PROGRESS', 'HIGH', 8, 'team-bill', 'sp-3', 'Rohan Kulkarni'],
    ['wi-9', 'MOB-401', 'Biometric One-Tap Checkout SDK', 'iOS/Android biometric sheet integrated with step-up MFA', 'STORY', 'BLOCKED', 'HIGH', 8, 'team-mob', 'sp-3', 'Marcus Chen'],
    ['wi-10', 'DATA-502', 'Real-Time Fraud Feature Stream', 'Flink streaming pipeline consuming payment & auth telemetry', 'STORY', 'IN_PROGRESS', 'HIGH', 8, 'team-data', 'sp-3', 'Liam OConnor'],
    ['wi-11', 'SRE-602', 'Multi-Region Failover Chaos Drill', 'Automated traffic drain test between eu-central and us-east', 'ENABLER', 'BACKLOG', 'MEDIUM', 5, 'team-sre', 'sp-3', 'Devon Brooks'],

    // Sprint 24.4
    ['wi-12', 'BILL-303', 'Automated Chargeback Dispute Webhook', 'Async webhook consumer with dead-letter replay', 'STORY', 'BACKLOG', 'HIGH', 8, 'team-bill', 'sp-4', 'Priya Nair'],
    ['wi-13', 'MOB-402', 'Offline Receipt & Retry Queue', 'Resilient mobile queue when network drops mid-checkout', 'STORY', 'BACKLOG', 'MEDIUM', 5, 'team-mob', 'sp-4', 'Chloe Park'],
    ['wi-14', 'DATA-503', 'Executive SLA & Latency Mart', 'dbt models feeding portfolio dependency dashboards', 'STORY', 'IN_PROGRESS', 'MEDIUM', 5, 'team-data', 'sp-4', 'Hannah Abbott'],
    ['wi-15', 'PLAT-103', 'Tenant Quota & Burst Throttling', 'Per-enterprise SLA tier enforcement at edge', 'STORY', 'BACKLOG', 'HIGH', 8, 'team-plat', 'sp-4', 'Elena Vance'],
    ['wi-16', 'AUTH-203', 'Enterprise SCIM Directory Sync', 'Okta & Entra ID automated group provisioning', 'STORY', 'BACKLOG', 'MEDIUM', 8, 'team-auth', 'sp-4', 'Lukas Weber'],

    // Sprint 24.5 (IP / Release)
    ['wi-17', 'SRE-603', 'Production Canary & Blue-Green Gate', 'Progressive 5%->25%->100% rollout with auto-rollback', 'EPIC', 'BACKLOG', 'CRITICAL', 8, 'team-sre', 'sp-5', 'Devon Brooks'],
    ['wi-18', 'MOB-403', 'App Store & Play Store Release Train', 'Final binary signing & compliance attestation', 'STORY', 'BACKLOG', 'HIGH', 5, 'team-mob', 'sp-5', 'Marcus Chen'],
  ];

  for (const wi of items) {
    insertItem.run(...wi, now, now);
  }

  const insertDep = db.prepare(`
    INSERT INTO dependencies (id, source_item_id, target_item_id, type, status, sla_hours, lag_hours, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const deps = [
    ['dep-1', 'wi-1', 'wi-2', 'INFRA_HANDOFF', 'RESOLVED', 24, 6, 'Gateway v3 routing live for OIDC callbacks'],
    ['dep-2', 'wi-3', 'wi-10', 'DATA_CONTRACT', 'RESOLVED', 16, 0, 'Avro schemas published to registry'],
    ['dep-3', 'wi-2', 'wi-6', 'REQUIRES_API', 'AT_RISK', 24, 4, 'Token exchange claims format pending final review'],
    ['dep-4', 'wi-4', 'wi-7', 'COMPLIANCE_GATE', 'BREACHED', 24, 12, 'PCI vault requires mTLS SPIFFE IDs from SRE (US/BLR handoff lag)'],
    ['dep-5', 'wi-5', 'wi-7', 'REQUIRES_API', 'AT_RISK', 24, 10.5, 'Idempotency Redis cluster endpoint needed by Checkout'],
    ['dep-6', 'wi-6', 'wi-9', 'BLOCKS', 'BREACHED', 16, 9, 'Mobile biometric SDK blocked on Step-Up MFA challenge endpoint'],
    ['dep-7', 'wi-7', 'wi-9', 'REQUIRES_API', 'BREACHED', 24, 13.5, 'One-tap checkout needs tokenized card reference API'],
    ['dep-8', 'wi-7', 'wi-12', 'BLOCKS', 'AT_RISK', 48, 0, 'Chargeback webhooks depend on new vault token IDs'],
    ['dep-9', 'wi-8', 'wi-12', 'DATA_CONTRACT', 'HEALTHY', 24, 0, 'FX settlement event payload aligned'],
    ['dep-10', 'wi-10', 'wi-14', 'DATA_CONTRACT', 'HEALTHY', 24, 0, 'Fraud feature stream feeds latency mart'],
    ['dep-11', 'wi-9', 'wi-13', 'BLOCKS', 'HEALTHY', 24, 0, 'Offline queue wraps biometric checkout state machine'],
    ['dep-12', 'wi-5', 'wi-15', 'INFRA_HANDOFF', 'HEALTHY', 24, 0, 'Shared Redis cluster for burst throttling'],
    ['dep-13', 'wi-12', 'wi-17', 'COMPLIANCE_GATE', 'AT_RISK', 48, 8, 'Canary gate requires webhook DLQ soak test'],
    ['dep-14', 'wi-13', 'wi-18', 'BLOCKS', 'HEALTHY', 24, 0, 'Mobile release train waits for offline queue QA'],
    ['dep-15', 'wi-11', 'wi-17', 'COMPLIANCE_GATE', 'HEALTHY', 24, 0, 'Failover drill sign-off required before prod canary'],
    ['dep-16', 'wi-15', 'wi-17', 'INFRA_HANDOFF', 'HEALTHY', 24, 5, 'Edge throttling rules bundled in canary manifest'],
  ];

  for (const d of deps) {
    insertDep.run(...d, now);
  }

  const insertRisk = db.prepare(`
    INSERT INTO risks (id, code, title, description, roam_status, probability, impact, team_id, work_item_id, owner_name, mitigation_plan, target_date, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const risks = [
    ['rsk-1', 'RSK-01', 'PCI-DSS v4 Vault Cutover Slippage', 'HSM key ceremony & mTLS handoff across Berlin/Bengaluru/US timezones is delaying BILL-301 by 3 days.', 'OPEN_ESCALATED', 5, 5, 'team-bill', 'wi-7', 'Priya Nair', 'Run parallel shadow-vault mode and assign dedicated SRE liaison in APAC hours.', '2026-11-12'],
    ['rsk-2', 'RSK-02', '13.5h Timezone Handoff Bottleneck (BLR <-> SEA)', 'Checkout (IST) and Mobile (PST) have zero overlapping core hours, causing PR review queues to stall 24h+.', 'OWNED', 4, 4, 'team-mob', 'wi-9', 'Marcus Chen', 'Establish async contract mocks (OpenAPI + Pact) and rotating 30-min overlap window.', '2026-11-15'],
    ['rsk-3', 'RSK-03', 'WebAuthn Passkey Browser Matrix Regression', 'Safari 19 iOS embedded webview drops credential assertion under enterprise proxy.', 'MITIGATED', 3, 4, 'team-auth', 'wi-6', 'Lukas Weber', 'Fallback to TOTP step-up flow behind feature flag for affected user-agents.', '2026-11-10'],
    ['rsk-4', 'RSK-04', 'Redis Cluster Cross-AZ Failover Latency Spike', 'Idempotency cache p99 spikes to 420ms during simulated AZ loss.', 'OWNED', 3, 5, 'team-plat', 'wi-5', 'Elena Vance', 'Tune client-side connection pooling and pre-warm read replicas.', '2026-11-14'],
    ['rsk-5', 'RSK-05', 'Kafka Avro Schema Drift in Fraud Pipeline', 'Unversioned optional fields from legacy billing producer could break Flink deserialization.', 'MITIGATED', 2, 4, 'team-data', 'wi-10', 'Hannah Abbott', 'Enforce BACKWARD_TRANSITIVE compatibility in CI schema gate.', '2026-11-08'],
    ['rsk-6', 'RSK-06', 'App Store Review Freeze Before Holiday Peak', 'Apple/Google review SLAs extend from 24h to 5 days in late November.', 'ACCEPTED', 4, 3, 'team-mob', 'wi-18', 'Marcus Chen', 'Submit RC1 binary 7 days early with server-driven feature flags.', '2026-11-24'],
    ['rsk-7', 'RSK-07', 'SPIFFE Cert Rotation Race Condition', 'Resolved in staging via 15-min grace overlap window.', 'RESOLVED', 2, 3, 'team-sre', 'wi-4', 'Devon Brooks', 'Verified zero dropped mTLS connections over 72h soak test.', '2026-11-01'],
  ];

  for (const r of risks) {
    insertRisk.run(...r, now, now);
  }

  const insertAudit = db.prepare(`
    INSERT INTO audit_logs (actor_name, actor_role, action, entity_type, entity_id, summary, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const logs = [
    ['Devon Brooks', 'RTE', 'ESCALATE_SLA', 'DEPENDENCY', 'dep-4', 'Flagged BREACHED SLA on SRE-601 -> BILL-301 (mTLS Compliance Gate)', now],
    ['Priya Nair', 'TECH_LEAD', 'STATUS_CHANGE', 'WORK_ITEM', 'wi-7', 'Marked BILL-301 (PCI-DSS v4 Tokenization Vault) as BLOCKED', now],
    ['Marcus Chen', 'ENG_MANAGER', 'RISK_RAISED', 'RISK', 'rsk-2', 'Logged RSK-02 (13.5h Timezone Handoff Bottleneck BLR <-> SEA)', now],
    ['Elena Vance', 'RTE', 'PI_SYNC', 'SPRINT', 'sp-3', 'Activated Sprint 24.3 across 6 distributed Agile teams', now],
  ];

  for (const l of logs) {
    insertAudit.run(...l);
  }
}
