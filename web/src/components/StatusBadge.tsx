import type { RequestStatus } from '../types';

const CONFIG: Record<RequestStatus, { label: string; classes: string }> = {
  draft:      { label: 'Draft',            classes: 'bg-gray-100 text-gray-600' },
  submitted:  { label: 'Submitted',        classes: 'bg-blue-100 text-blue-700' },
  in_review:  { label: 'In Review',        classes: 'bg-amber-100 text-amber-700' },
  approved:   { label: 'Approved',         classes: 'bg-green-100 text-green-700' },
  rejected:   { label: 'Rejected',         classes: 'bg-red-100 text-red-700' },
  completed:  { label: 'Completed',        classes: 'bg-emerald-100 text-emerald-700' },
  cancelled:  { label: 'Cancelled',        classes: 'bg-gray-100 text-gray-500' },
};

export default function StatusBadge({ status }: { status: RequestStatus }) {
  const { label, classes } = CONFIG[status] ?? CONFIG.draft;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${classes}`}>
      {label}
    </span>
  );
}
