'use client';

import Link from 'next/link';
import { getMonthName } from '@/lib/erp/utils';
import Spinner from '@/components/ui/Spinner';
import { Icon } from '../icons';
import SalaryAmount, { useSalaryVisible } from '../SalaryAmount';
import { usePayslipOpener } from '../usePayslipOpener';

export default function LatestPayslipCard({
  payslip,
}: {
  payslip: { id: number; month: string; net_salary: number } | null;
}) {
  const { visible, toggle } = useSalaryVisible();
  const { openingId, open } = usePayslipOpener();

  return (
    <div className='flex h-full flex-col rounded-2xl border border-white/[0.07] bg-[#111118] p-5'>
      <div className='flex items-center justify-between'>
        <p className='flex items-center gap-2 text-xs text-white/50'>
          <Icon name='wallet' className='h-4 w-4' />
          Latest payslip
        </p>
        <Link href='/employee/payslips' className='text-xs font-medium text-[var(--cyan)] hover:underline'>
          All
        </Link>
      </div>
      {payslip ? (
        <>
          <p className='mt-3 text-sm text-white/70'>{getMonthName(payslip.month)}</p>
          <div className='mt-1'>
            <SalaryAmount amount={payslip.net_salary} visible={visible} onToggle={toggle} />
          </div>
          <div className='min-h-4 flex-1' />
          <button
            type='button'
            onClick={() => open(payslip.id)}
            disabled={openingId === payslip.id}
            className='inline-flex h-9 w-fit items-center gap-2 rounded-full border border-white/10 px-3.5 text-xs font-medium text-white/80 transition-colors hover:bg-white/[0.06] disabled:opacity-60'
          >
            {openingId === payslip.id ? <Spinner className='h-3.5 w-3.5' /> : <Icon name='download' className='h-3.5 w-3.5' />}
            Download PDF
          </button>
        </>
      ) : (
        <p className='mt-3 text-sm text-white/45'>Your payslip appears here once salary is marked paid.</p>
      )}
    </div>
  );
}
