/**
 * Lightweight JSON file store — replaces PostgreSQL for local development.
 *
 * Each "collection" is a JSON array in api/data/<collection>.json.
 * All reads/writes are synchronous so callers stay simple and sequential.
 */

import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

// api/data/ — outside src/ so data survives ts-node-dev restarts
const DATA_DIR = path.join(__dirname, '../../data');

// ─── Internal helpers ────────────────────────────────────────────────────────

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function filePath(collection: string): string {
  return path.join(DATA_DIR, `${collection}.json`);
}

function readAll<T>(collection: string): T[] {
  const p = filePath(collection);
  if (!fs.existsSync(p)) return [];
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8')) as T[];
  } catch {
    return [];
  }
}

function writeAll<T>(collection: string, data: T[]): void {
  ensureDir();
  fs.writeFileSync(filePath(collection), JSON.stringify(data, null, 2));
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function getAll<T>(collection: string): T[] {
  return readAll<T>(collection);
}

export function getById<T>(collection: string, id: string): (T & { id: string }) | null {
  return (readAll<T & { id: string }>(collection).find((x) => x.id === id)) ?? null;
}

export function findOne<T>(
  collection: string,
  pred: (x: T) => boolean
): T | null {
  return readAll<T>(collection).find(pred) ?? null;
}

export function findMany<T>(
  collection: string,
  pred?: (x: T) => boolean
): T[] {
  const all = readAll<T>(collection);
  return pred ? all.filter(pred) : all;
}

export function insertOne<T>(
  collection: string,
  data: Record<string, unknown> & { id?: string }
): T & { id: string; created_at: string; updated_at: string } {
  const all = readAll<T>(collection);
  const now = new Date().toISOString();
  const record = {
    ...data,
    id: (data as { id?: string }).id ?? uuidv4(),
    created_at: now,
    updated_at: now,
  } as unknown as T & { id: string; created_at: string; updated_at: string };
  all.push(record);
  writeAll(collection, all);
  return record;
}

export function updateOne<T>(collection: string, id: string, patch: Record<string, unknown>): (T & { id: string }) | null {
  const all = readAll<T & { id: string; updated_at: string }>(collection);
  const idx = all.findIndex((x) => x.id === id);
  if (idx < 0) return null;
  all[idx] = { ...all[idx], ...patch, updated_at: new Date().toISOString() };
  writeAll(collection, all);
  return all[idx];
}

/** Update every item that matches the predicate; returns count updated. */
export function updateWhere<T>(
  collection: string,
  pred: (x: T) => boolean,
  patch: Partial<T>
): number {
  const all = readAll<T>(collection);
  const now = new Date().toISOString();
  let count = 0;
  for (let i = 0; i < all.length; i++) {
    if (pred(all[i])) {
      all[i] = { ...all[i], ...patch, updated_at: now } as T;
      count++;
    }
  }
  if (count > 0) writeAll(collection, all);
  return count;
}

/** Initialise empty JSON files for collections that don't yet exist. */
export function initCollections(names: string[]): void {
  ensureDir();
  for (const name of names) {
    if (!fs.existsSync(filePath(name))) writeAll(name, []);
  }
}
