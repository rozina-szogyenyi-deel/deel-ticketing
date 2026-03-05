// ─── Domain types ────────────────────────────────────────────────────────────

export type UserRole = 'hr_admin' | 'manager' | 'requester';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  worker_id: string | null;
  created_at: string;
}

export interface Worker {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  salary: number;
  start_date: string;
  manager_id: string | null;
  created_at: string;
}

// ─── Form template ────────────────────────────────────────────────────────────

export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'date'
  | 'dropdown'
  | 'multi_select'
  | 'file_upload'
  | 'field_change'  // shows current value → proposed value
  | 'banner';       // informational banner, no input

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  name: string;          // key used in form_data
  required: boolean;
  placeholder?: string;
  options?: string[];    // for dropdown / multi_select
  worker_field?: string; // for field_change: the worker property to read
  description?: string;  // for banner fields
  order: number;
}

export interface FormTemplate {
  id: string;
  name: string;
  fields: FormField[];
  version: number;
  status: 'draft' | 'published';
  created_by: string;
  created_at: string;
  updated_at: string;
}

// ─── Approval policy ─────────────────────────────────────────────────────────

export type ApprovalType = 'all_required' | 'any_required';

export interface ApprovalStage {
  order: number;
  label: string;
  approver_role: UserRole;   // which role may approve this stage
  approval_type: ApprovalType;
}

export interface ApprovalPolicy {
  id: string;
  name: string;
  stages: ApprovalStage[];
  created_by: string;
  created_at: string;
}

// ─── Request type ─────────────────────────────────────────────────────────────

export interface RequestType {
  id: string;
  name: string;
  description: string;
  form_template_id: string;
  approval_policy_id: string;
  created_by: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ─── Request ──────────────────────────────────────────────────────────────────

export type RequestStatus =
  | 'draft'
  | 'submitted'
  | 'in_review'
  | 'approved'
  | 'rejected'
  | 'completed'
  | 'cancelled';

export interface Request {
  id: string;
  tracking_id: string;
  request_type_id: string;
  requester_id: string;
  worker_id: string;
  status: RequestStatus;
  form_data: Record<string, unknown>;
  submitted_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

// ─── Approval ─────────────────────────────────────────────────────────────────

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface Approval {
  id: string;
  request_id: string;
  stage_order: number;
  approver_id: string;
  status: ApprovalStatus;
  comments: string | null;
  decided_at: string | null;
  created_at: string;
}

// ─── Comment ──────────────────────────────────────────────────────────────────

export interface Comment {
  id: string;
  request_id: string;
  author_id: string;
  content: string;
  created_at: string;
}

// ─── Audit log ────────────────────────────────────────────────────────────────

export interface AuditEntry {
  id: string;
  request_id: string;
  actor_id: string;
  action: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

// ─── Express augmentation ─────────────────────────────────────────────────────

declare global {
  namespace Express {
    interface Request {
      currentUser: User;
    }
  }
}
