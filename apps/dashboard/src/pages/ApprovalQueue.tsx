import { useState, useEffect } from 'react';
import { api, Approval } from '../lib/api';

export default function ApprovalQueue() {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);

  const loadApprovals = async () => {
    try {
      const data = await api.getPendingApprovals();
      setApprovals(data);
    } catch (err) {
      console.error('Failed to load approvals:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApprovals();
    const interval = setInterval(loadApprovals, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleApprove = async (id: string) => {
    await api.approve(id, 'human');
    loadApprovals();
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Reason for rejection (optional):');
    await api.reject(id, 'human', reason || undefined);
    loadApprovals();
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Approval Queue</h2>
        <p className="text-sm text-gray-500 mt-1">Review and approve high-risk actions</p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : approvals.length === 0 ? (
        <div className="card text-center py-12">
          <div className="text-green-500 text-4xl mb-3">
            <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="text-gray-500">No pending approvals</p>
        </div>
      ) : (
        <div className="space-y-4">
          {approvals.map((approval) => (
            <div key={approval.id} className="card border-l-4 border-l-amber-400">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">{approval.task_name}</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Action: <code className="bg-gray-100 px-1 rounded">{approval.action_type}</code>
                    {approval.action_target && (
                      <span className="ml-1">on <code className="bg-gray-100 px-1 rounded">{approval.action_target}</code></span>
                    )}
                  </p>
                  {approval.action_params && (
                    <pre className="text-xs text-gray-400 mt-2 bg-gray-50 p-2 rounded overflow-x-auto">
                      {approval.action_params}
                    </pre>
                  )}
                  <p className="text-xs text-gray-400 mt-2">
                    Requested: {new Date(approval.requested_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <button onClick={() => handleApprove(approval.id)} className="btn-success text-sm">
                    Approve
                  </button>
                  <button onClick={() => handleReject(approval.id)} className="btn-danger text-sm">
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
