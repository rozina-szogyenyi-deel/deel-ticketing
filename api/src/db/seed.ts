/**
 * Seed script — populates JSON data files with demo workers, users,
 * form templates, approval policies and request types.
 * Safe to re-run: existing records with the same ID are left unchanged.
 */
import { initCollections, insertOne, getById } from './store';

const COLLECTIONS = [
  'workers', 'users', 'form_templates', 'approval_policies',
  'request_types', 'requests', 'approvals', 'comments', 'audit_log',
];

function upsert<T extends { id: string }>(collection: string, record: T): void {
  if (!getById(collection, record.id)) {
    insertOne<T>(collection, record as Omit<T, 'created_at' | 'updated_at'> & { id: string });
  }
}

initCollections(COLLECTIONS);

// ── Workers ──────────────────────────────────────────────────────────────────
const workers = [
  { id: 'worker-john',  name: 'John Doe',   email: 'john@example.com',  role: 'Senior Engineer',     department: 'Engineering', salary: 120000, start_date: '2021-08-01', manager_id: 'worker-linda' },
  { id: 'worker-sarah', name: 'Sarah Kim',  email: 'sarah@example.com', role: 'Product Manager',     department: 'Product',     salary: 130000, start_date: '2020-03-15', manager_id: null },
  { id: 'worker-mike',  name: 'Mike Chen',  email: 'mike@example.com',  role: 'Junior Designer',     department: 'Design',      salary: 80000,  start_date: '2023-01-10', manager_id: 'worker-linda' },
  { id: 'worker-linda', name: 'Linda Park', email: 'linda@example.com', role: 'Engineering Manager', department: 'Engineering', salary: 160000, start_date: '2019-06-01', manager_id: null },
];
for (const w of workers) upsert('workers', w);

// ── Users ─────────────────────────────────────────────────────────────────────
const users = [
  { id: 'user-alice', name: 'Alice Admin',     email: 'alice@example.com', role: 'hr_admin',  worker_id: null },
  { id: 'user-bob',   name: 'Bob Manager',     email: 'bob@example.com',   role: 'manager',   worker_id: 'worker-linda' },
  { id: 'user-carol', name: 'Carol Requester', email: 'carol@example.com', role: 'requester', worker_id: null },
];
for (const u of users) upsert('users', u);

// ── Form templates ────────────────────────────────────────────────────────────
const templates = [
  {
    id: 'tmpl-promotion', name: 'Promotion Request', version: 1, status: 'published', created_by: 'user-alice',
    fields: [
      { id: 'f1', type: 'banner',       label: 'Instructions',      name: 'banner_instructions', required: false, order: 1, description: 'Use this form to request a promotion. All fields marked * are required.' },
      { id: 'f2', type: 'field_change', label: 'Role Change',        name: 'role_change',   required: true,  order: 2, worker_field: 'role',   placeholder: 'New role title' },
      { id: 'f3', type: 'field_change', label: 'Salary Adjustment',  name: 'salary_change', required: true,  order: 3, worker_field: 'salary', placeholder: 'New salary (USD)' },
      { id: 'f4', type: 'textarea',     label: 'Justification *',   name: 'justification', required: true,  order: 4, placeholder: 'Describe the performance and achievements.' },
      { id: 'f5', type: 'file_upload',  label: 'Supporting Docs',   name: 'documents',     required: false, order: 5 },
    ],
  },
  {
    id: 'tmpl-role-change', name: 'Role Change', version: 1, status: 'published', created_by: 'user-alice',
    fields: [
      { id: 'f1', type: 'field_change', label: 'New Role Title', name: 'role_change', required: true, order: 1, worker_field: 'role', placeholder: 'New role title' },
      { id: 'f2', type: 'dropdown',     label: 'Reason *',       name: 'reason',      required: true, order: 2, options: ['Lateral move', 'Team restructure', 'Skill alignment', 'Other'] },
      { id: 'f3', type: 'textarea',     label: 'Notes',          name: 'notes',       required: false, order: 3, placeholder: 'Any additional context...' },
    ],
  },
  {
    id: 'tmpl-dept-transfer', name: 'Department Transfer', version: 1, status: 'published', created_by: 'user-alice',
    fields: [
      { id: 'f1', type: 'field_change', label: 'Department',    name: 'department_change', required: true, order: 1, worker_field: 'department', placeholder: 'New department' },
      { id: 'f2', type: 'date',         label: 'Effective Date *', name: 'effective_date', required: true, order: 2 },
      { id: 'f3', type: 'textarea',     label: 'Reason *',      name: 'reason',           required: true, order: 3, placeholder: 'Why is this transfer needed?' },
    ],
  },
  {
    id: 'tmpl-salary', name: 'Salary Adjustment', version: 1, status: 'published', created_by: 'user-alice',
    fields: [
      { id: 'f1', type: 'field_change', label: 'Salary',          name: 'salary_change',    required: true, order: 1, worker_field: 'salary', placeholder: 'New salary (USD)' },
      { id: 'f2', type: 'dropdown',     label: 'Adjustment Type *', name: 'adjustment_type', required: true, order: 2, options: ['Merit increase', 'Market correction', 'Promotion-related', 'Other'] },
      { id: 'f3', type: 'textarea',     label: 'Justification *', name: 'justification',    required: true, order: 3, placeholder: 'Explain the reason.' },
    ],
  },
  {
    id: 'tmpl-offboarding', name: 'Offboarding', version: 1, status: 'published', created_by: 'user-alice',
    fields: [
      { id: 'f1', type: 'date',     label: 'Last Working Day *', name: 'last_working_day', required: true,  order: 1 },
      { id: 'f2', type: 'dropdown', label: 'Separation Type *',  name: 'separation_type',  required: true,  order: 2, options: ['Voluntary resignation', 'Mutual agreement', 'End of contract', 'Termination'] },
      { id: 'f3', type: 'textarea', label: 'Exit Notes',         name: 'exit_notes',        required: false, order: 3, placeholder: 'Any relevant notes.' },
    ],
  },
];
for (const t of templates) upsert('form_templates', t);

// ── Approval policies ─────────────────────────────────────────────────────────
const policies = [
  {
    id: 'policy-mgr-hr', name: 'Manager → HR', created_by: 'user-alice',
    stages: [
      { order: 1, label: 'Direct Manager Approval', approver_role: 'manager',  approval_type: 'any_required' },
      { order: 2, label: 'HR Admin Review',         approver_role: 'hr_admin', approval_type: 'any_required' },
    ],
  },
  {
    id: 'policy-hr-only', name: 'HR Only', created_by: 'user-alice',
    stages: [
      { order: 1, label: 'HR Admin Review', approver_role: 'hr_admin', approval_type: 'any_required' },
    ],
  },
];
for (const p of policies) upsert('approval_policies', p);

// ── Request types ─────────────────────────────────────────────────────────────
const requestTypes = [
  { id: 'rt-promotion',    name: 'Promotion Request',    description: 'Request a promotion and salary increase.', form_template_id: 'tmpl-promotion',     approval_policy_id: 'policy-mgr-hr',  is_active: true, created_by: 'user-alice' },
  { id: 'rt-role-change',  name: 'Role Change',          description: 'Update a job title without grade change.',  form_template_id: 'tmpl-role-change',   approval_policy_id: 'policy-mgr-hr',  is_active: true, created_by: 'user-alice' },
  { id: 'rt-dept-transfer',name: 'Department Transfer',  description: 'Move an employee to a different team.',     form_template_id: 'tmpl-dept-transfer', approval_policy_id: 'policy-mgr-hr',  is_active: true, created_by: 'user-alice' },
  { id: 'rt-salary',       name: 'Salary Adjustment',    description: 'Off-cycle salary change.',                  form_template_id: 'tmpl-salary',        approval_policy_id: 'policy-mgr-hr',  is_active: true, created_by: 'user-alice' },
  { id: 'rt-offboarding',  name: 'Offboarding',          description: 'Initiate the offboarding process.',         form_template_id: 'tmpl-offboarding',   approval_policy_id: 'policy-hr-only', is_active: true, created_by: 'user-alice' },
];
for (const rt of requestTypes) upsert('request_types', rt);

console.log('✅  Seed data written to api/data/');
