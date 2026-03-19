const statusConfig: Record<string, { className: string; label: string }> = {
  pending: { className: 'badge-gray', label: 'Pending' },
  running: { className: 'badge-info', label: 'Running' },
  paused: { className: 'badge-warning', label: 'Paused' },
  completed: { className: 'badge-success', label: 'Completed' },
  failed: { className: 'badge-danger', label: 'Failed' },
  cancelled: { className: 'badge-gray', label: 'Cancelled' },
  skipped: { className: 'badge-gray', label: 'Skipped' },
  approved: { className: 'badge-success', label: 'Approved' },
  rejected: { className: 'badge-danger', label: 'Rejected' },
};

export default function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || { className: 'badge-gray', label: status };
  return <span className={config.className}>{config.label}</span>;
}
