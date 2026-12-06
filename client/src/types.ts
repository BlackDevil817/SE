export type WorkItemType = 'EPIC' | 'STORY' | 'ENABLER' | 'BUG';
export type WorkItemStatus = 'BACKLOG' | 'IN_PROGRESS' | 'IN_REVIEW' | 'BLOCKED' | 'DONE';
export type Priority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type DependencyType =
  | 'BLOCKS'
  | 'REQUIRES_API'
  | 'DATA_CONTRACT'
  | 'INFRA_HANDOFF'
  | 'COMPLIANCE_GATE';
export type DependencyStatus = 'HEALTHY' | 'AT_RISK' | 'BREACHED' | 'RESOLVED';
export type RoamCategory = 'OPEN_ESCALATED' | 'OWNED' | 'MITIGATED' | 'ACCEPTED' | 'RESOLVED';
export type UserRole = 'RTE' | 'ENG_MANAGER' | 'TECH_LEAD' | 'EXECUTIVE';

export interface Team {
  id: string;
  name: string;
  code: string;
  region: string;
  timezone: string;
  utc_offset: number;
  lead_name: string;
  capacity_points: number;
  color: string;
}

export interface Sprint {
  id: string;
  name: string;
  pi_name: string;
  sequence: number;
  start_date: string;
  end_date: string;
  is_active: number;
}

export interface WorkItem {
  id: string;
  key: string;
  title: string;
  description: string;
  type: WorkItemType;
  status: WorkItemStatus;
  priority: Priority;
  story_points: number;
  team_id: string;
  sprint_id: string;
  owner_name: string;
  created_at: string;
  updated_at: string;
}

export interface Dependency {
  id: string;
  source_item_id: string;
  target_item_id: string;
  type: DependencyType;
  status: DependencyStatus;
  sla_hours: number;
  lag_hours: number;
  notes: string;
  created_at: string;
}

export interface Risk {
  id: string;
  code: string;
  title: string;
  description: string;
  roam_status: RoamCategory;
  probability: number;
  impact: number;
  team_id: string;
  work_item_id: string | null;
  owner_name: string;
  mitigation_plan: string;
  target_date: string;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: number;
  actor_name: string;
  actor_role: UserRole;
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  created_at: string;
}

export interface CriticalPathNode {
  itemId: string;
  earliestStart: number;
  earliestFinish: number;
  latestStart: number;
  latestFinish: number;
  slack: number;
  isCritical: boolean;
}

export interface GraphAnalysis {
  hasCycles: boolean;
  cycles: string[][];
  criticalPathIds: string[];
  totalCriticalDurationHours: number;
  nodes: Record<string, CriticalPathNode>;
}

export interface TeamMetric {
  teamId: string;
  teamName: string;
  code: string;
  region: string;
  timezone: string;
  color: string;
  capacityPoints: number;
  assignedPoints: number;
  loadPct: number;
  blockedCount: number;
  itemCount: number;
}

export interface BottleneckMetric {
  teamId: string;
  teamName: string;
  code: string;
  color: string;
  outgoingBlocks: number;
}

export interface ExecutiveTelemetry {
  healthScore: number;
  totalItems: number;
  activeItemsCount: number;
  blockedCount: number;
  crossTeamDepCount: number;
  breachedSlaCount: number;
  atRiskSlaCount: number;
  highRiskCount: number;
  avgHandoffLagHours: number;
  teamMetrics: TeamMetric[];
  bottlenecks: BottleneckMetric[];
}

export interface BootstrapPayload {
  teams: Team[];
  sprints: Sprint[];
  workItems: WorkItem[];
  dependencies: Dependency[];
  risks: Risk[];
  auditLogs: AuditLog[];
  graphAnalysis: GraphAnalysis;
  telemetry: ExecutiveTelemetry;
}

export interface BlastRadiusResult {
  rootItemId: string;
  impactedItemIds: string[];
  impactedTeamIds: string[];
  totalPointsAtRisk: number;
  maxDepth: number;
}
