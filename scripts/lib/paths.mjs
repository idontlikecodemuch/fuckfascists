// Filesystem roots for the Node data-pipeline scripts. Each path can be
// overridden from the environment (e.g. to keep bulk data on an external
// drive); when unset, the repo-relative default is used. Node-only: never
// import this from app/, core/, or features/ (it pulls in node:fs).
import dotenv from 'dotenv';
import { statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '../..');

// Load the repo-root .env (regardless of cwd) before any path is resolved.
// Existing process.env values win, matching dotenv's default behavior.
dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

export const BULK_ROOT = process.env.FEC_BULK_DIR ?? path.join(ROOT, 'tools/fec-bulk');
export const REPORTS_DIR = process.env.FEC_REPORTS_DIR ?? path.join(BULK_ROOT, 'reports');
export const ARCHIVE_DIR =
  process.env.FEC_ARCHIVE_DIR ?? path.join(ROOT, 'tools/fec-bulk/downloads-2026-08-18');
export const OFF_BULK_DIR = process.env.OFF_BULK_DIR ?? path.join(ROOT, 'tools/off-bulk');
export const STORE_FEEDBACK_DIR =
  process.env.STORE_FEEDBACK_DIR ?? path.join(ROOT, 'tools/review/store-feedback');

// Fail loudly when a data root is missing (e.g. the external drive is unplugged)
// instead of silently reading nothing or creating directories under /Volumes.
export function assertDir(p, label) {
  let isDir = false;
  try {
    isDir = statSync(p).isDirectory();
  } catch {
    // fall through
  }
  if (!isDir) {
    throw new Error(`${label} not found: ${p} (is the external drive mounted? check .env)`);
  }
  return p;
}
