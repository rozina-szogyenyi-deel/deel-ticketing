import { Router } from 'express';
import { getAll, getById, insertOne, updateOne } from '../db';
import { authenticate, requireRole } from '../middleware/auth';
import type { RequestType, FormTemplate, ApprovalPolicy } from '../types';

const router = Router();

/** GET /api/request-types */
router.get('/', authenticate, (_req, res, next) => {
  try {
    const rts        = getAll<RequestType>('request_types').filter((r) => r.is_active);
    const templates  = getAll<FormTemplate>('form_templates');
    const policies   = getAll<ApprovalPolicy>('approval_policies');
    const enriched = rts.map((rt) => ({
      ...rt,
      form_template_name: templates.find((t) => t.id === rt.form_template_id)?.name ?? '',
      policy_name:        policies.find((p) => p.id === rt.approval_policy_id)?.name ?? '',
    }));
    res.json(enriched.sort((a, b) => a.name.localeCompare(b.name)));
  } catch (err) { next(err); }
});

/** GET /api/request-types/:id */
router.get('/:id', authenticate, (req, res, next) => {
  try {
    const rt = getById<RequestType>('request_types', req.params['id']);
    if (!rt) { res.status(404).json({ error: 'Request type not found.' }); return; }
    const form_template = getById<FormTemplate>('form_templates', rt.form_template_id);
    const policy        = getById<ApprovalPolicy>('approval_policies', rt.approval_policy_id);
    res.json({ ...rt, form_template, policy });
  } catch (err) { next(err); }
});

/** POST /api/request-types — hr_admin only */
router.post('/', authenticate, requireRole('hr_admin'), (req, res, next) => {
  try {
    const { name, description, form_template_id, approval_policy_id } =
      req.body as Pick<RequestType, 'name' | 'description' | 'form_template_id' | 'approval_policy_id'>;
    if (!name || !form_template_id || !approval_policy_id) {
      res.status(400).json({ error: 'name, form_template_id and approval_policy_id are required.' });
      return;
    }
    const rt = insertOne<RequestType>('request_types', {
      name, description: description ?? '', form_template_id, approval_policy_id,
      created_by: req.currentUser.id, is_active: true,
    } as Omit<RequestType, 'created_at' | 'updated_at'>);
    res.status(201).json(rt);
  } catch (err) { next(err); }
});

/** PUT /api/request-types/:id */
router.put('/:id', authenticate, requireRole('hr_admin'), (req, res, next) => {
  try {
    const existing = getById<RequestType>('request_types', req.params['id']);
    if (!existing) { res.status(404).json({ error: 'Request type not found.' }); return; }
    const { name, description, is_active, form_template_id, approval_policy_id } =
      req.body as Partial<RequestType>;
    const patch: Partial<RequestType> = {};
    if (name !== undefined)               patch.name               = name;
    if (description !== undefined)        patch.description        = description;
    if (is_active !== undefined)          patch.is_active          = is_active;
    if (form_template_id !== undefined)   patch.form_template_id   = form_template_id;
    if (approval_policy_id !== undefined) patch.approval_policy_id = approval_policy_id;
    const updated = updateOne<RequestType>('request_types', req.params['id'], patch);
    res.json(updated);
  } catch (err) { next(err); }
});

export default router;
