/**
 * Blog management entry, shared by the desktop sidebar (ERPSidebar) and the
 * mobile menu (ERPLayoutWrapper), which keep separate copies of the nav list.
 * Shown only to people on blog_access (ErpViewer.canManageBlog).
 */

/** Blog management entry in the main nav — shown only to people on blog_access. */
export const BLOG_NAV_ITEM = {
  href: '/erp/blog',
  label: 'Blog management',
  icon: (
    <svg className='w-5 h-5' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='2'>
      <path strokeLinecap='round' strokeLinejoin='round' d='M4 20h4L19 9l-4-4L4 16zM14 6l4 4' />
    </svg>
  ),
};
