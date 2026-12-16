/**
 * Sync employees' profile photos from Slack — same as the "Sync photos from
 * Slack" button on /erp/employees.
 *
 *   npm run sync-slack-avatars -w @xlu/admin
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and
 * SLACK_BOT_TOKEN in apps/admin/.env.local.
 */

import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { syncSlackAvatars } from '../lib/erp/slack-avatars';

dotenv.config({ path: '.env.local' });

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('❌ Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local');
    process.exit(1);
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const s = await syncSlackAvatars(supabase);

  console.log(`Slack members: ${s.slackMembers}${s.emailsVisible ? '' : ' (emails hidden — add users:read.email)'}`);
  console.log(`Active employees: ${s.checked}`);
  console.log(`✅ Updated: ${s.updated}   Unchanged: ${s.unchanged}`);
  if (s.matchedByName.length) console.log(`Matched by name (emails differ): ${s.matchedByName.join(', ')}`);
  if (s.noPhoto.length) console.log(`No photo on Slack: ${s.noPhoto.join(', ')}`);
  if (s.unmatched.length) console.log(`⚠ Not found in Slack: ${s.unmatched.join(', ')}`);
}

main().catch((error) => {
  console.error('❌', (error as Error).message);
  process.exit(1);
});
