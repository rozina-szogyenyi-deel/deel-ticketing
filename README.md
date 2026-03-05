# Deel Ticketing System

A lightweight HR request management and approval workflow system.

## Architecture

```
deel-ticketing/
├── api/          # Node.js + Express + TypeScript backend
├── web/          # React + TypeScript + Vite frontend
└── docker-compose.yml
```

## Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose (for PostgreSQL)
- npm 8+ (workspaces support)

### 1. Start the database

```bash
docker-compose up -d
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp api/.env.example api/.env
# Edit api/.env if needed (defaults work with docker-compose)
```

### 4. Set up the database schema and seed data

```bash
npm run db:setup
npm run db:seed
```

### 5. Start both services

```bash
npm run dev
```

- API: http://localhost:3001
- Web: http://localhost:5173

## Demo Accounts

After seeding, the following users are available. Pass `userId` as a query param or use the dev auth header `x-user-id`.

| User | ID | Role |
|------|----|------|
| Alice Admin | `user-alice` | hr_admin |
| Bob Manager | `user-bob` | manager |
| Carol Requester | `user-carol` | requester |

## Data Model

```
RequestType  ──▶  FormTemplate
     │
     └──▶  ApprovalPolicy ──▶  ApprovalStage[]
     │
Request  ──▶  RequestType
  │  └──▶  Worker (affected)
  │  └──▶  User (requester)
  │
  ├──▶  Approval[]
  └──▶  Comment[]
```

## API Reference

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/request-types` | List all active request types |
| POST | `/api/request-types` | Create a request type |
| GET | `/api/form-templates` | List form templates |
| POST | `/api/form-templates` | Create a form template |
| GET | `/api/requests` | List requests (with filters) |
| POST | `/api/requests` | Create a new request |
| GET | `/api/requests/:id` | Get request detail |
| PUT | `/api/requests/:id/submit` | Submit a draft request |
| PUT | `/api/requests/:id/cancel` | Cancel a pending request |
| GET | `/api/approvals/pending` | Get pending approvals for current user |
| POST | `/api/approvals/:id/decide` | Approve or reject |
| POST | `/api/requests/:id/comments` | Add a comment |
| GET | `/api/workers` | List workers |
| GET | `/api/workers/:id` | Get worker profile |

## Key Design Decisions

- **Manual execution**: Approved requests do not auto-execute changes. HR manually applies them in Deel, reducing complexity for MVP.
- **Single-stage approvals**: MVP supports one approval stage with multiple approvers (any or all required).
- **Pre-built templates**: Promotion, Role Change, Department Transfer, Salary Adjustment, Offboarding.
- **Audit trail**: Every status change is logged with timestamp and actor.
