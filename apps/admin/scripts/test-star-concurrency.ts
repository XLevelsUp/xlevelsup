/**
 * Concurrency test for the daily star limit — DEV DATABASE ONLY.
 *
 * Fires many give_star calls for one giver at the same moment (to different
 * receivers, as a double click across tabs would) and checks that no more
 * succeed than the giver's daily allowance: 1 for an employee, 2 for an admin.
 *
 * ⚠️ Stars are append-only, so the stars this creates stay in that database,
 * and the giver has no stars left today. Never point this at production.
 *
 * Usage (from apps/admin):
 *   STAR_TEST_ALLOW_WRITES=1 npx tsx scripts/test-star-concurrency.ts <giverEmployeeId> [parallel=10]
 */

import { createClient } from '@supabase/supabase-js';
import * as path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

// The production project's ref (see env.example). Refuse to touch it.
const PRODUCTION_REF = 'vwgsbstkbjygokydvnia';

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local');
  if (url.includes(PRODUCTION_REF)) throw new Error('Refusing to run against the production project.');
  if (process.env.STAR_TEST_ALLOW_WRITES !== '1') {
    throw new Error('This writes permanent stars. Set STAR_TEST_ALLOW_WRITES=1 to confirm this is a dev database.');
  }

  const giverId = Number(process.argv[2]);
  const parallel = Number(process.argv[3] ?? 10);
  if (!Number.isInteger(giverId) || giverId <= 0) throw new Error('Pass the giver employee id.');

  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: before, error: allowanceError } = await supabase.rpc('star_allowance_today', { p_employee: giverId });
  if (allowanceError) throw allowanceError;
  const { allowance, remaining } = before[0];
  console.log(`Giver ${giverId}: allowance ${allowance}, remaining before ${remaining}`);
  if (remaining === 0) throw new Error('This giver has no stars left today; pick another or wait until tomorrow (IST).');

  const { data: receivers, error: receiverError } = await supabase
    .from('employees')
    .select('id')
    .eq('status', 'active')
    .neq('employment_type', 'freelancer')
    .neq('id', giverId)
    .limit(parallel);
  if (receiverError) throw receiverError;
  if (!receivers?.length) throw new Error('No eligible receivers found.');

  const results = await Promise.all(
    Array.from({ length: parallel }, (_, i) =>
      supabase.rpc('give_star', {
        p_giver: giverId,
        p_receiver: receivers[i % receivers.length].id,
        p_reason: `Concurrency test star number ${i + 1}`,
      }),
    ),
  );

  const succeeded = results.filter((r) => !r.error).length;
  const codes = results.filter((r) => r.error).map((r) => r.error!.code);
  console.log(`Succeeded: ${succeeded} of ${parallel}. Refusals: ${JSON.stringify(countBy(codes))}`);

  const { data: after } = await supabase.rpc('star_allowance_today', { p_employee: giverId });
  console.log(`Remaining after: ${after?.[0]?.remaining}`);

  if (succeeded !== remaining) {
    console.error(`❌ FAIL: expected exactly ${remaining} to succeed`);
    process.exit(1);
  }
  console.log('✅ PASS: parallel requests could not exceed the daily limit');
}

function countBy(values: (string | undefined)[]): Record<string, number> {
  return values.reduce<Record<string, number>>((acc, v) => {
    const k = v ?? 'unknown';
    acc[k] = (acc[k] ?? 0) + 1;
    return acc;
  }, {});
}

main().catch((error) => {
  console.error('❌', error instanceof Error ? error.message : error);
  process.exit(1);
});
