-- Enable pgcrypto for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ─── Workers (employees managed in Deel) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS workers (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name         VARCHAR(255) NOT NULL,
  email        VARCHAR(255) UNIQUE NOT NULL,
  role         VARCHAR(255),
  department   VARCHAR(255),
  salary       NUMERIC(12, 2),
  start_date   DATE,
  manager_id   TEXT REFERENCES workers(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Users (system users: admins, managers, requesters) ──────────────────────
CREATE TABLE IF NOT EXISTS users (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name       VARCHAR(255) NOT NULL,
  email      VARCHAR(255) UNIQUE NOT NULL,
  role       VARCHAR(50) NOT NULL DEFAULT 'requester',
  worker_id  TEXT REFERENCES workers(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Form templates ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS form_templates (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name       VARCHAR(255) NOT NULL,
  fields     JSONB NOT NULL DEFAULT '[]',
  version    INTEGER NOT NULL DEFAULT 1,
  status     VARCHAR(50) NOT NULL DEFAULT 'draft',
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Approval policies ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS approval_policies (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name       VARCHAR(255) NOT NULL,
  stages     JSONB NOT NULL DEFAULT '[]',
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Request types ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS request_types (
  id                 TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name               VARCHAR(255) NOT NULL,
  description        TEXT NOT NULL DEFAULT '',
  form_template_id   TEXT NOT NULL REFERENCES form_templates(id),
  approval_policy_id TEXT NOT NULL REFERENCES approval_policies(id),
  created_by         TEXT NOT NULL REFERENCES users(id),
  is_active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Requests ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS requests (
  id               TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  tracking_id      VARCHAR(20) UNIQUE NOT NULL,
  request_type_id  TEXT NOT NULL REFERENCES request_types(id),
  requester_id     TEXT NOT NULL REFERENCES users(id),
  worker_id        TEXT NOT NULL REFERENCES workers(id),
  status           VARCHAR(50) NOT NULL DEFAULT 'draft',
  form_data        JSONB NOT NULL DEFAULT '{}',
  submitted_at     TIMESTAMPTZ,
  completed_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Approvals ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS approvals (
  id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  request_id  TEXT NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  stage_order INTEGER NOT NULL DEFAULT 1,
  approver_id TEXT NOT NULL REFERENCES users(id),
  status      VARCHAR(50) NOT NULL DEFAULT 'pending',
  comments    TEXT,
  decided_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Comments ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS comments (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  request_id TEXT NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  author_id  TEXT NOT NULL REFERENCES users(id),
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Audit log ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  request_id TEXT NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  actor_id   TEXT NOT NULL REFERENCES users(id),
  action     VARCHAR(100) NOT NULL,
  metadata   JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Indexes ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_requests_requester    ON requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_requests_worker       ON requests(worker_id);
CREATE INDEX IF NOT EXISTS idx_requests_status       ON requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_type         ON requests(request_type_id);
CREATE INDEX IF NOT EXISTS idx_approvals_request     ON approvals(request_id);
CREATE INDEX IF NOT EXISTS idx_approvals_approver    ON approvals(approver_id, status);
CREATE INDEX IF NOT EXISTS idx_comments_request      ON comments(request_id);
CREATE INDEX IF NOT EXISTS idx_audit_request         ON audit_log(request_id);
