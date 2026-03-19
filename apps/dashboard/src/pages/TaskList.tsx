import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, Task } from '../lib/api';
import StatusBadge from '../components/StatusBadge';

export default function TaskList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTasks = async () => {
    try {
      const data = await api.getTasks();
      setTasks(data);
    } catch (err) {
      console.error('Failed to load tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
    const interval = setInterval(loadTasks, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this task?')) return;
    await api.deleteTask(id);
    loadTasks();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Tasks</h2>
          <p className="text-sm text-gray-500 mt-1">Manage and monitor browser automation tasks</p>
        </div>
        <Link to="/tasks/new" className="btn-primary">
          New Task
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading tasks...</div>
      ) : tasks.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-400 mb-4">No tasks yet</p>
          <Link to="/tasks/new" className="btn-primary">
            Create your first task
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <Link
              key={task.id}
              to={`/tasks/${task.id}`}
              className="card block hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">{task.name}</h3>
                  <p className="text-sm text-gray-500 mt-1">{task.start_url}</p>
                </div>
                <div className="flex items-center space-x-3">
                  <StatusBadge status={task.status} />
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      handleDelete(task.id);
                    }}
                    className="text-gray-400 hover:text-red-500 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <div className="flex items-center space-x-4 mt-3 text-xs text-gray-400">
                <span>Created: {new Date(task.created_at).toLocaleString()}</span>
                {task.started_at && <span>Started: {new Date(task.started_at).toLocaleString()}</span>}
                {task.completed_at && <span>Completed: {new Date(task.completed_at).toLocaleString()}</span>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
