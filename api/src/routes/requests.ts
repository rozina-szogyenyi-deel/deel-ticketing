import { Router } from 'express';
import { getAll, getById, findMany, insertOne, updateOne, updateWhere } from '../db';
import { authenticate } from '../middleware/auth';
import { createApprovalsForRequest } from '../services/approvalService';
import { notify } from '../services/notificationService';
import type { Request as TicketRequest, Worker, User, RequestType, FormTemplate, Approval, Comment, AuditEntry } from '../types';

const router = Router();

function nextTrackingId(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const requests = getAll<TicketRequest>('requests');
  const count = requests.filter((r) => r.tracking_id.startsWith(`REQ-${date}-`)).length;
  return `REQ-${date}-${(count + 1).toString().padStart(4, '0')}`;
}

// ── List ───────────────────────────────────────────────────────────────────────────

router.get('/', authenticate, (req, res, next) => {
  try {
    const { status, workerId, mine } = req.query as Record<string, string | undefined>;
    let requests = getAll<TicketRequest>('requests');

    if (mine === 'true')  requests = requests.filter((r) => r.requester_id === req.currentUser.id);
    if (status)           requests = requests.filter((r) => r.status === status);
    if (workerId)         requests = requests.filter((r) => r.worker_id === workerId);

    const rts     = getAll<RequestType>('request_types');
    const workers = getAll<Worker>('workers');
    const users   = getAll<User>('users');

    const enriched = requests
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((r) => ({
        ...r,
        request_type_name: rts.find((rt) => rt.id === r.request_type_id)?.name ?? '',
        worker_name:       workers.find((w) => w.id === r.worker_id)?.name ?? '',
        worker_role:       workers.find((w) => w.id === r.worker_id)?.role ?? '',
        worker_department: workers.find((w) => w.id === r.worker_id)?.department ?? '',
        requester_name:    users.find((u) => u.id === r.requester_id)?.name ?? '',
      }));

    res.json(enriched);
  } catch (err) { next(err); }
});

// ── Get one ─────────────────────────────────────────────────────────────────────

router.get('/:id', authenticate, (req, res, next) => {
  try {
    const request = getById<TicketRequest>('requests', req.params['id']);
    if (!request) { res.status(404).json({ error: 'Request not found.' }); return; }

    const rts     = getAll<RequestType>('request_types');
    const workers = getAll<Worker>('workers');
    const users   = getAll<User>('users');

    const worker    = workers.find((w) => w.id === request.worker_id) ?? null;
    const requester = users.find((u) => u.id === request.requester_id) ?? null;

    // Compute tenure if worker found
    const workerEnriched = worker ? {
      ...worker,
      manager_name: worker.manager_id ? workers.find((m) => m.id === worker.manager_id)?.name ?? null : null,
      tenure_years: Math.round(((Date.now() - new Date(worker.start_date).getTime()) / (1000 * 60 * 60 * 24 * 365.25)) * 10) / 10,
    } : null;

    const approvals = findMany<Approval>('approvals', (a) => a.request_id === request.id)
      .sort((a, b) => a.stage_order - b.stage_order || a.created_at.localeCompare(b.created_at))
      .map((a) => ({ ...a, approver_name: users.find((u) => u.id === a.approver_id)?.name ?? '', approver_role: users.find((u) => u.id === a.approver_id)?.role ?? '' }));

    const comments = findMany<Comment>('comments', (c) => c.request_id === request.id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((c) => ({ ...c, author_name: users.find((u) => u.id === c.author_id)?.name ?? '' }));

    const audit = findMany<AuditEntry>('audit_log', (e) => e.request_id === request.id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((e) => ({ ...e, actor_name: users.find((u) => u.id === e.actor_id)?.name ?? '' }));

    res.json({
      ...request,
      request_type_name: rts.find((rt) => rt.id === request.request_type_id)?.name ?? '',
      worker: workerEnriched,
      requester,
      approvals,
      comments,
      audit,
    });
  } catch (err) { next(err); }
});

// ── Create (draft) ──────────────────────────────────────────────────────────────────

router.post('/', authenticate, (req, res, next) => {
  try {
    const { request_type_id, worker_id, form_data } =
      req.body as Pick<TicketRequest, 'request_type_id' | 'worker_id' | 'form_data'>;
    if (!request_type_id || !worker_id) {
      res.status(400).json({ error: 'request_type_id and worker_id are required.' });
      return;
    }
    const tracking_id = nextTrackingId();
    const request = insertOne<TicketRequest>('requests', {
      tracking_id, request_type_id,
      requester_id: req.currentUser.id,
      worker_id,
      status: 'draft',
      form_data: form_data ?? {},
      submitted_at: null,
      completed_at: null,
    } as Omit<TicketRequest, 'created_at' | 'updated_at'>);
    insertOne('audit_log', {
      request_id: request.id, actor_id: req.currentUser.id, action: 'created',
      metadata: { tracking_id },
    });
    res.status(201).json(request);
  } catch (err) { next(err); }
});

// ── Update form data (draft only) ─────────────────────────────────────────────────

router.put('/:id', authenticate, (req, res, next) => {
  try {
    const existing = getById<TicketRequest>('requests', req.params['id']);
    if (!existing)                                          { res.status(404).json({ error: 'Request not found.' }); return; }
    if (existing.requester_id !== req.currentUser.id)       { res.status(403).json({ error: 'Only the requester can edit this request.' }); return; }
    if (existing.status !== 'draft')                        { res.status(409).json({ error: 'Only draft requests can be edited.' }); return; }
    const { form_data } = req.body as Pick<TicketRequest, 'form_data'>;
    const updated = updateOne<TicketRequest>('requests', req.params['id'], { form_data });
    res.json(updated);
  } catch (err) { next(err); }
});

// ── Submit ───────────────────────────────────────────────────────────────────────

router.put('/:id/submit', authenticate, (req, res, next) => {
  try {
    const existing = getById<TicketRequest>('requests', req.params['id']);
    if (!existing)                                    { res.status(404).json({ error: 'Request not found.' }); return; }
    if (existing.requester_id !== req.currentUser.id) { res.status(403).json({ error: 'Only the requester can submit this request.' }); return; }
    if (existing.status !== 'draft')                  { res.status(409).json({ error: 'Only draft requests can be submitted.' }); return; }

    updateOne<TicketRequest>('requests', existing.id, { status: 'submitted', submitted_at: new Date().toISOString() });
    createApprovalsForRequest(existing.id, existing.request_type_id);
    const updated = updateOne<TicketRequest>('requests', existing.id, { status: 'in_review' });

    insertOne('audit_log', {
      request_id: existing.id, actor_id: req.currentUser.id, action: 'submitted', metadata: {},
    });

    notify('request_submitted', { requestId: existing.id, trackingId: existing.tracking_id });
    res.json(updated);
  } catch (err) { next(err); }
});

// ── Cancel ───────────────────────────────────────────────────────────────────────

router.put('/:id/cancel', authenticate, (req, res, next) => {
  try {
    const existing = getById<TicketRequest>('requests', req.params['id']);
    if (!existing) { res.status(404).json({ error: 'Request not found.' }); return; }

    const isMineOrAdmin = existing.requester_id === req.currentUser.id || req.currentUser.role === 'hr_admin';
    if (!isMineOrAdmin) { res.status(403).json({ error: 'You cannot cancel this request.' }); return; }

    const cancellable: TicketRequest['status'][] = ['draft', 'submitted', 'in_review'];
    if (!cancellable.includes(existing.status)) {
      res.status(409).json({ error: `Cannot cancel a request with status "${existing.status}".` });
      return;
    }

    updateOne<TicketRequest>('requests', existing.id, { status: 'cancelled' });
    updateWhere<Approval>('approvals',
      (a) => a.request_id === existing.id && a.status === 'pending',
      { status: 'rejected', comments: 'Request cancelled', decided_at: new Date().toISOString() }
    );
    insertOne<AuditEntry>('audit_log', {
      request_id: existing.id, actor_id: req.currentUser.id, action: 'cancelled', metadata: {},
    } as Omit<AuditEntry, 'created_at' | 'updated_at'>);

    res.json({ message: 'Request cancelled.' });
  } catch (err) { next(err); }
});

// ── Comments ─────────────────────────────────────────────────────────────────────

router.post('/:id/comments', authenticate, (req, res, next) => {
  try {
    const { content } = req.body as { content: string };
    if (!content?.trim()) { res.status(400).json({ error: 'Comment content is required.' }); return; }
    if (!getById<TicketRequest>('requests', req.params['id'])) {
      res.status(404).json({ error: 'Request not found.' }); return;
    }
    const comment = insertOne<Comment>('comments', {
      request_id: req.params['id'], author_id: req.currentUser.id, content: content.trim(),
    } as Omit<Comment, 'created_at' | 'updated_at'>);
    res.status(201).json(comment);
  } catch (err) { next(err); }
});

// ── Template shortcut (for NewRequest page) ────────────────────────────────────

router.get('/template/:requestTypeId', authenticate, (req, res, next) => {
  try {
    const rt = getById<RequestType & { is_active: boolean }>('request_types', req.params['requestTypeId']);
    if (!rt || !rt.is_active) { res.status(404).json({ error: 'Request type not found.' }); return; }
    const form_template = getById<FormTemplate>('form_templates', rt.form_template_id);
    res.json({ ...rt, form_template });
  } catch (err) { next(err); }
});

export default router;
