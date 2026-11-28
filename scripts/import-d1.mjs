#!/usr/bin/env node
// Imports comments exported from the old Cloudflare D1 database.
//
//   node scripts/import-d1.mjs export.json [--dry-run]
//
// Accepts a JSON array of rows, or wrangler's `d1 execute --json` output
// ([{ results: [...] }]). Get one with, for example:
//   npx wrangler d1 execute <DB_NAME> --remote --json --command "select * from comments" > export.json
//
// Column names are matched loosely (see pick() below). Rows keep their
// original id in comments.legacy_id, so re-running never duplicates.
// Old in-flight queue states are NOT carried over as live jobs: a note that
// was mid-revision is imported as "pending" so the owner can re-approve it.
// Resolved and dismissed notes keep their status. Nothing is dropped
// silently: every skipped row is printed with the reason.
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';

const [file, flag] = process.argv.slice(2);
if (!file) { console.error('Usage: node scripts/import-d1.mjs export.json [--dry-run]'); process.exit(1); }
const dry = flag === '--dry-run';
let rows = JSON.parse(readFileSync(file, 'utf8'));
if (Array.isArray(rows) && rows[0]?.results) rows = rows.flatMap((r) => r.results);
if (!Array.isArray(rows)) { console.error('Expected a JSON array of rows.'); process.exit(1); }

const pick = (r, ...keys) => { for (const k of keys) if (r[k] != null && r[k] !== '') return r[k]; return null; };
const toIso = (v) => {
  if (v == null) return null;
  const d = typeof v === 'number' ? new Date(v < 1e12 ? v * 1000 : v) : new Date(/Z|[+-]\d\d:?\d\d$/.test(v) ? v : String(v).replace(' ', 'T') + 'Z');
  return isNaN(d) ? null : d.toISOString();
};
const KEEP = new Set(['pending', 'resolved', 'dismissed']);

const out = [], skipped = [];
for (const r of rows) {
  const legacy = pick(r, 'id', 'comment_id', 'uuid');
  const body = pick(r, 'comment', 'body', 'text', 'comment_text', 'content');
  if (legacy == null || !body) { skipped.push([legacy, 'missing id or comment text']); continue; }
  if (String(body).length > 2000) { skipped.push([legacy, `comment is ${String(body).length} chars (limit 2000)`]); continue; }
  const sel = pick(r, 'selected_text', 'selection', 'quote', 'selectedText');
  if (sel && String(sel).length > 1000) { skipped.push([legacy, `selected text is ${String(sel).length} chars (limit 1000)`]); continue; }
  const old = String(pick(r, 'status', 'state') ?? 'pending').toLowerCase().replace(/[ -]/g, '_');
  const created = toIso(pick(r, 'created_at', 'createdAt', 'timestamp')) ?? new Date().toISOString();
  out.push({
    legacy_id: String(legacy),
    author_name: String(pick(r, 'author', 'author_name', 'name', 'email') ?? 'Unknown (imported)'),
    section: String(pick(r, 'section', 'section_id', 'sectionLabel') ?? 'General').slice(0, 120),
    body: String(body),
    selected_text: sel ? String(sel) : null,
    status: KEEP.has(old) ? old : 'pending',
    created_at: created,
    updated_at: toIso(pick(r, 'updated_at', 'updatedAt')) ?? created,
  });
}

console.log(`${rows.length} rows read, ${out.length} ready, ${skipped.length} skipped.`);
for (const [id, why] of skipped) console.log(`  skipped ${id ?? '(no id)'}: ${why}`);
if (dry) { console.log('Dry run: nothing written.'); process.exit(skipped.length ? 2 : 0); }

const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false } });
const { error, count } = await db.from('comments').upsert(out, { onConflict: 'legacy_id', ignoreDuplicates: true, count: 'exact' });
if (error) { console.error('Import failed:', error.message); process.exit(1); }
console.log(`Imported ${count ?? 0} new comments (${out.length - (count ?? 0)} were already present).`);
process.exit(skipped.length ? 2 : 0);
