const API_BASE = '/api';

export interface Task {
  id: string;
  name: string;
  description?: string;
  start_url: string;
  status: string;
  current_step_index: number;
  error?: string;
  created_at: string;
  updated_at: string;
  started_at?: string;
  completed_at?: string;
  steps?: TaskStep[];
}

export interface TaskStep {
  id: string;
  task_id: string;
  step_index: number;
  action_type: string;
  action_target?: string;
  action_params?: string;
  status: string;
  requires_approval: number;
  approval_status?: string;
  result_success?: number;
  result_error_code?: string;
  result_error_message?: string;
  result_duration?: number;
  created_at: string;
  completed_at?: string;
}

export interface AuditEntry {
  id: string;
  task_id: string;
  step_id?: string;
  event: string;
  actor: string;
  timestamp: string;
  payload: string;
}

export interface Approval {
  id: string;
  task_id: string;
  step_id: string;
  status: string;
  requested_at: string;
  resolved_at?: string;
  resolver?: string;
  task_name?: string;
  action_type?: string;
  action_target?: string;
  action_params?: string;
}

export interface NewTaskPayload {
  name: string;
  description?: string;
  startUrl: string;
  steps: Array<{
    action: { type: string; target?: string; params?: Record<string, unknown> };
    requiresApproval?: boolean;
  }>;
}

async function fetchJSON(url: string, options?: RequestInit) {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  return res.json();
}

export const api = {
  // Tasks
  getTasks: () => fetchJSON('/tasks'),
  getTask: (id: string) => fetchJSON(`/tasks/${id}`),
  createTask: (data: NewTaskPayload) => fetchJSON('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  startTask: (id: string) => fetchJSON(`/tasks/${id}/start`, { method: 'POST' }),
  pauseTask: (id: string) => fetchJSON(`/tasks/${id}/pause`, { method: 'POST' }),
  resumeTask: (id: string) => fetchJSON(`/tasks/${id}/resume`, { method: 'POST' }),
  cancelTask: (id: string) => fetchJSON(`/tasks/${id}/cancel`, { method: 'POST' }),
  deleteTask: (id: string) => fetchJSON(`/tasks/${id}`, { method: 'DELETE' }),

  // Snapshots
  getSnapshots: (taskId: string) => fetchJSON(`/tasks/${taskId}/snapshots`),
  getSnapshot: (id: string) => fetchJSON(`/snapshots/${id}`),

  // Logs
  getTaskLogs: (taskId: string, params?: { event?: string; actor?: string; limit?: number }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return fetchJSON(`/tasks/${taskId}/logs${query ? `?${query}` : ''}`);
  },
  getAllLogs: (params?: { page?: number; limit?: number; taskId?: string }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return fetchJSON(`/logs${query ? `?${query}` : ''}`);
  },

  // Approvals
  getPendingApprovals: () => fetchJSON('/approvals/pending'),
  approve: (id: string, resolver?: string) => fetchJSON(`/approvals/${id}/approve`, { method: 'POST', body: JSON.stringify({ resolver }) }),
  reject: (id: string, resolver?: string, reason?: string) => fetchJSON(`/approvals/${id}/reject`, { method: 'POST', body: JSON.stringify({ resolver, reason }) }),
};
