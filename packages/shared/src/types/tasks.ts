import { Action, ActionResult } from './actions';
import { PageGraph } from './page-graph';

/** A task to be executed */
export interface Task {
  id: string;
  name: string;
  description?: string;
  startUrl: string;
  steps: TaskStep[];
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  completedAt?: string;
  currentStepIndex?: number;
  error?: string;
}

export type TaskStatus =
  | 'pending'
  | 'running'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled';

/** A single step in a task */
export interface TaskStep {
  id: string;
  index: number;
  action: Action;
  status: StepStatus;
  result?: ActionResult;
  requiresApproval?: boolean;
  approvalStatus?: ApprovalStatus;
}

export type StepStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

/** Task execution state */
export interface TaskExecutionState {
  taskId: string;
  status: TaskStatus;
  currentStepIndex: number;
  steps: TaskStep[];
  lastSnapshot?: PageGraph;
  startedAt: string;
  pausedAt?: string;
}
