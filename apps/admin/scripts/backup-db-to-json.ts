/**
 * Read-only data backup of the live ERP database, table by table, to JSON.
 *
 *   npm run backup-db-json -w @xlu/admin              # full backup
 *   npm run backup-db-json -w @xlu/admin -- --dry-run # list tables + row counts only
 *
 * Exists because this machine has no pg_dump: it reads every table and view
 * the Supabase API exposes, using SUPABASE_SERVICE_ROLE_KEY from .env.local /
 * .env, and writes one <table>.json per table plus manifest.json (row counts)
 * and _openapi.json (the API's description of every table's columns).
 *
 * It only reads. It never prints row data — only table names and counts.
 *
 * Output goes to %USERPROFILE%\xlu-erp-backups\<timestamp>\ — outside the
 * repo and outside OneDrive, because it holds salaries, bank details and
 * password hashes. Delete it when the audit is done.
 *
 * Not covered: database functions, triggers, policies and scheduled jobs
 * (the inventory query and the repo's migrations describe those), auth
 * users, and Storage files (payslip PDFs, receipts).
 */

import dotenv from 'dotenv';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// Same precedence as Next.js: .env.local wins over .env.
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const PAGE = 1000;
const dryRun = process.argv.includes('--dry-run');

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key || key.startsWith('your-')) {
  console.error('❌ Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in apps/admin/.env.local or .env');
  process.exit(1);
}

const headers = { apikey: key, Authorization: `Bearer ${key}` };

interface OpenApiSpec {
  definitions?: Record<string, { properties?: Record<string, { description?: string }> }>;
}

async function listTables(): Promise<{ spec: OpenApiSpec; tables: string[] }> {
  const res = await fetch(`${url}/rest/v1/`, {
    headers: { ...headers, Accept: 'application/openapi+json' },
  });
  if (!res.ok) throw new Error(`Could not list tables: HTTP ${res.status}`);
  const spec = (await res.json()) as OpenApiSpec;
  return { spec, tables: Object.keys(spec.definitions ?? {}).sort() };
}

/** Order by the primary key when the API marks one, so pages don't overlap. */
function orderColumn(spec: OpenApiSpec, table: string): string | null {
  const props = spec.definitions?.[table]?.properties ?? {};
  const pk = Object.entries(props).find(([, p]) => p.description?.includes('<pk/>'));
  if (pk) return pk[0];
  return 'id' in props ? 'id' : null;
}

async function countRows(table: string): Promise<number> {
  const res = await fetch(`${url}/rest/v1/${encodeURIComponent(table)}?select=*`, {
    method: 'HEAD',
    headers: { ...headers, Prefer: 'count=exact', Range: '0-0' },
  });
  if (!res.ok && res.status !== 206) throw new Error(`HTTP ${res.status}`);
  const total = res.headers.get('content-range')?.split('/')[1];
  return total && total !== '*' ? Number(total) : 0;
}

async function readAll(table: string, order: string | null): Promise<unknown[]> {
  const rows: unknown[] = [];
  for (let from = 0; ; from += PAGE) {
    const params = new URLSearchParams({ select: '*' });
    if (order) params.set('order', `${order}.asc`);
    const res = await fetch(`${url}/rest/v1/${encodeURIComponent(table)}?${params}`, {
      headers: { ...headers, Range: `${from}-${from + PAGE - 1}`, 'Range-Unit': 'items' },
    });
    if (!res.ok && res.status !== 206) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const page = (await res.json()) as unknown[];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

async function main() {
  const { spec, tables } = await listTables();
  const project = new URL(url!).hostname.split('.')[0];
  console.log(`Project ${project}: ${tables.length} tables/views exposed by the API${dryRun ? ' (dry run: counts only)' : ''}\n`);

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const dir = join(homedir(), 'xlu-erp-backups', stamp);
  if (!dryRun) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, '_openapi.json'), JSON.stringify(spec, null, 2));
  }

  const manifest: Record<string, number | string> = {};
  let failed = 0;
  for (const table of tables) {
    try {
      if (dryRun) {
        manifest[table] = await countRows(table);
      } else {
        const rows = await readAll(table, orderColumn(spec, table));
        writeFileSync(join(dir, `${table}.json`), JSON.stringify(rows, null, 2));
        manifest[table] = rows.length;
      }
      console.log(`  ${table.padEnd(34)} ${String(manifest[table]).padStart(7)} rows`);
    } catch (error) {
      failed++;
      manifest[table] = `FAILED: ${(error as Error).message}`;
      console.log(`  ${table.padEnd(34)} ❌ ${(error as Error).message}`);
    }
  }

  if (!dryRun) {
    writeFileSync(
      join(dir, 'manifest.json'),
      JSON.stringify({ project, created_at: new Date().toISOString(), tables: manifest }, null, 2),
    );
    console.log(`\n✅ Saved to ${dir}`);
  }
  if (failed) {
    console.error(`\n❌ ${failed} table(s) failed — the backup is incomplete.`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('❌', (error as Error).message);
  process.exit(1);
});
