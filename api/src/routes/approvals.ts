import { Router } from 'express';
import { getAll, getById, findMany, updateOne, insertOne } from '../db';
import { authenticate } from '../middleware/auth';
import { advanceOrCompleteRequest } from '../services/approvalService';
import { notify } from '../services/notificationService';
import type { Approval, Request as TicketRequest, RequestType, Worker, User, AuditEntry } from '../types';

const router = Router();

/**
 * GET /api/approvals/pending
 * Returns all pending approval rows for the current user, enriched with request info.
 */
router.get('/pending', authenticate, (req, res, next) => {
  try {
    const pending = findMany<Approval>('approvals',
      (a) => a.approver_id === req.currentUser.id && a.status === 'pending'
    ).sort((a, b) => a.created_at.localeCompare(b.created_at));

    const requests  = getAll<TicketRequest>('requests');
    const rts       = getAll<RequestType>('request_types');
    const workers   = getAll<Worker>('workers');
    const users     = getAll<User>('users');

    const enriched = pending.map((a) => {
      const request = requests.find((r) => r.id === a.request_id);
      const rt      = rts.find((rt) => rt.id === request?.request_type_id);
      const worker  = workers.find((w) => w.id === request?.worker_id);
      const requester = users.find((u) => u.id === request?.requester_id);
      return {
        ...a,
        tracking_id:       request?.tracking_id ?? '',
        request_status:    request?.status ?? '',
        form_data:         request?.form_data ?? {},
        submitted_at:      request?.submitted_at ?? null,
        request_type_name: rt?.name ?? '',
        worker_name:       worker?.name ?? '',
        worker_role:       worker?.role ?? '',
        worker_department: worker?.department ?? '',
        requester_name:    requester?.name ?? '',
      };
    });
    res.json(enriched);
  } catch (err) { next(err); }
});

/**
 * GET /api/approvals/request/:requestId
 */
router.get('/request/:requestId', authenticate, (req, res, next) => {
  try {
    const users = getAll<User>('users');
    const rows = findMany<Approval>('approvals', (a) => a.request_id === req.params['requestId'])
      .sort((a, b) => a.stage_order - b.stage_order || a.created_at.localeCompare(b.created_at))
      .map((a) => ({
        ...a,
        approver_name: users.find((u) => u.id === a.approver_id)?.name ?? '',
        approver_role: users.find((u) => u.id === a.approver_id)?.role ?? '',
      }));
    res.json(rows);
  } catch (err) { next(err); }
});

/**
 * POST /api/approvals/:id/decide
 * Body: { decision: 'approved' | 'rejected', comments?: string }
 */
router.post('/:id/decide', authenticate, (req, res, next) => {
  try {
    const approval = getById<Approval>('approvals', req.params['id']);
    if (!approval)                                         { res.status(404).json({ error: 'Approval not found.' }); return; }
    if (approval.approver_id !== req.currentUser.id)       { res.status(403).json({ error: 'This approval is not assigned to you.' }); return; }
    if (approval.status !== 'pending')                     { res.status(409).json({ error: 'This approval has already been decided.' }); return; }

    const { decision, comments } = req.body as { decision: 'approved' | 'rejected'; comments?: string };
    if (!['approved', 'rejected'].includes(decision))      { res.status(400).json({ error: 'decision must be "approved" or "rejected".' }); return; }
    if (decision === 'rejected' && !comments?.trim())       { res.status(400).json({ error: 'A comment is required when rejecting.' }); return; }

    updateOne<Approval>('approvals', approval.id, {
      status: decision,
      comments: comments?.trim() ?? null,
      decided_at: new Date().toISOString(),
    });

    insertOne('audit_log', {
      request_id: approval.request_id,
      actor_id:   req.currentUser.id,
      action:     `approval_${decision}`,
      metadata:   { approvalId: approval.id, stage: approval.stage_order, comments },
    });

    advanceOrCompleteRequest(approval.request_id, approval.stage_order, decision);
    notify(`approval_${decision}`, { requestId: approval.request_id, approver: req.currentUser.name });

    const updated = getById<Approval>('approvals', approval.id);
    res.json(updated);
  } catch (err) { next(err); }
});

export default router;
