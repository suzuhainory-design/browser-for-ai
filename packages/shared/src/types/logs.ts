/** Audit log entry */
export interface AuditEntry {
  id: string;
  taskId: string;
  stepId?: string;
  event: AuditEvent;
  actor: AuditActor;
  timestamp: string;
  payload: Record<string, unknown>;
}

export type AuditEvent =
  | 'task_created'
  | 'task_started'
  | 'task_paused'
  | 'task_resumed'
  | 'task_completed'
  | 'task_failed'
  | 'task_cancelled'
  | 'step_started'
  | 'step_completed'
  | 'step_failed'
  | 'snapshot_captured'
  | 'approval_requested'
  | 'approval_granted'
  | 'approval_rejected'
  | 'human_takeover_started'
  | 'human_takeover_ended'
  | 'error';

export type AuditActor = 'system' | 'agent' | 'human';

/** WebSocket event types */
export interface WSEvent {
  type: WSEventType;
  taskId?: string;
  timestamp: string;
  data: unknown;
}

export type WSEventType =
  | 'task_status_changed'
  | 'step_started'
  | 'step_completed'
  | 'step_failed'
  | 'snapshot_updated'
  | 'screenshot_taken'
  | 'approval_required'
  | 'log_entry'
  | 'error';
