'use client';

/**
 * "Sync photos from Slack" on /erp/employees (admins only). Runs
 * syncSlackPhotosAction and reports who was updated and who couldn't be
 * found in Slack.
 */

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@/lib/toast';
import { syncSlackPhotosAction } from '@/actions/erp/slack-avatars';
import { SECONDARY_ACTION_CLASS } from './PageChrome';

export default function SyncSlackPhotosButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const sync = () =>
    startTransition(async () => {
      const result = await syncSlackPhotosAction();
      if (!result.success) {
        toast.error(result.error, { duration: 8000 });
        return;
      }

      const s = result.summary;
      toast.success(
        s.updated === 1 ? '1 photo updated from Slack.' : `${s.updated} photos updated from Slack.`,
      );
      if (!s.emailsVisible) {
        toast.warning(
          'Slack hid members’ emails, so people were matched by name only. Add the users:read.email scope to the Slack app.',
          { duration: 10000 },
        );
      }
      if (s.unmatched.length) {
        toast.warning(`Not found in Slack: ${s.unmatched.join(', ')}.`, { duration: 10000 });
      }
      if (s.noPhoto.length) {
        toast(`No photo uploaded on Slack: ${s.noPhoto.join(', ')}.`, { duration: 8000 });
      }
      router.refresh();
    });

  return (
    <button type='button' onClick={sync} disabled={pending} className={SECONDARY_ACTION_CLASS}>
      {pending ? 'Syncing photos…' : 'Sync photos from Slack'}
    </button>
  );
}
