import { useState, useEffect } from 'react';
import { api, AuditEntry } from '../lib/api';

const EVENT_COLORS: Record<string, string> = {
  task_created: 'bg-blue-100 text-blue-700',
  task_started: 'bg-green-100 text-green-700',
  task_paused: 'bg-yellow-100 text-yellow-700',
  task_resumed: 'bg-green-100 text-green-700',
  task_completed: 'bg-green-100 text-green-700',
  task_failed: 'bg-red-100 text-red-700',
  task_cancelled: 'bg-gray-100 text-gray-700',
  step_started: 'bg-blue-50 text-blue-600',
  step_completed: 'bg-green-50 text-green-600',
  step_failed: 'bg-red-50 text-red-600',
  snapshot_captured: 'bg-purple-100 text-purple-700',
  approval_requested: 'bg-amber-100 text-amber-700',
  approval_granted: 'bg-green-100 text-green-700',
  approval_rejected: 'bg-red-100 text-red-700',
};

export default function AuditLog() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filterEvent, setFilterEvent] = useState('');
  const limit = 20;

  const loadLogs = async () => {
    try {
      const data = await api.getAllLogs({ page, limit, taskId: undefined });
      setLogs(data.logs || []);
      setTotal(data.pagination?.total || 0);
    } catch (err) {
      console.error('Failed to load logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [page]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Audit Log</h2>
          <p className="text-sm text-gray-500 mt-1">Complete history of all task events</p>
        </div>
        <div className="flex items-center space-x-2">
          <select
            value={filterEvent}
            onChange={(e) => setFilterEvent(e.target.value)}
            className="input w-48"
          >
            <option value="">All events</option>
            <option value="task_created">Task Created</option>
            <option value="task_started">Task Started</option>
            <option value="task_completed">Task Completed</option>
            <option value="task_failed">Task Failed</option>
            <option value="step_completed">Step Completed</option>
            <option value="approval_granted">Approval Granted</option>
            <option value="approval_rejected">Approval Rejected</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : (
        <>
          <div className="card overflow-hidden p-0">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Event</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actor</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Task ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {logs
                  .filter((log) => !filterEvent || log.event === filterEvent)
                  .map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`badge text-xs ${EVENT_COLORS[log.event] || 'bg-gray-100 text-gray-600'}`}>
                          {log.event}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">{log.actor}</td>
                      <td className="px-4 py-3 text-xs text-gray-400 font-mono">
                        {log.task_id?.substring(0, 8)}...
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">
                        <code className="bg-gray-50 px-1 rounded text-xs">
                          {typeof log.payload === 'string' ? log.payload.substring(0, 100) : JSON.stringify(log.payload).substring(0, 100)}
                        </code>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {logs.length === 0 && (
              <div className="text-center py-8 text-gray-400 text-sm">No log entries</div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-gray-500">
                Showing {(page - 1) * limit + 1}-{Math.min(page * limit, total)} of {total}
              </p>
              <div className="flex space-x-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="btn-secondary text-sm disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="btn-secondary text-sm disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
