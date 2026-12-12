/**
 * Star navigation entries, shared by the desktop sidebar (ERPSidebar) and the
 * mobile menu (ERPLayoutWrapper), which keep separate copies of the nav list.
 */

const STAR_PATH = 'M11.48 3.5a.56.56 0 011.04 0l2.13 5.11 5.52.44c.5.04.7.66.32.99l-4.2 3.6 1.28 5.38a.56.56 0 01-.84.61L12 16.73l-4.73 2.9a.56.56 0 01-.84-.61l1.28-5.38-4.2-3.6a.56.56 0 01.32-.99l5.52-.44 2.13-5.11z';

function StarIcon({ className }: { className: string }) {
  return (
    <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='2'>
      <path strokeLinecap='round' strokeLinejoin='round' d={STAR_PATH} />
    </svg>
  );
}

function TrophyIcon({ className }: { className: string }) {
  return (
    <svg className={className} fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='2'>
      <path strokeLinecap='round' strokeLinejoin='round' d='M8 21h8m-4-4v4m-5-17h10v5a5 5 0 01-10 0V4zM7 6H4v1a3 3 0 003 3m10-4h3v1a3 3 0 01-3 3' />
    </svg>
  );
}

/** Star Log entry in the main nav — shown only to the Star Log viewer. */
export const STAR_LOG_NAV_ITEM = {
  href: '/erp/stars',
  label: 'Star Log',
  icon: <StarIcon className='w-5 h-5' />,
};

/** "My Workspace" entries for admins/HR who are also staff. */
export const STAR_WORKSPACE_ITEMS = [
  { href: '/employee/stars', label: 'My Stars', icon: <StarIcon className='w-4 h-4' /> },
];

/** "My Workspace" leaderboard entry — shown only to the Star Log viewer. */
export const LEADERBOARD_WORKSPACE_ITEM = {
  href: '/employee/leaderboard',
  label: 'Leaderboard',
  icon: <TrophyIcon className='w-4 h-4' />,
};
