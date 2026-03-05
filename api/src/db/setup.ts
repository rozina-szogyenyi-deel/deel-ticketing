/**
 * Initialises the local JSON data directory with empty collection files.
 * Safe to re-run — skips files that already exist.
 */
import { initCollections } from './store';

const COLLECTIONS = [
  'workers',
  'users',
  'form_templates',
  'approval_policies',
  'request_types',
  'requests',
  'approvals',
  'comments',
  'audit_log',
];

initCollections(COLLECTIONS);
console.log('✅  Data directory initialised at api/data/');
