import { useNavigate } from 'react-router-dom';
import type { Request } from '../types';
import StatusBadge from './StatusBadge';

export default function RequestCard({ request }: { request: Request }) {
  const navigate = useNavigate();
  const submittedDate = request.submitted_at
    ? new Date(request.submitted_at).toLocaleDateString()
    : new Date(request.created_at).toLocaleDateString();

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/requests/${request.id}`)}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/requests/${request.id}`)}
      className="card p-4 hover:shadow-md transition-shadow cursor-pointer"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-gray-400">{request.tracking_id}</span>
            <StatusBadge status={request.status} />
          </div>
          <p className="font-medium text-gray-900 truncate">{request.request_type_name}</p>
          <p className="text-sm text-gray-500 mt-0.5">
            Worker: <span className="font-medium text-gray-700">{request.worker_name}</span>
            {request.worker_role && <> · {request.worker_role}</>}
          </p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-xs text-gray-400">{submittedDate}</p>
          {request.requester_name && (
            <p className="text-xs text-gray-500 mt-1">by {request.requester_name}</p>
          )}
        </div>
      </div>
    </div>
  );
}
