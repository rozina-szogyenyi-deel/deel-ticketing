import { getAll, getById, findMany, insertOne, updateOne, updateWhere } from '../db';
import type { ApprovalPolicy, ApprovalStage, Approval, Request as TicketRequest, User } from '../types';

/**
 * Look up the approval policy for the request type and create
 * the initial approval rows for stage 1.
 */
export function createApprovalsForRequest(
  requestId: string,
  requestTypeId: string
): void {
  const rt = getById<{ id: string; approval_policy_id: string }>('request_types', requestTypeId);
  if (!rt) throw new Error(`Request type ${requestTypeId} not found`);

  const policy = getById<ApprovalPolicy>('approval_policies', rt.approval_policy_id);
  if (!policy) throw new Error(`Approval policy ${rt.approval_policy_id} not found`);

  const stages: ApprovalStage[] = policy.stages;
  if (!stages.length) return;

  createApprovalsForStage(requestId, stages[0]);
}

function createApprovalsForStage(requestId: string, stage: ApprovalStage): void {
  const approvers = getAll<User>('users').filter((u) => u.role === stage.approver_role);
  if (!approvers.length) {
    console.warn(`No users with role "${stage.approver_role}" for stage ${stage.order}`);
    return;
  }
  for (const approver of approvers) {
    insertOne<Approval>('approvals', {
      request_id:  requestId,
      stage_order: stage.order,
      approver_id: approver.id,
      status:      'pending',
      comments:    null,
      decided_at:  null,
    } as Omit<Approval, 'created_at' | 'updated_at'>);
  }
}

/**
 * Called after an approver decides. Advances to the next stage or
 * marks the request approved/rejected.
 */
export function advanceOrCompleteRequest(
  requestId: string,
  currentStage: number,
  decision: 'approved' | 'rejected'
): void {
  if (decision === 'rejected') {
    updateOne<TicketRequest>('requests', requestId, { status: 'rejected' });
    updateWhere<Approval>('approvals',
      (a) => a.request_id === requestId && a.status === 'pending',
      { status: 'rejected', comments: 'Request was rejected at a previous stage', decided_at: new Date().toISOString() }
    );
    return;
  }

  const rt = getById<{ id: string; approval_policy_id: string }>(
    'request_types',
    getById<TicketRequest>('requests', requestId)?.request_type_id ?? ''
  );
  if (!rt) return;

  const policy = getById<ApprovalPolicy>('approval_policies', rt.approval_policy_id);
  if (!policy) return;

  const stages: ApprovalStage[] = policy.stages;
  const currentStageDef = stages.find((s) => s.order === currentStage);
  if (!currentStageDef) return;

  // Count decisions on the current stage
  const stageApprovals = findMany<Approval>('approvals',
    (a) => a.request_id === requestId && a.stage_order === currentStage
  );
  const approvedCount = stageApprovals.filter((a) => a.status === 'approved').length;
  const totalCount    = stageApprovals.length;

  const stageComplete =
    currentStageDef.approval_type === 'any_required'
      ? approvedCount >= 1
      : approvedCount === totalCount;

  if (!stageComplete) return;

  // Close any_required: auto-approve remaining pending on this stage
  updateWhere<Approval>('approvals',
    (a) => a.request_id === requestId && a.stage_order === currentStage && a.status === 'pending',
    { status: 'approved', decided_at: new Date().toISOString(), comments: 'Stage satisfied by another approver' }
  );

  const nextStage = stages.find((s) => s.order === currentStage + 1);
  if (nextStage) {
    createApprovalsForStage(requestId, nextStage);
  } else {
    updateOne<TicketRequest>('requests', requestId, { status: 'approved' });
  }
}

/** Returns the next pending stage number for a request, or null. */
export function getNextPendingStage(requestId: string): number | null {
  const pending = findMany<Approval>('approvals',
    (a) => a.request_id === requestId && a.status === 'pending'
  );
  if (!pending.length) return null;
  return Math.min(...pending.map((a) => a.stage_order));
}
