'use client';

/**
 * Shown when a change went through but the website couldn't be told to
 * refresh (actions return siteRefreshed: false). Offers a "Refresh site"
 * button; otherwise the website updates by itself within about an hour.
 */

import { useState } from 'react';
import { refreshBlogSiteAction } from '@/actions/blog';
import { toast } from '@/lib/toast';

export default function SiteRefreshNotice({ show, onDone }: { show: boolean; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  if (!show) return null;
  const refresh = async () => {
    setBusy(true);
    const res = await refreshBlogSiteAction();
    setBusy(false);
    if (!res.success) return void toast.error(res.error);
    toast.success('The website is up to date');
    onDone();
  };
  return (
    <div role='status' className='mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100'>
      <span>Saved, but the website didn&apos;t refresh yet. It updates by itself within about an hour.</span>
      <button type='button' onClick={refresh} disabled={busy} className='rounded-lg bg-amber-400/20 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-400/30 disabled:opacity-60'>
        {busy ? 'Refreshing…' : 'Refresh site'}
      </button>
    </div>
  );
}
