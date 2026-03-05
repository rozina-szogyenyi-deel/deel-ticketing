// ─── Domain types (mirrored from API) ─────────────────────────────────────────

export type UserRole = 'hr_admin' | 'manager' | 'requester';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  worker_id: string | null;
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
  manager_name?: string;
  tenure_years?: number;
}

export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'date'
  | 'dropdown'
  | 'multi_select'
  | 'file_upload'
  | 'field_change'
  | 'banner';

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  name: string;
  required: boolean;
  placeholder?: string;
  options?: string[];
  worker_field?: string;
  description?: string;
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

export interface ApprovalStage {
  order: number;
  label: string;
  approver_role: UserRole;
  approval_type: 'all_required' | 'any_required';
}

export interface ApprovalPolicy {
  id: string;
  name: string;
  stages: ApprovalStage[];
}

export interface RequestType {
  id: string;
  name: string;
  description: string;
  form_template_id: string;
  approval_policy_id: string;
  is_active: boolean;
  form_template?: FormTemplate;
  policy?: ApprovalPolicy;
  form_template_name?: string;
  policy_name?: string;
}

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
  request_type_name?: string;
  requester_id: string;
  requester_name?: string;
  worker_id: string;
  worker_name?: string;
  worker_role?: string;
  worker_department?: string;
  worker?: Worker;
  requester?: User;
  status: RequestStatus;
  form_data: Record<string, unknown>;
  submitted_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  approvals?: Approval[];
  comments?: Comment[];
  audit?: AuditEntry[];
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface Approval {
  id: string;
  request_id: string;
  stage_order: number;
  approver_id: string;
  approver_name?: string;
  approver_role?: string;
  status: ApprovalStatus;
  comments: string | null;
  decided_at: string | null;
  created_at: string;
  // enriched fields for pending list
  tracking_id?: string;
  request_status?: string;
  submitted_at?: string | null;
  request_type_name?: string;
  worker_name?: string;
  worker_role?: string;
  worker_department?: string;
  requester_name?: string;
  form_data?: Record<string, unknown>;
}

export interface Comment {
  id: string;
  request_id: string;
  author_id: string;
  author_name?: string;
  content: string;
  created_at: string;
}

export interface AuditEntry {
  id: string;
  request_id: string;
  actor_id: string;
  actor_name?: string;
  action: string;
  metadata: Record<string, unknown>;
  created_at: string;
}
