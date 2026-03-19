import { FastifyInstance } from 'fastify';
import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import { TaskRunner } from '../../orchestration/task-runner';

const taskRunners = new Map<string, TaskRunner>();

export async function registerTaskRoutes(fastify: FastifyInstance, db: Database.Database) {
  // List all tasks
  fastify.get('/api/tasks', async () => {
    const tasks = db.prepare('SELECT * FROM tasks ORDER BY created_at DESC').all();
    return tasks;
  });

  // Get task by ID
  fastify.get<{ Params: { id: string } }>('/api/tasks/:id', async (request) => {
    const { id } = request.params;
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    if (!task) return { error: 'Task not found' };

    const steps = db.prepare('SELECT * FROM task_steps WHERE task_id = ? ORDER BY step_index').all(id);
    return { ...(task as any), steps };
  });

  // Create a new task
  fastify.post<{ Body: { name: string; description?: string; startUrl: string; steps: any[] } }>('/api/tasks', async (request) => {
    const { name, description, startUrl, steps } = request.body;
    const taskId = uuidv4();

    db.prepare(`
      INSERT INTO tasks (id, name, description, start_url, status)
      VALUES (?, ?, ?, ?, 'pending')
    `).run(taskId, name, description || null, startUrl);

    // Insert steps
    const insertStep = db.prepare(`
      INSERT INTO task_steps (id, task_id, step_index, action_type, action_target, action_params, requires_approval)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      insertStep.run(
        uuidv4(),
        taskId,
        i,
        step.action.type,
        step.action.target || null,
        JSON.stringify(step.action.params || {}),
        step.requiresApproval ? 1 : 0
      );
    }

    // Log creation
    db.prepare(`
      INSERT INTO audit_log (id, task_id, event, actor, payload)
      VALUES (?, ?, 'task_created', 'system', ?)
    `).run(uuidv4(), taskId, JSON.stringify({ name, startUrl }));

    return { id: taskId, name, startUrl, status: 'pending', stepCount: steps.length };
  });

  // Start a task
  fastify.post<{ Params: { id: string } }>('/api/tasks/:id/start', async (request) => {
    const { id } = request.params;

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as any;
    if (!task) return { error: 'Task not found' };
    if (task.status === 'running') return { error: 'Task already running' };

    db.prepare("UPDATE tasks SET status = 'running', started_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(id);

    db.prepare(`
      INSERT INTO audit_log (id, task_id, event, actor, payload)
      VALUES (?, ?, 'task_started', 'system', '{}')
    `).run(uuidv4(), id);

    // Start task runner
    const runner = new TaskRunner(db, id);
    taskRunners.set(id, runner);
    runner.run().catch(console.error);

    return { success: true, taskId: id };
  });

  // Pause a task
  fastify.post<{ Params: { id: string } }>('/api/tasks/:id/pause', async (request) => {
    const { id } = request.params;
    const runner = taskRunners.get(id);
    if (runner) {
      runner.pause();
    }
    db.prepare("UPDATE tasks SET status = 'paused', updated_at = datetime('now') WHERE id = ?").run(id);
    db.prepare("INSERT INTO audit_log (id, task_id, event, actor, payload) VALUES (?, ?, 'task_paused', 'system', '{}')").run(uuidv4(), id);
    return { success: true };
  });

  // Resume a task
  fastify.post<{ Params: { id: string } }>('/api/tasks/:id/resume', async (request) => {
    const { id } = request.params;
    const runner = taskRunners.get(id);
    if (runner) {
      runner.resume();
    }
    db.prepare("UPDATE tasks SET status = 'running', updated_at = datetime('now') WHERE id = ?").run(id);
    db.prepare("INSERT INTO audit_log (id, task_id, event, actor, payload) VALUES (?, ?, 'task_resumed', 'system', '{}')").run(uuidv4(), id);
    return { success: true };
  });

  // Cancel a task
  fastify.post<{ Params: { id: string } }>('/api/tasks/:id/cancel', async (request) => {
    const { id } = request.params;
    const runner = taskRunners.get(id);
    if (runner) {
      runner.cancel();
    }
    db.prepare("UPDATE tasks SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?").run(id);
    db.prepare("INSERT INTO audit_log (id, task_id, event, actor, payload) VALUES (?, ?, 'task_cancelled', 'system', '{}')").run(uuidv4(), id);
    taskRunners.delete(id);
    return { success: true };
  });

  // Delete a task
  fastify.delete<{ Params: { id: string } }>('/api/tasks/:id', async (request) => {
    const { id } = request.params;
    const runner = taskRunners.get(id);
    if (runner) runner.cancel();
    taskRunners.delete(id);

    db.prepare('DELETE FROM task_steps WHERE task_id = ?').run(id);
    db.prepare('DELETE FROM audit_log WHERE task_id = ?').run(id);
    db.prepare('DELETE FROM snapshots WHERE task_id = ?').run(id);
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);

    return { success: true };
  });
}
