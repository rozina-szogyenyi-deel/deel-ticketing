import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getRequest, cancelRequest, addComment, decideApproval, getPendingApprovals } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Request, Approval, Comment, AuditEntry } from '../types';
import StatusBadge from '../components/StatusBadge';

export default function RequestDetail() {
  const { id }       = useParams<{ id: string }>();
  const navigate     = useNavigate();
  const location     = useLocation();
  const { user }     = useAuth();

  const [request, setRequest]         = useState<Request | null>(null);
  const [loading, setLoading]         = useState(true);
  const [comment, setComment]         = useState('');
  const [submittingComment, setSubmC] = useState(false);
  const [rejectComment, setRejectC]   = useState('');
  const [showReject, setShowReject]   = useState(false);
  const [pendingApprovalId, setPendingApprovalId] = useState<string | null>(null);
  const [deciding, setDeciding]       = useState(false);
  const [error, setError]             = useState('');

  const justSubmitted = (location.state as { justSubmitted?: boolean } | null)?.justSubmitted;

  const load = () => {
    if (!id) return;
    setLoading(true);
    getRequest(id)
      .then(setRequest)
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  // Check if current user has a pending approval on this request
  useEffect(() => {
    if (!request || !user) return;
    getPendingApprovals().then((approvals) => {
      const mine = approvals.find((a) => a.request_id === request.id);
      setPendingApprovalId(mine?.id ?? null);
    });
  }, [request, user]);

  if (loading) return <div className="text-gray-400 text-sm p-4">Loading…</div>;
  if (!request) return <div className="text-gray-400 text-sm p-4">Request not found.</div>;

  const canCancel =
    (request.requester_id === user?.id || user?.role === 'hr_admin') &&
    ['draft', 'submitted', 'in_review'].includes(request.status);

  const handleCancel = async () => {
    if (!window.confirm('Cancel this request?')) return;
    await cancelRequest(request.id);
    load();
  };

  const handleComment = async () => {
    if (!comment.trim()) return;
    setSubmC(true);
    try {
      await addComment(request.id, comment.trim());
      setComment('');
      load();
    } finally {
      setSubmC(false);
    }
  };

  const handleDecide = async (decision: 'approved' | 'rejected') => {
    if (!pendingApprovalId) return;
    if (decision === 'rejected' && !rejectComment.trim()) {
      setError('A comment is required when rejecting.');
      return;
    }
    setDeciding(true);
    setError('');
    try {
      await decideApproval(
        pendingApprovalId,
        decision,
        decision === 'rejected' ? rejectComment.trim() : undefined
      );
      setShowReject(false);
      setRejectC('');
      load();
    } catch {
      setError('Decision failed. Please try again.');
    } finally {
      setDeciding(false);
    }
  };

  const worker = request.worker ?? null;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-5">
        <button onClick={() => navigate('/requests')} className="hover:text-gray-600">Requests</button>
        <span>/</span>
        <span className="font-mono text-gray-600">{request.tracking_id}</span>
      </div>

      {justSubmitted && (
        <div className="mb-4 rounded-lg bg-green-50 border border-green-200 p-4 text-sm text-green-800 font-medium">
          ✓ Request submitted! Tracking ID: <span className="font-mono">{request.tracking_id}</span>
        </div>
      )}

      {/* Header */}
      <div className="card p-6 mb-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-xl font-bold text-gray-900">{request.request_type_name}</h1>
              <StatusBadge status={request.status} />
            </div>
            <p className="text-sm text-gray-500 font-mono">{request.tracking_id}</p>
          </div>
          <div className="flex gap-2">
            {canCancel && (
              <button onClick={handleCancel} className="btn-danger text-xs">
                Cancel Request
              </button>
            )}
          </div>
        </div>

        {/* Worker context */}
        {worker && (
          <div className="mt-5 pt-4 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Employee</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <LabelValue label="Name"       value={worker.name} />
              <LabelValue label="Current Role"   value={worker.role} />
              <LabelValue label="Department" value={worker.department} />
              <LabelValue label="Salary"     value={`$${Number(worker.salary).toLocaleString()}`} />
              {worker.tenure_years != null && (
                <LabelValue label="Tenure" value={`${worker.tenure_years} yrs`} />
              )}
              <LabelValue label="Start Date" value={new Date(worker.start_date).toLocaleDateString()} />
              {worker.manager_name && (
                <LabelValue label="Manager" value={worker.manager_name} />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Form data */}
      <div className="card p-6 mb-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Request Details</p>
        <FormDataDisplay formData={request.form_data} />
      </div>

      {/* Approval decision panel */}
      {pendingApprovalId && (
        <div className="card p-6 mb-4 border-l-4 border-l-amber-400">
          <p className="font-semibold text-gray-800 mb-3">Your Decision Required</p>
          {error && (
            <p className="text-xs text-red-600 mb-3">{error}</p>
          )}
          {!showReject ? (
            <div className="flex gap-3">
              <button
                className="btn-primary"
                disabled={deciding}
                onClick={() => handleDecide('approved')}
              >
                {deciding ? '…' : '✓ Approve'}
              </button>
              <button
                className="btn-danger"
                onClick={() => setShowReject(true)}
              >
                ✗ Reject
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                className="input min-h-[80px]"
                placeholder="Reason for rejection (required)…"
                value={rejectComment}
                onChange={(e) => setRejectC(e.target.value)}
              />
              <div className="flex gap-2">
                <button
                  className="btn-danger"
                  disabled={deciding || !rejectComment.trim()}
                  onClick={() => handleDecide('rejected')}
                >
                  {deciding ? '…' : 'Confirm Rejection'}
                </button>
                <button className="btn-secondary" onClick={() => { setShowReject(false); setRejectC(''); }}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Approvals timeline */}
      {(request.approvals?.length ?? 0) > 0 && (
        <div className="card p-6 mb-4">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Approvals</p>
          <div className="space-y-3">
            {request.approvals!.map((a) => (
              <ApprovalRow key={a.id} approval={a} />
            ))}
          </div>
        </div>
      )}

      {/* Comments */}
      <div className="card p-6 mb-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Discussion</p>
        {(request.comments?.length ?? 0) === 0 && (
          <p className="text-sm text-gray-400 mb-4">No comments yet.</p>
        )}
        <div className="space-y-3 mb-4">
          {request.comments?.map((c) => (
            <CommentRow key={c.id} comment={c} />
          ))}
        </div>
        <div className="flex gap-2">
          <textarea
            className="input flex-1 min-h-[60px]"
            placeholder="Add a comment…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <button
            className="btn-secondary self-end"
            disabled={!comment.trim() || submittingComment}
            onClick={handleComment}
          >
            Post
          </button>
        </div>
      </div>

      {/* Audit log */}
      {(request.audit?.length ?? 0) > 0 && (
        <div className="card p-6">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Audit Log</p>
          <div className="space-y-1">
            {request.audit!.map((entry) => (
              <AuditRow key={entry.id} entry={entry} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function LabelValue({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="font-medium text-gray-800">{value}</p>
    </div>
  );
}

function FormDataDisplay({ formData }: { formData: Record<string, unknown> }) {
  const entries = Object.entries(formData);
  if (entries.length === 0) return <p className="text-sm text-gray-400">No data.</p>;
  return (
    <div className="space-y-3">
      {entries.map(([key, val]) => (
        <div key={key}>
          <p className="text-xs text-gray-400 capitalize">{key.replace(/_/g, ' ')}</p>
          <p className="text-sm text-gray-800 whitespace-pre-wrap">
            {Array.isArray(val) ? (val as string[]).join(', ') : String(val ?? '—')}
          </p>
        </div>
      ))}
    </div>
  );
}

function ApprovalRow({ approval }: { approval: Approval }) {
  const icon =
    approval.status === 'approved' ? '✓' : approval.status === 'rejected' ? '✗' : '·';
  const color =
    approval.status === 'approved'
      ? 'text-green-600 bg-green-50 border-green-200'
      : approval.status === 'rejected'
      ? 'text-red-600 bg-red-50 border-red-200'
      : 'text-amber-600 bg-amber-50 border-amber-200';

  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg border ${color}`}>
      <span className="font-bold text-sm mt-0.5">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">
          Stage {approval.stage_order} · {approval.approver_name ?? 'Approver'}
        </p>
        <p className="text-xs capitalize">{approval.status}</p>
        {approval.comments && (
          <p className="text-xs mt-1 italic opacity-80">{approval.comments}</p>
        )}
      </div>
      {approval.decided_at && (
        <span className="text-xs opacity-60 flex-shrink-0">
          {new Date(approval.decided_at).toLocaleDateString()}
        </span>
      )}
    </div>
  );
}

function CommentRow({ comment }: { comment: Comment }) {
  return (
    <div className="flex gap-3">
      <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-500 flex-shrink-0">
        {(comment.author_name ?? 'U').split(' ').map((n) => n[0]).join('')}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-sm font-medium text-gray-800">{comment.author_name}</span>
          <span className="text-xs text-gray-400">
            {new Date(comment.created_at).toLocaleString()}
          </span>
        </div>
        <p className="text-sm text-gray-700 whitespace-pre-wrap">{comment.content}</p>
      </div>
    </div>
  );
}

function AuditRow({ entry }: { entry: AuditEntry }) {
  return (
    <div className="flex items-center gap-2 text-xs text-gray-500">
      <span className="text-gray-300">|</span>
      <span className="font-mono">{new Date(entry.created_at).toLocaleString()}</span>
      <span className="font-medium text-gray-700">{entry.actor_name}</span>
      <span className="capitalize">{entry.action.replace(/_/g, ' ')}</span>
    </div>
  );
}
