import { FastifyInstance } from 'fastify';
import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';

export async function registerApprovalRoutes(fastify: FastifyInstance, db: Database.Database) {
  // Get pending approvals
  fastify.get('/api/approvals/pending', async () => {
    const approvals = db.prepare(`
      SELECT a.*, t.name as task_name, ts.action_type, ts.action_target, ts.action_params
      FROM approvals a
      JOIN tasks t ON a.task_id = t.id
      JOIN task_steps ts ON a.step_id = ts.id
      WHERE a.status = 'pending'
      ORDER BY a.requested_at ASC
    `).all();
    return approvals;
  });

  // Approve a step
  fastify.post<{ Params: { id: string }; Body: { resolver?: string } }>('/api/approvals/:id/approve', async (request) => {
    const { id } = request.params;
    const { resolver = 'human' } = request.body;

    const approval = db.prepare('SELECT * FROM approvals WHERE id = ? AND status = ?').get(id, 'pending') as any;
    if (!approval) return { error: 'Approval not found or already resolved' };

    db.prepare(`
      UPDATE approvals SET status = 'approved', resolved_at = datetime('now'), resolver = ? WHERE id = ?
    `).run(resolver, id);

    db.prepare(`
      UPDATE task_steps SET approval_status = 'approved' WHERE id = ?
    `).run(approval.step_id);

    db.prepare(`
      INSERT INTO audit_log (id, task_id, step_id, event, actor, payload)
      VALUES (?, ?, ?, 'approval_granted', ?, '{}')
    `).run(uuidv4(), approval.task_id, approval.step_id, resolver);

    return { success: true };
  });

  // Reject a step
  fastify.post<{ Params: { id: string }; Body: { resolver?: string; reason?: string } }>('/api/approvals/:id/reject', async (request) => {
    const { id } = request.params;
    const { resolver = 'human', reason } = request.body;

    const approval = db.prepare('SELECT * FROM approvals WHERE id = ? AND status = ?').get(id, 'pending') as any;
    if (!approval) return { error: 'Approval not found or already resolved' };

    db.prepare(`
      UPDATE approvals SET status = 'rejected', resolved_at = datetime('now'), resolver = ? WHERE id = ?
    `).run(resolver, id);

    db.prepare(`
      UPDATE task_steps SET approval_status = 'rejected' WHERE id = ?
    `).run(approval.step_id);

    db.prepare(`
      INSERT INTO audit_log (id, task_id, step_id, event, actor, payload)
      VALUES (?, ?, ?, 'approval_rejected', ?, ?)
    `).run(uuidv4(), approval.task_id, approval.step_id, resolver, JSON.stringify({ reason }));

    return { success: true };
  });
}
