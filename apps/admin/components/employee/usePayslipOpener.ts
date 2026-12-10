'use client';

import { useState } from 'react';
import { toast } from '@/lib/toast';
import { getMyPayslipUrlAction } from '@/actions/erp/employee-payslips';

/** Opens one of the caller's payslips via a short-lived signed URL. */
export function usePayslipOpener() {
  const [openingId, setOpeningId] = useState<number | null>(null);
  const open = async (id: number) => {
    // Open the tab inside the click so phone browsers don't block it as a
    // pop-up, then point it at the signed URL once that arrives.
    const tab = window.open('', '_blank');
    setOpeningId(id);
    try {
      const { url } = await getMyPayslipUrlAction(id);
      if (url && tab) {
        tab.opener = null;
        tab.location.href = url;
      } else if (url) {
        window.location.href = url;
      } else {
        tab?.close();
        toast.error('Could not open payslip — it may have been removed.');
      }
    } catch {
      tab?.close();
      toast.error('Could not open payslip. Please try again.');
    } finally {
      setOpeningId(null);
    }
  };
  return { openingId, open };
}
