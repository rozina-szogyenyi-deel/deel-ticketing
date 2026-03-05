import axios from 'axios';
import type {
  User,
  Worker,
  RequestType,
  FormTemplate,
  Request,
  Approval,
} from '../types';

// Active session user — in production this would come from auth context.
// Dev: switch between 'user-alice' | 'user-bob' | 'user-carol'
export let CURRENT_USER_ID = localStorage.getItem('userId') ?? 'user-carol';

export function setCurrentUser(id: string) {
  CURRENT_USER_ID = id;
  localStorage.setItem('userId', id);
}

const http = axios.create({ baseURL: '/api' });

http.interceptors.request.use((config) => {
  config.headers['x-user-id'] = CURRENT_USER_ID;
  return config;
});

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const getMe = (): Promise<User> =>
  http.get<User>(`/workers/${CURRENT_USER_ID}`).then((r) => r.data);

export const getUsers = (): Promise<User[]> =>
  // Temporary: return all users via a custom endpoint we expose via /api/users seed data
  Promise.resolve([
    { id: 'user-alice', name: 'Alice Admin',     email: 'alice@example.com', role: 'hr_admin',   worker_id: null },
    { id: 'user-bob',   name: 'Bob Manager',     email: 'bob@example.com',   role: 'manager',    worker_id: 'worker-linda' },
    { id: 'user-carol', name: 'Carol Requester', email: 'carol@example.com', role: 'requester',  worker_id: null },
  ]);

// ─── Workers ──────────────────────────────────────────────────────────────────
export const getWorkers = (search?: string): Promise<Worker[]> =>
  http.get<Worker[]>('/workers', { params: search ? { search } : {} }).then((r) => r.data);

export const getWorker = (id: string): Promise<Worker> =>
  http.get<Worker>(`/workers/${id}`).then((r) => r.data);

// ─── Request types ────────────────────────────────────────────────────────────
export const getRequestTypes = (): Promise<RequestType[]> =>
  http.get<RequestType[]>('/request-types').then((r) => r.data);

export const getRequestType = (id: string): Promise<RequestType> =>
  http.get<RequestType>(`/request-types/${id}`).then((r) => r.data);

export const createRequestType = (
  data: Pick<RequestType, 'name' | 'description' | 'form_template_id' | 'approval_policy_id'>
): Promise<RequestType> =>
  http.post<RequestType>('/request-types', data).then((r) => r.data);

export const updateRequestType = (
  id: string,
  data: Partial<RequestType>
): Promise<RequestType> =>
  http.put<RequestType>(`/request-types/${id}`, data).then((r) => r.data);

// ─── Form templates ───────────────────────────────────────────────────────────
export const getFormTemplates = (): Promise<FormTemplate[]> =>
  http.get<FormTemplate[]>('/form-templates').then((r) => r.data);

export const getFormTemplate = (id: string): Promise<FormTemplate> =>
  http.get<FormTemplate>(`/form-templates/${id}`).then((r) => r.data);

export const createFormTemplate = (
  data: Pick<FormTemplate, 'name' | 'fields'>
): Promise<FormTemplate> =>
  http.post<FormTemplate>('/form-templates', data).then((r) => r.data);

export const updateFormTemplate = (
  id: string,
  data: Partial<Pick<FormTemplate, 'name' | 'fields' | 'status'>>
): Promise<FormTemplate> =>
  http.put<FormTemplate>(`/form-templates/${id}`, data).then((r) => r.data);

// ─── Requests ─────────────────────────────────────────────────────────────────
export const getRequests = (params?: {
  status?: string;
  workerId?: string;
  mine?: boolean;
}): Promise<Request[]> =>
  http.get<Request[]>('/requests', { params }).then((r) => r.data);

export const getRequest = (id: string): Promise<Request> =>
  http.get<Request>(`/requests/${id}`).then((r) => r.data);

export const createRequest = (data: {
  request_type_id: string;
  worker_id: string;
  form_data: Record<string, unknown>;
}): Promise<Request> =>
  http.post<Request>('/requests', data).then((r) => r.data);

export const updateRequest = (
  id: string,
  form_data: Record<string, unknown>
): Promise<Request> =>
  http.put<Request>(`/requests/${id}`, { form_data }).then((r) => r.data);

export const submitRequest = (id: string): Promise<Request> =>
  http.put<Request>(`/requests/${id}/submit`).then((r) => r.data);

export const cancelRequest = (id: string): Promise<void> =>
  http.put(`/requests/${id}/cancel`).then(() => undefined);

export const addComment = (
  requestId: string,
  content: string
): Promise<Comment> =>
  http.post(`/requests/${requestId}/comments`, { content }).then((r) => r.data);

// ─── Approvals ────────────────────────────────────────────────────────────────
export const getPendingApprovals = (): Promise<Approval[]> =>
  http.get<Approval[]>('/approvals/pending').then((r) => r.data);

export const decideApproval = (
  id: string,
  decision: 'approved' | 'rejected',
  comments?: string
): Promise<Approval> =>
  http
    .post<Approval>(`/approvals/${id}/decide`, { decision, comments })
    .then((r) => r.data);
