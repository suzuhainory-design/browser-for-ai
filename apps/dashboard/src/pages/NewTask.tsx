import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, NewTaskPayload } from '../lib/api';

interface StepInput {
  actionType: string;
  actionTarget: string;
  actionParams: string;
  requiresApproval: boolean;
}

export default function NewTask() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startUrl, setStartUrl] = useState('');
  const [steps, setSteps] = useState<StepInput[]>([
    { actionType: 'navigate', actionTarget: '', actionParams: '{}', requiresApproval: false },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const addStep = () => {
    setSteps([...steps, { actionType: 'click', actionTarget: '', actionParams: '{}', requiresApproval: false }]);
  };

  const removeStep = (index: number) => {
    setSteps(steps.filter((_, i) => i !== index));
  };

  const updateStep = (index: number, field: keyof StepInput, value: string | boolean) => {
    const updated = [...steps];
    updated[index] = { ...updated[index], [field]: value };
    setSteps(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const payload: NewTaskPayload = {
        name,
        description: description || undefined,
        startUrl,
        steps: steps.map((step) => {
          let params: Record<string, unknown> = {};
          try {
            params = JSON.parse(step.actionParams || '{}');
          } catch {}

          // Add URL param for navigate actions
          if (step.actionType === 'navigate' && step.actionTarget) {
            params.url = step.actionTarget;
          }

          return {
            action: {
              type: step.actionType,
              target: step.actionTarget || undefined,
              params: Object.keys(params).length > 0 ? params : undefined,
            },
            requiresApproval: step.requiresApproval,
          };
        }),
      };

      const result = await api.createTask(payload);
      navigate(`/tasks/${result.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  const ACTION_TYPES = ['navigate', 'click', 'type', 'select', 'check', 'uncheck', 'wait_for', 'extract'];

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">New Task</h2>
        <p className="text-sm text-gray-500 mt-1">Define a browser automation task with action steps</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Task Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
              placeholder="e.g., Search for products"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input"
              rows={2}
              placeholder="What does this task do?"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start URL</label>
            <input
              type="url"
              value={startUrl}
              onChange={(e) => setStartUrl(e.target.value)}
              className="input"
              placeholder="https://example.com"
              required
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold text-gray-900">Steps</h3>
            <button type="button" onClick={addStep} className="btn-secondary text-sm">
              + Add Step
            </button>
          </div>

          <div className="space-y-3">
            {steps.map((step, index) => (
              <div key={index} className="card">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-500">Step {index + 1}</span>
                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeStep(index)}
                      className="text-red-500 text-sm hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Action</label>
                    <select
                      value={step.actionType}
                      onChange={(e) => updateStep(index, 'actionType', e.target.value)}
                      className="input text-sm"
                    >
                      {ACTION_TYPES.map((type) => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Target / URL</label>
                    <input
                      type="text"
                      value={step.actionTarget}
                      onChange={(e) => updateStep(index, 'actionTarget', e.target.value)}
                      className="input text-sm"
                      placeholder="element id or URL"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Params (JSON)</label>
                    <input
                      type="text"
                      value={step.actionParams}
                      onChange={(e) => updateStep(index, 'actionParams', e.target.value)}
                      className="input text-sm"
                      placeholder='{"text": "hello"}'
                    />
                  </div>
                </div>
                <div className="mt-2">
                  <label className="flex items-center space-x-2 text-sm text-gray-600">
                    <input
                      type="checkbox"
                      checked={step.requiresApproval}
                      onChange={(e) => updateStep(index, 'requiresApproval', e.target.checked)}
                      className="rounded"
                    />
                    <span>Requires approval</span>
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div className="flex items-center space-x-3">
          <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-50">
            {submitting ? 'Creating...' : 'Create Task'}
          </button>
          <button type="button" onClick={() => navigate('/tasks')} className="btn-secondary">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
