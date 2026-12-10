'use client';

/**
 * Whether the signed-in ERP user may see the Star Log nav entry. Decided on
 * the server by app/erp/layout.tsx (isStarLogViewer) so the client nav never
 * needs to know who the viewer is. This only hides the link: /erp/stars and
 * its CSV export check access themselves.
 */

import { createContext, useContext } from 'react';

const StarLogAccessContext = createContext(false);

export function StarLogAccessProvider({
  canViewStarLog,
  children,
}: {
  canViewStarLog: boolean;
  children: React.ReactNode;
}) {
  return (
    <StarLogAccessContext.Provider value={canViewStarLog}>
      {children}
    </StarLogAccessContext.Provider>
  );
}

export function useCanViewStarLog(): boolean {
  return useContext(StarLogAccessContext);
}
