'use client';

/**
 * The logged-in employee's payslips: this financial year's total, a 12-month
 * chart of net pay, and the list with a breakdown per month. Amounts stay
 * blurred until "Show amounts" is tapped (remembered on this device). Each
 * payslip opens through a short-lived signed URL (employee-scoped action).
 */

import { useState } from 'react';
import type { EmployeePayslip } from '@/lib/erp/payroll';
import { formatCurrency, getMonthName } from '@/lib/erp/utils';
import Spinner from '@/components/ui/Spinner';
import { Icon } from '@/components/employee/icons';
import { EmptyState } from '@/components/employee/ui';
import { useSalaryVisible } from '@/components/employee/SalaryAmount';
import { usePayslipOpener } from '@/components/employee/usePayslipOpener';

const shortMonth = (m: string) => {
  const [y, mo] = m.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' });
};

/** Indian financial year (Apr–Mar) label and range for a YYYY-MM month. */
function financialYear(month: string) {
  const [y, m] = month.split('-').map(Number);
  const start = m >= 4 ? y : y - 1;
  return { start: `${start}-04`, end: `${start + 1}-03`, label: `FY ${start}–${String(start + 1).slice(2)}` };
}

export default function PayslipList({ payslips }: { payslips: EmployeePayslip[] }) {
  const { visible, toggle } = useSalaryVisible();
  const { openingId, open } = usePayslipOpener();
  const [expanded, setExpanded] = useState<number | null>(null);

  if (payslips.length === 0) {
    return (
      <div className='rounded-2xl border border-white/[0.07] bg-[#111118]'>
        <EmptyState icon='wallet' title='No payslips yet'>
          One appears here for each month your salary is marked paid.
        </EmptyState>
      </div>
    );
  }

  const sorted = [...payslips].sort((a, b) => b.month.localeCompare(a.month));
  const fy = financialYear(sorted[0].month);
  const fyTotal = sorted.filter((p) => p.month >= fy.start && p.month <= fy.end).reduce((s, p) => s + p.net_salary, 0);
  const chart = sorted.slice(0, 12).reverse();
  const max = Math.max(...chart.map((p) => p.net_salary), 1);
  const money = (n: number) => (
    <span className={`tabular-nums transition-[filter] duration-300 ${visible ? '' : 'select-none blur-md'}`} aria-hidden={!visible}>
      {formatCurrency(n)}
    </span>
  );

  return (
    <div className='space-y-4 lg:space-y-6'>
      <div className='flex justify-end'>
        <button
          type='button'
          onClick={toggle}
          className='inline-flex h-9 items-center gap-2 rounded-full border border-white/10 px-3.5 text-xs font-medium text-white/80 transition-colors hover:bg-white/[0.06]'
        >
          <Icon name={visible ? 'eyeOff' : 'eye'} className='h-4 w-4' />
          {visible ? 'Hide amounts' : 'Show amounts'}
        </button>
      </div>

      <div className='grid gap-4 lg:grid-cols-3 lg:gap-6'>
        <div className='rounded-2xl border border-white/[0.07] bg-[#111118] p-5'>
          <p className='text-xs text-white/50'>Latest · {getMonthName(sorted[0].month)}</p>
          <p className='mt-2 text-3xl font-semibold tracking-tight text-white'>{money(sorted[0].net_salary)}</p>
          <p className='mt-4 text-xs text-white/50'>Net paid in {fy.label}</p>
          <p className='mt-1 text-xl font-semibold text-emerald-300'>{money(fyTotal)}</p>
        </div>

        <div className='rounded-2xl border border-white/[0.07] bg-[#111118] p-5 lg:col-span-2'>
          <p className='text-xs text-white/50'>Net pay by month</p>
          <div className='mt-4 flex h-36 items-end gap-1.5 sm:gap-2.5' role='img' aria-label='Bar chart of net pay for recent months'>
            {chart.map((p) => (
              <div key={p.id} className='group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5'>
                <div
                  className='w-full max-w-10 rounded-t-md bg-gradient-to-t from-[#6C92FF]/50 to-[#12E5FE] transition-opacity group-hover:opacity-80'
                  style={{ height: `${Math.max(4, (p.net_salary / max) * 100)}%` }}
                  title={visible ? `${getMonthName(p.month)}: ${formatCurrency(p.net_salary)}` : getMonthName(p.month)}
                />
                <span className='text-[10px] text-white/40'>{shortMonth(p.month)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ul className='divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07] bg-[#111118]'>
        {sorted.map((payslip) => {
          const b = payslip.breakdown;
          const isOpen = expanded === payslip.id;
          const deductions = b
            ? ([
                ['PF', b.pf_deduction],
                ['ESI', b.esi_deduction],
                ['Professional tax', b.professional_tax_deduction],
                ['TDS', b.tds_deduction],
                ['Other', b.other_structured_deduction],
              ] as const).filter(([, v]) => v > 0)
            : [];
          return (
            <li key={payslip.id} className='p-4 md:p-5'>
              <div className='flex items-center gap-3'>
                <span className='grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-white/60'>
                  <Icon name='wallet' className='h-[18px] w-[18px]' />
                </span>
                <div className='min-w-0 flex-1'>
                  <p className='font-medium text-white'>{getMonthName(payslip.month)}</p>
                  <p className='text-sm text-white/55'>Net {money(payslip.net_salary)}</p>
                </div>
                {b && (
                  <button
                    type='button'
                    onClick={() => setExpanded(isOpen ? null : payslip.id)}
                    aria-expanded={isOpen}
                    className='hidden h-9 items-center rounded-full px-3 text-xs text-white/60 hover:bg-white/[0.05] hover:text-white sm:inline-flex'
                  >
                    {isOpen ? 'Hide details' : 'Details'}
                  </button>
                )}
                <button
                  type='button'
                  onClick={() => open(payslip.id)}
                  disabled={openingId === payslip.id}
                  aria-label={`Download payslip for ${getMonthName(payslip.month)}`}
                  className='inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-[var(--cyan)]/30 bg-[var(--cyan)]/10 px-3.5 text-xs font-semibold text-[var(--cyan)] transition-colors hover:bg-[var(--cyan)]/20 disabled:opacity-50'
                >
                  {openingId === payslip.id ? <Spinner className='h-3.5 w-3.5' /> : <Icon name='download' className='h-3.5 w-3.5' />}
                  <span className='hidden sm:inline'>{openingId === payslip.id ? 'Opening…' : 'PDF'}</span>
                </button>
              </div>
              {b && (
                <button
                  type='button'
                  onClick={() => setExpanded(isOpen ? null : payslip.id)}
                  aria-expanded={isOpen}
                  className='mt-2 text-xs text-white/50 sm:hidden'
                >
                  {isOpen ? 'Hide details' : 'Show details'}
                </button>
              )}
              {b && isOpen && (
                <dl className='mt-4 grid grid-cols-2 gap-x-6 gap-y-2 rounded-xl bg-black/30 p-4 text-sm sm:grid-cols-3'>
                  {(
                    [
                      ['Gross', b.gross_salary],
                      ['Basic', b.basic_salary],
                      ['HRA', b.hra],
                      ['Special allowance', b.special_allowance],
                      ['Other allowance', b.other_allowance],
                      ...deductions.map(([k, v]) => [`${k} (deduction)`, -v] as const),
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k}>
                      <dt className='text-xs text-white/45'>{k}</dt>
                      <dd className={v < 0 ? 'text-rose-300' : 'text-white'}>{money(Math.abs(v))}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
