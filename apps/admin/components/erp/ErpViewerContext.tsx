'use client';

/**
 * Facts about the signed-in ERP user that the client nav and header need,
 * worked out once on the server by app/erp/layout.tsx:
 *
 * - canViewStarLog: whether to show the Star Log nav link (isStarLogViewer).
 *   This only hides the link: /erp/stars and its CSV export check access
 *   themselves.
 * - canManageBlog: whether to show the Blog management nav link (the linked
 *   employee is on blog_access). Only hides the link: /erp/blog checks
 *   access itself, and so does every blog action.
 * - name / avatarUrl: the employee record linked to this login, for the
 *   header's avatar. Null for logins with no linked employee.
 */

import { createContext, useContext } from 'react';

export interface ErpViewer {
  canViewStarLog: boolean;
  canManageBlog: boolean;
  name: string | null;
  avatarUrl: string | null;
}

const ErpViewerContext = createContext<ErpViewer>({
  canViewStarLog: false,
  canManageBlog: false,
  name: null,
  avatarUrl: null,
});

export function ErpViewerProvider({
  viewer,
  children,
}: {
  viewer: ErpViewer;
  children: React.ReactNode;
}) {
  return <ErpViewerContext.Provider value={viewer}>{children}</ErpViewerContext.Provider>;
}

export function useErpViewer(): ErpViewer {
  return useContext(ErpViewerContext);
}

export function useCanViewStarLog(): boolean {
  return useContext(ErpViewerContext).canViewStarLog;
}

export function useCanManageBlog(): boolean {
  return useContext(ErpViewerContext).canManageBlog;
}
