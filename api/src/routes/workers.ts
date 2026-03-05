import { Router } from 'express';
import { getAll, getById, findMany, insertOne } from '../db';
import { authenticate, requireRole } from '../middleware/auth';
import type { Worker, User } from '../types';

const router = Router();

/** GET /api/workers */
router.get('/', authenticate, (req, res, next) => {
  try {
    const search = (req.query['search'] as string | undefined)?.toLowerCase();
    let workers = getAll<Worker>('workers');
    if (search) {
      workers = workers.filter(
        (w) => w.name.toLowerCase().includes(search) || w.email.toLowerCase().includes(search)
      );
    }
    const users = getAll<User>('users');
    const enriched = workers.map((w) => ({
      ...w,
      manager_name: w.manager_id
        ? workers.find((m) => m.id === w.manager_id)?.name ?? null
        : null,
    }));
    // Suppress unused 'users' — kept for future enrichment
    void users;
    res.json(enriched.sort((a, b) => a.name.localeCompare(b.name)));
  } catch (err) {
    next(err);
  }
});

/** GET /api/workers/:id */
router.get('/:id', authenticate, (req, res, next) => {
  try {
    const worker = getById<Worker>('workers', req.params['id']);
    if (!worker) {
      res.status(404).json({ error: 'Worker not found.' });
      return;
    }
    const workers = getAll<Worker>('workers');
    const startMs = new Date(worker.start_date).getTime();
    const tenureYears = Math.round(((Date.now() - startMs) / (1000 * 60 * 60 * 24 * 365.25)) * 10) / 10;
    res.json({
      ...worker,
      manager_name: worker.manager_id
        ? workers.find((m) => m.id === worker.manager_id)?.name ?? null
        : null,
      tenure_years: tenureYears,
    });
  } catch (err) {
    next(err);
  }
});

/** POST /api/workers — hr_admin only */
router.post('/', authenticate, requireRole('hr_admin'), (req, res, next) => {
  try {
    const { name, email, role, department, salary, start_date, manager_id } =
      req.body as Partial<Worker>;
    if (!name || !email) {
      res.status(400).json({ error: 'name and email are required.' });
      return;
    }
    const worker = insertOne<Worker>('workers', {
      name, email,
      role: role ?? '',
      department: department ?? '',
      salary: salary ?? 0,
      start_date: start_date ?? new Date().toISOString().slice(0, 10),
      manager_id: manager_id ?? null,
    } as Omit<Worker, 'created_at' | 'updated_at'>);
    res.status(201).json(worker);
  } catch (err) {
    next(err);
  }
});

export default router;
