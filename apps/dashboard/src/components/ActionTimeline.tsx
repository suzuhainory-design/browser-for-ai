import StatusBadge from './StatusBadge';

interface Step {
  id: string;
  step_index: number;
  action_type: string;
  action_target?: string;
  status: string;
  approval_status?: string;
  result_success?: number;
  result_error_message?: string;
  result_duration?: number;
}

interface ActionTimelineProps {
  steps: Step[];
  currentStepIndex?: number;
}

export default function ActionTimeline({ steps, currentStepIndex = -1 }: ActionTimelineProps) {
  return (
    <div className="space-y-3">
      {steps.map((step, idx) => (
        <div
          key={step.id}
          className={`flex items-start space-x-3 p-3 rounded-lg transition-colors ${
            idx === currentStepIndex ? 'bg-mimo-light border border-mimo-primary/20' : 'bg-gray-50'
          }`}
        >
          <div className="flex-shrink-0 mt-0.5">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                step.status === 'completed'
                  ? 'bg-green-100 text-green-600'
                  : step.status === 'failed'
                  ? 'bg-red-100 text-red-600'
                  : step.status === 'running'
                  ? 'bg-blue-100 text-blue-600 animate-pulse'
                  : 'bg-gray-200 text-gray-500'
              }`}
            >
              {step.step_index + 1}
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-900">
                {step.action_type}
                {step.action_target && (
                  <span className="text-gray-400 font-normal ml-1">→ {step.action_target}</span>
                )}
              </p>
              <StatusBadge status={step.status} />
            </div>
            {step.result_error_message && (
              <p className="text-xs text-red-500 mt-1">{step.result_error_message}</p>
            )}
            {step.result_duration && (
              <p className="text-xs text-gray-400 mt-1">{step.result_duration}ms</p>
            )}
            {step.approval_status && step.approval_status !== 'approved' && (
              <p className="text-xs text-amber-500 mt-1">Approval: {step.approval_status}</p>
            )}
          </div>
        </div>
      ))}
      {steps.length === 0 && (
        <p className="text-sm text-gray-400 text-center py-8">No steps defined</p>
      )}
    </div>
  );
}
