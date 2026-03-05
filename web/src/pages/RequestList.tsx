import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRequests } from '../lib/api';
import type { Request, RequestStatus } from '../types';
import RequestCard from '../components/RequestCard';

const ALL_STATUSES: { value: RequestStatus | ''; label: string }[] = [
  { value: '',           label: 'All statuses' },
  { value: 'draft',      label: 'Draft' },
  { value: 'in_review',  label: 'In Review' },
  { value: 'approved',   label: 'Approved' },
  { value: 'rejected',   label: 'Rejected' },
  { value: 'completed',  label: 'Completed' },
  { value: 'cancelled',  label: 'Cancelled' },
];

export default function RequestList() {
  const navigate             = useNavigate();
  const [requests, setReqs]  = useState<Request[]>([]);
  const [status, setStatus]  = useState<string>('');
  const [mine, setMine]      = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getRequests({ status: status || undefined, mine: mine || undefined })
      .then(setReqs)
      .finally(() => setLoading(false));
  }, [status, mine]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Requests</h1>
        <button className="btn-primary" onClick={() => navigate('/requests/new')}>
          + New Request
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <select
          className="input max-w-[180px]"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {ALL_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={mine}
            onChange={(e) => setMine(e.target.checked)}
            className="rounded border-gray-300 text-deel-blue focus:ring-deel-blue"
          />
          Only mine
        </label>
        <span className="text-xs text-gray-400">{requests.length} result{requests.length !== 1 ? 's' : ''}</span>
      </div>

      {loading ? (
        <div className="text-gray-400 text-sm">Loading…</div>
      ) : requests.length === 0 ? (
        <div className="card p-12 text-center text-gray-400">
          <p className="text-lg font-medium mb-2">No requests found</p>
          <p className="text-sm">Try changing your filters or create a new request.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <RequestCard key={r.id} request={r} />
          ))}
        </div>
      )}
    </div>
  );
}
