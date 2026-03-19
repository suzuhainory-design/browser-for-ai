import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, Task } from '../lib/api';
import StatusBadge from '../components/StatusBadge';
import ActionTimeline from '../components/ActionTimeline';
import BrowserPreview from '../components/BrowserPreview';

export default function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);

  const loadTask = useCallback(async () => {
    if (!id) return;
    try {
      const data = await api.getTask(id);
      setTask(data);
    } catch (err) {
      console.error('Failed to load task:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTask();
    const interval = setInterval(loadTask, 2000);
    return () => clearInterval(interval);
  }, [loadTask]);

  const handleStart = async () => {
    if (!id) return;
    await api.startTask(id);
    loadTask();
  };

  const handlePause = async () => {
    if (!id) return;
    await api.pauseTask(id);
    loadTask();
  };

  const handleResume = async () => {
    if (!id) return;
    await api.resumeTask(id);
    loadTask();
  };

  const handleCancel = async () => {
    if (!id) return;
    if (!confirm('Cancel this task?')) return;
    await api.cancelTask(id);
    loadTask();
  };

  if (loading) return <div className="text-center py-12 text-gray-400">Loading...</div>;
  if (!task) return <div className="text-center py-12 text-gray-400">Task not found</div>;

  const isRunning = task.status === 'running';
  const isPaused = task.status === 'paused';
  const isPending = task.status === 'pending';
  const isFinished = ['completed', 'failed', 'cancelled'].includes(task.status);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <button onClick={() => navigate('/tasks')} className="text-sm text-gray-500 hover:text-gray-700 mb-2">
            ← Back to Tasks
          </button>
          <h2 className="text-2xl font-bold text-gray-900">{task.name}</h2>
          <div className="flex items-center space-x-3 mt-2">
            <StatusBadge status={task.status} />
            <span className="text-sm text-gray-500">{task.start_url}</span>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {isPending && (
            <button onClick={handleStart} className="btn-success">Start</button>
          )}
          {isRunning && (
            <>
              <button onClick={handlePause} className="btn-warning">Pause</button>
              <button onClick={handleCancel} className="btn-danger">Cancel</button>
            </>
          )}
          {isPaused && (
            <>
              <button onClick={handleResume} className="btn-success">Resume</button>
              <button onClick={handleCancel} className="btn-danger">Cancel</button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Steps</h3>
            <ActionTimeline
              steps={task.steps || []}
              currentStepIndex={task.current_step_index}
            />
          </div>

          {task.error && (
            <div className="card border-red-200 bg-red-50">
              <h3 className="text-sm font-semibold text-red-700 mb-2">Error</h3>
              <p className="text-sm text-red-600">{task.error}</p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <BrowserPreview taskId={task.id} url={task.start_url} />

          <div className="card">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Details</h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-500">Created</dt>
                <dd className="text-gray-900">{new Date(task.created_at).toLocaleString()}</dd>
              </div>
              {task.started_at && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Started</dt>
                  <dd className="text-gray-900">{new Date(task.started_at).toLocaleString()}</dd>
                </div>
              )}
              {task.completed_at && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Completed</dt>
                  <dd className="text-gray-900">{new Date(task.completed_at).toLocaleString()}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-gray-500">Steps</dt>
                <dd className="text-gray-900">{task.steps?.length || 0}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
