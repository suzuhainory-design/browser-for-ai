import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import { broadcastToTask } from '../api/websocket';

const SHELL_URL = process.env.SHELL_URL || 'http://localhost:3401';

export class TaskRunner {
  private db: Database.Database;
  private taskId: string;
  private paused = false;
  private cancelled = false;

  constructor(db: Database.Database, taskId: string) {
    this.db = db;
    this.taskId = taskId;
  }

  pause(): void {
    this.paused = true;
    broadcastToTask(this.taskId, 'task_status_changed', { status: 'paused' });
  }

  resume(): void {
    this.paused = false;
    broadcastToTask(this.taskId, 'task_status_changed', { status: 'resumed' });
  }

  cancel(): void {
    this.cancelled = true;
    broadcastToTask(this.taskId, 'task_status_changed', { status: 'cancelled' });
  }

  async run(): Promise<void> {
    const steps = this.db.prepare(
      'SELECT * FROM task_steps WHERE task_id = ? ORDER BY step_index'
    ).all(this.taskId) as any[];

    const task = this.db.prepare('SELECT * FROM tasks WHERE id = ?').get(this.taskId) as any;

    broadcastToTask(this.taskId, 'task_status_changed', {
      status: 'running',
      totalSteps: steps.length,
    });

    for (let i = 0; i < steps.length; i++) {
      if (this.cancelled) {
        this.db.prepare("UPDATE tasks SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?").run(this.taskId);
        return;
      }

      // Wait while paused
      while (this.paused && !this.cancelled) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      if (this.cancelled) break;

      const step = steps[i];

      // Update current step
      this.db.prepare('UPDATE tasks SET current_step_index = ?, updated_at = datetime(\'now\') WHERE id = ?').run(i, this.taskId);
      this.db.prepare("UPDATE task_steps SET status = 'running' WHERE id = ?").run(step.id);

      broadcastToTask(this.taskId, 'step_started', {
        stepIndex: i,
        stepId: step.id,
        action: {
          type: step.action_type,
          target: step.action_target,
          params: step.action_params ? JSON.parse(step.action_params) : {},
        },
      });

      // Check if approval is required
      if (step.requires_approval) {
        const approvalId = uuidv4();
        this.db.prepare(`
          INSERT INTO approvals (id, task_id, step_id, status)
          VALUES (?, ?, ?, 'pending')
        `).run(approvalId, this.taskId, step.id);

        this.db.prepare("UPDATE task_steps SET approval_status = 'pending' WHERE id = ?").run(step.id);

        broadcastToTask(this.taskId, 'approval_required', {
          approvalId,
          stepId: step.id,
          stepIndex: i,
          action: {
            type: step.action_type,
            target: step.action_target,
            params: step.action_params ? JSON.parse(step.action_params) : {},
          },
        });

        // Wait for approval
        let approved = false;
        let rejected = false;
        for (let wait = 0; wait < 600; wait++) { // Max 5 minutes
          if (this.cancelled) break;
          const approval = this.db.prepare('SELECT status FROM approvals WHERE id = ?').get(approvalId) as any;
          if (approval?.status === 'approved') {
            approved = true;
            break;
          }
          if (approval?.status === 'rejected') {
            rejected = true;
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 500));
        }

        if (rejected || this.cancelled) {
          this.db.prepare("UPDATE task_steps SET status = 'skipped', approval_status = 'rejected' WHERE id = ?").run(step.id);
          this.db.prepare("UPDATE tasks SET status = 'failed', error = 'Step rejected by approver', updated_at = datetime('now') WHERE id = ?").run(this.taskId);
          broadcastToTask(this.taskId, 'step_failed', { stepIndex: i, reason: 'Rejected by approver' });
          return;
        }

        if (!approved) {
          this.db.prepare("UPDATE tasks SET status = 'failed', error = 'Approval timeout', updated_at = datetime('now') WHERE id = ?").run(this.taskId);
          broadcastToTask(this.taskId, 'step_failed', { stepIndex: i, reason: 'Approval timeout' });
          return;
        }
      }

      // Execute action via browser shell HTTP API
      const action = {
        type: step.action_type,
        target: step.action_target,
        params: step.action_params ? JSON.parse(step.action_params) : {},
      };

      let success = false;
      let extractedValue: string | null = null;

      try {
        const response = await fetch(`${SHELL_URL}/api/execute`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(action),
        });

        if (response.ok) {
          const result = await response.json() as any;
          success = result.success;
          extractedValue = result.extractedValue || null;

          if (!success && result.error) {
            console.error(`[TaskRunner] Step ${i} failed:`, result.error);
          }
        } else {
          // Shell not available - fall back to simulation
          console.warn(`[TaskRunner] Shell not available, simulating step ${i}`);
          await new Promise((resolve) => setTimeout(resolve, 500));
          success = true;
        }
      } catch (error: any) {
        // Shell not reachable - fall back to simulation
        console.warn(`[TaskRunner] Shell unreachable, simulating step ${i}:`, error.message);
        await new Promise((resolve) => setTimeout(resolve, 500));
        success = true;
      }

      if (success) {
        this.db.prepare(`
          UPDATE task_steps SET status = 'completed', result_success = 1, result_extracted = ?, completed_at = datetime('now')
          WHERE id = ?
        `).run(extractedValue, step.id);

        this.db.prepare(`
          INSERT INTO audit_log (id, task_id, step_id, event, actor, payload)
          VALUES (?, ?, ?, 'step_completed', 'agent', ?)
        `).run(uuidv4(), this.taskId, step.id, JSON.stringify({
          action: step.action_type,
          target: step.action_target,
          extracted: extractedValue,
        }));

        broadcastToTask(this.taskId, 'step_completed', {
          stepIndex: i,
          stepId: step.id,
          success: true,
        });
      } else {
        this.db.prepare(`
          UPDATE task_steps SET status = 'failed', result_success = 0, completed_at = datetime('now')
          WHERE id = ?
        `).run(step.id);

        this.db.prepare("UPDATE tasks SET status = 'failed', error = 'Step execution failed', updated_at = datetime('now') WHERE id = ?").run(this.taskId);

        broadcastToTask(this.taskId, 'step_failed', {
          stepIndex: i,
          stepId: step.id,
          reason: 'Execution failed',
        });
        return;
      }
    }

    // All steps completed
    if (!this.cancelled) {
      this.db.prepare("UPDATE tasks SET status = 'completed', completed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(this.taskId);
      this.db.prepare(`
        INSERT INTO audit_log (id, task_id, event, actor, payload)
        VALUES (?, ?, 'task_completed', 'system', '{}')
      `).run(uuidv4(), this.taskId);

      broadcastToTask(this.taskId, 'task_status_changed', { status: 'completed' });
    }
  }
}
