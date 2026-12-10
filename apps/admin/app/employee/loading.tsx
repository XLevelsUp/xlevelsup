/**
 * Shown the instant someone moves between employee-portal pages, while the
 * next page's data loads. The portal frame (sidebar / bottom tabs) stays put
 * around it, so only the content area shows this placeholder.
 */
export default function EmployeePortalLoading() {
  return (
    <div role='status' aria-live='polite' aria-label='Loading' className='space-y-6'>
      <div className='space-y-3'>
        <div className='skeleton h-3 w-24' />
        <div className='skeleton h-8 w-64 max-w-full' />
      </div>
      <div className='grid gap-4 lg:grid-cols-3'>
        <div className='skeleton h-64 lg:col-span-1' />
        <div className='skeleton h-64 lg:col-span-2' />
      </div>
      <div className='grid grid-cols-2 gap-4 md:grid-cols-4'>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className='skeleton h-24' />
        ))}
      </div>
      <span className='sr-only'>Loading…</span>
    </div>
  );
}
