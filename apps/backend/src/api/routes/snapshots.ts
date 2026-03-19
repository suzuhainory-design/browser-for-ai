import { FastifyInstance } from 'fastify';
import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';

export async function registerSnapshotRoutes(fastify: FastifyInstance, db: Database.Database) {
  // Get snapshots for a task
  fastify.get<{ Params: { taskId: string } }>('/api/tasks/:taskId/snapshots', async (request) => {
    const { taskId } = request.params;
    const snapshots = db.prepare('SELECT id, task_id, step_id, url, title, screenshot_path, created_at FROM snapshots WHERE task_id = ? ORDER BY created_at').all(taskId);
    return snapshots;
  });

  // Get a specific snapshot
  fastify.get<{ Params: { id: string } }>('/api/snapshots/:id', async (request) => {
    const { id } = request.params;
    const snapshot = db.prepare('SELECT * FROM snapshots WHERE id = ?').get(id);
    if (!snapshot) return { error: 'Snapshot not found' };
    return snapshot;
  });

  // Save a snapshot
  fastify.post<{ Body: { taskId: string; stepId?: string; url: string; title?: string; graphJson: string; screenshotPath?: string } }>('/api/snapshots', async (request) => {
    const { taskId, stepId, url, title, graphJson, screenshotPath } = request.body;
    const id = uuidv4();

    db.prepare(`
      INSERT INTO snapshots (id, task_id, step_id, url, title, graph_json, screenshot_path)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, taskId, stepId || null, url, title || null, graphJson, screenshotPath || null);

    db.prepare(`
      INSERT INTO audit_log (id, task_id, step_id, event, actor, payload)
      VALUES (?, ?, ?, 'snapshot_captured', 'system', ?)
    `).run(uuidv4(), taskId, stepId || null, JSON.stringify({ url, title }));

    return { id, taskId };
  });
}
