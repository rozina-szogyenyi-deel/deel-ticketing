import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRequests, getPendingApprovals } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Request, Approval } from '../types';
import StatCard from '../components/StatCard';
import RequestCard from '../components/RequestCard';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [myRequests, setMyRequests]       = useState<Request[]>([]);
  const [pendingApprovals, setPending]    = useState<Approval[]>([]);
  const [loading, setLoading]             = useState(true);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      getRequests({ mine: true }),
      getPendingApprovals(),
    ]).then(([reqs, approvals]) => {
      setMyRequests(reqs);
      setPending(approvals);
    }).finally(() => setLoading(false));
  }, [user]);

  const inReview    = myRequests.filter((r) => r.status === 'in_review').length;
  const approved    = myRequests.filter((r) => r.status === 'approved').length;
  const completed   = myRequests.filter((r) => r.status === 'completed').length;
  const recent      = myRequests.slice(0, 5);

  if (loading) return <div className="text-gray-400 text-sm p-4">Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          Hello, {user?.name?.split(' ')[0]} 👋
        </h1>
        <button className="btn-primary" onClick={() => navigate('/requests/new')}>
          + New Request
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="My Requests" value={myRequests.length} />
        <StatCard
          title="Pending Approvals"
          value={pendingApprovals.length}
          sub={pendingApprovals.length > 0 ? 'Action required' : undefined}
          className={pendingApprovals.length > 0 ? 'border-amber-300' : ''}
        />
        <StatCard title="In Review" value={inReview} />
        <StatCard title="Approved / Done" value={approved + completed} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent requests */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-gray-800">My Recent Requests</h2>
            <button
              onClick={() => navigate('/requests')}
              className="text-xs text-deel-blue hover:underline"
            >
              View all
            </button>
          </div>
          {recent.length === 0 ? (
            <div className="card p-8 text-center text-gray-400 text-sm">
              No requests yet.{' '}
              <button
                onClick={() => navigate('/requests/new')}
                className="text-deel-blue hover:underline"
              >
                Create your first one.
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {recent.map((r) => (
                <RequestCard key={r.id} request={r} />
              ))}
            </div>
          )}
        </section>

        {/* Pending approvals */}
        {(user?.role === 'hr_admin' || user?.role === 'manager') && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-gray-800">Pending Approvals</h2>
              <button
                onClick={() => navigate('/approvals')}
                className="text-xs text-deel-blue hover:underline"
              >
                View all
              </button>
            </div>
            {pendingApprovals.length === 0 ? (
              <div className="card p-8 text-center text-gray-400 text-sm">
                No pending approvals. You're all caught up!
              </div>
            ) : (
              <div className="space-y-3">
                {pendingApprovals.slice(0, 5).map((a) => (
                  <div
                    key={a.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/requests/${a.request_id}`)}
                    onKeyDown={(e) => e.key === 'Enter' && navigate(`/requests/${a.request_id}`)}
                    className="card p-4 hover:shadow-md transition-shadow cursor-pointer border-l-4 border-l-amber-400"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-mono text-gray-400">{a.tracking_id}</p>
                        <p className="font-medium text-gray-900 text-sm">{a.request_type_name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Worker: {a.worker_name} · {a.requester_name}
                        </p>
                      </div>
                      <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                        Action needed
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
