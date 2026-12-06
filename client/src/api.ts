import type {
  BlastRadiusResult,
  BootstrapPayload,
  Dependency,
  Risk,
  UserRole,
  WorkItem,
} from './types';

export interface ActorContext {
  name: string;
  role: UserRole;
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  actor?: ActorContext
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (actor) {
    headers['x-actor-name'] = actor.name;
    headers['x-actor-role'] = actor.role;
  }

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed with status ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  bootstrap: () => request<BootstrapPayload>('/api/bootstrap'),

  createWorkItem: (
    data: Omit<WorkItem, 'id' | 'key' | 'created_at' | 'updated_at'>,
    actor: ActorContext
  ) =>
    request<WorkItem>(
      '/api/work-items',
      { method: 'POST', body: JSON.stringify(data) },
      actor
    ),

  updateWorkItem: (
    id: string,
    data: Partial<WorkItem>,
    actor: ActorContext
  ) =>
    request<WorkItem>(
      `/api/work-items/${id}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      actor
    ),

  deleteWorkItem: (id: string, actor: ActorContext) =>
    request<void>(`/api/work-items/${id}`, { method: 'DELETE' }, actor),

  createDependency: (
    data: {
      source_item_id: string;
      target_item_id: string;
      type: Dependency['type'];
      status?: Dependency['status'];
      sla_hours?: number;
      notes?: string;
    },
    actor: ActorContext
  ) =>
    request<Dependency>(
      '/api/dependencies',
      { method: 'POST', body: JSON.stringify(data) },
      actor
    ),

  updateDependency: (
    id: string,
    data: Partial<Pick<Dependency, 'status' | 'sla_hours' | 'notes'>>,
    actor: ActorContext
  ) =>
    request<Dependency>(
      `/api/dependencies/${id}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      actor
    ),

  deleteDependency: (id: string, actor: ActorContext) =>
    request<void>(`/api/dependencies/${id}`, { method: 'DELETE' }, actor),

  getBlastRadius: (itemId: string) =>
    request<BlastRadiusResult>(`/api/graph/blast-radius/${itemId}`),

  createRisk: (
    data: Omit<Risk, 'id' | 'code' | 'created_at' | 'updated_at'>,
    actor: ActorContext
  ) =>
    request<Risk>(
      '/api/risks',
      { method: 'POST', body: JSON.stringify(data) },
      actor
    ),

  updateRisk: (
    id: string,
    data: Partial<
      Pick<
        Risk,
        'roam_status' | 'probability' | 'impact' | 'mitigation_plan' | 'owner_name'
      >
    >,
    actor: ActorContext
  ) =>
    request<Risk>(
      `/api/risks/${id}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      actor
    ),

  deleteRisk: (id: string, actor: ActorContext) =>
    request<void>(`/api/risks/${id}`, { method: 'DELETE' }, actor),

  resetDemo: (actor: ActorContext) =>
    request<BootstrapPayload>('/api/reset-demo', { method: 'POST' }, actor),
};
