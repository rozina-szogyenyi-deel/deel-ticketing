import { Router } from 'express';
import { getAll, getById, insertOne, updateOne } from '../db';
import { authenticate, requireRole } from '../middleware/auth';
import type { FormTemplate, User } from '../types';

const router = Router();

function enrich(t: FormTemplate, users: User[]) {
  return { ...t, created_by_name: users.find((u) => u.id === t.created_by)?.name ?? t.created_by };
}

/** GET /api/form-templates */
router.get('/', authenticate, (_req, res, next) => {
  try {
    const templates = getAll<FormTemplate>('form_templates');
    const users = getAll<User>('users');
    res.json(templates.sort((a, b) => b.created_at.localeCompare(a.created_at)).map((t) => enrich(t, users)));
  } catch (err) { next(err); }
});

/** GET /api/form-templates/:id */
router.get('/:id', authenticate, (req, res, next) => {
  try {
    const tmpl = getById<FormTemplate>('form_templates', req.params['id']);
    if (!tmpl) { res.status(404).json({ error: 'Form template not found.' }); return; }
    const users = getAll<User>('users');
    res.json(enrich(tmpl, users));
  } catch (err) { next(err); }
});

/** POST /api/form-templates — hr_admin only */
router.post('/', authenticate, requireRole('hr_admin'), (req, res, next) => {
  try {
    const { name, fields } = req.body as Pick<FormTemplate, 'name' | 'fields'>;
    if (!name || !Array.isArray(fields)) {
      res.status(400).json({ error: 'name and fields (array) are required.' });
      return;
    }
    const tmpl = insertOne<FormTemplate>('form_templates', {
      name, fields, version: 1, status: 'draft', created_by: req.currentUser.id,
    } as Omit<FormTemplate, 'created_at' | 'updated_at'>);
    res.status(201).json(tmpl);
  } catch (err) { next(err); }
});

/** PUT /api/form-templates/:id */
router.put('/:id', authenticate, requireRole('hr_admin'), (req, res, next) => {
  try {
    const existing = getById<FormTemplate>('form_templates', req.params['id']);
    if (!existing) { res.status(404).json({ error: 'Form template not found.' }); return; }
    const { name, fields, status } = req.body as Partial<Pick<FormTemplate, 'name' | 'fields' | 'status'>>;
    const patch: Partial<FormTemplate> = {};
    if (name)   patch.name   = name;
    if (status) patch.status = status;
    if (fields) { patch.fields = fields; patch.version = existing.version + 1; }
    const updated = updateOne<FormTemplate>('form_templates', req.params['id'], patch);
    res.json(updated);
  } catch (err) { next(err); }
});

export default router;
