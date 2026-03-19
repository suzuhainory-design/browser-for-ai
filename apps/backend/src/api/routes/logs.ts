import { FastifyInstance } from 'fastify';
import Database from 'better-sqlite3';

export async function registerLogRoutes(fastify: FastifyInstance, db: Database.Database) {
  // Get audit logs for a task
  fastify.get<{ Params: { taskId: string }; Querystring: { event?: string; actor?: string; limit?: string } }>('/api/tasks/:taskId/logs', async (request) => {
    const { taskId } = request.params;
    const { event, actor, limit } = request.query;

    let query = 'SELECT * FROM audit_log WHERE task_id = ?';
    const params: any[] = [taskId];

    if (event) {
      query += ' AND event = ?';
      params.push(event);
    }
    if (actor) {
      query += ' AND actor = ?';
      params.push(actor);
    }

    query += ' ORDER BY timestamp DESC';
    if (limit) {
      query += ' LIMIT ?';
      params.push(parseInt(limit, 10));
    }

    const logs = db.prepare(query).all(...params);
    return logs;
  });

  // Get all audit logs (with pagination)
  fastify.get<{ Querystring: { page?: string; limit?: string; taskId?: string } }>('/api/logs', async (request) => {
    const { page = '1', limit = '50', taskId } = request.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    let query = 'SELECT * FROM audit_log';
    const params: any[] = [];

    if (taskId) {
      query += ' WHERE task_id = ?';
      params.push(taskId);
    }

    query += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit, 10), offset);

    const logs = db.prepare(query).all(...params);
    const total = db.prepare('SELECT COUNT(*) as count FROM audit_log' + (taskId ? ' WHERE task_id = ?' : '')).get(...(taskId ? [taskId] : [])) as any;

    return {
      logs,
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        total: total.count,
      },
    };
  });
}
