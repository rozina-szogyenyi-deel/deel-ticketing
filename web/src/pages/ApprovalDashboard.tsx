import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPendingApprovals, decideApproval } from '../lib/api';
import type { Approval } from '../types';

export default function ApprovalDashboard() {
  const navigate                  = useNavigate();
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading]     = useState(true);
  const [decidingId, setDeciding] = useState<string | null>(null);
  const [rejectingId, setRejecting] = useState<string | null>(null);
  const [rejectComment, setRejectComment] = useState('');
  const [error, setError]         = useState('');

  const load = () => {
    setLoading(true);
    getPendingApprovals().then(setApprovals).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDecide = async (id: string, decision: 'approved' | 'rejected', comment?: string) => {
    setDeciding(id);
    setError('');
    try {
      await decideApproval(id, decision, comment);
      setRejecting(null);
      setRejectComment('');
      load();
    } catch {
      setError('Decision failed. Please try again.');
    } finally {
      setDeciding(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pending Approvals</h1>
        <span className="text-sm text-gray-500">
          {approvals.length} pending
        </span>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-gray-400 text-sm">Loading…</div>
      ) : approvals.length === 0 ? (
        <div className="card p-12 text-center text-gray-400">
          <p className="text-2xl mb-2">✓</p>
          <p className="font-medium">All caught up!</p>
          <p className="text-sm mt-1">No pending approvals.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {approvals.map((a) => (
            <div key={a.id} className="card p-5 border-l-4 border-l-amber-400">
              <div className="flex flex-wrap items-start gap-4 justify-between">
                {/* Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-mono text-xs text-gray-400">{a.tracking_id}</span>
                    <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                      Stage {a.stage_order}
                    </span>
                  </div>
                  <button
                    onClick={() => navigate(`/requests/${a.request_id}`)}
                    className="font-semibold text-gray-900 hover:text-deel-blue text-left"
                  >
                    {a.request_type_name}
                  </button>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-1 text-sm">
                    <LabelValue label="Worker"     value={a.worker_name ?? '—'} />
                    <LabelValue label="Role"       value={a.worker_role ?? '—'} />
                    <LabelValue label="Department" value={a.worker_department ?? '—'} />
                    <LabelValue label="Requested by" value={a.requester_name ?? '—'} />
                    <LabelValue label="Submitted"  value={a.submitted_at ? new Date(a.submitted_at).toLocaleDateString() : '—'} />
                  </div>

                  {/* Key changes preview */}
                  {a.form_data && Object.keys(a.form_data).length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500">
                      {Object.entries(a.form_data)
                        .filter(([k]) => !k.startsWith('banner'))
                        .slice(0, 3)
                        .map(([k, v]) => (
                          <span key={k} className="mr-4">
                            <span className="font-medium text-gray-600 capitalize">{k.replace(/_/g, ' ')}:</span>{' '}
                            {String(v)}
                          </span>
                        ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 items-end">
                  {rejectingId === a.id ? (
                    <div className="flex flex-col gap-2 w-60">
                      <textarea
                        className="input text-xs min-h-[60px]"
                        placeholder="Rejection reason (required)"
                        value={rejectComment}
                        onChange={(e) => setRejectComment(e.target.value)}
                        autoFocus
                      />
                      <div className="flex gap-2 justify-end">
                        <button
                          className="btn-secondary text-xs"
                          onClick={() => { setRejecting(null); setRejectComment(''); }}
                        >
                          Cancel
                        </button>
                        <button
                          className="btn-danger text-xs"
                          disabled={decidingId === a.id || !rejectComment.trim()}
                          onClick={() => handleDecide(a.id, 'rejected', rejectComment.trim())}
                        >
                          Confirm Reject
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        className="btn-secondary text-xs"
                        onClick={() => navigate(`/requests/${a.request_id}`)}
                      >
                        View
                      </button>
                      <button
                        className="btn-primary text-xs"
                        disabled={decidingId === a.id}
                        onClick={() => handleDecide(a.id, 'approved')}
                      >
                        {decidingId === a.id ? '…' : '✓ Approve'}
                      </button>
                      <button
                        className="btn-danger text-xs"
                        onClick={() => setRejecting(a.id)}
                      >
                        ✗ Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function LabelValue({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-gray-400 text-xs">{label}: </span>
      <span className="text-gray-700 text-xs font-medium">{value}</span>
    </div>
  );
}
