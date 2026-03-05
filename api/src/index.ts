import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { errorHandler } from './middleware/errorHandler';

import workersRouter from './routes/workers';
import formTemplatesRouter from './routes/formTemplates';
import requestTypesRouter from './routes/requestTypes';
import requestsRouter from './routes/requests';
import approvalsRouter from './routes/approvals';

const app = express();
const PORT = process.env.PORT ?? 3001;

// ─── Security & parsing ───────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:3000'] }));
app.use(express.json({ limit: '1mb' }));

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/workers',        workersRouter);
app.use('/api/form-templates', formTemplatesRouter);
app.use('/api/request-types',  requestTypesRouter);
app.use('/api/requests',       requestsRouter);
app.use('/api/approvals',      approvalsRouter);

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: 'Not found.' }));

// ─── Error handler ────────────────────────────────────────────────────────────
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`✅  API running on http://localhost:${PORT}`);
});

export default app;
