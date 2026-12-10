/**
 * Employee Payslips Page
 */

import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import { getMyPayslipsAction } from '@/actions/erp/employee-payslips';
import PayslipList from '@/components/erp/employee/PayslipList';
import { PageHeader } from '@/components/employee/ui';

export const metadata = { title: 'Payslips' };

export default async function EmployeePayslipsPage() {
  await requireFullPortalAccess();
  const payslips = await getMyPayslipsAction();

  return (
    <div>
      <PageHeader eyebrow='Pay' title='Payslips' subtitle='Amounts stay hidden until you choose to show them' />
      <PayslipList payslips={payslips} />
    </div>
  );
}
