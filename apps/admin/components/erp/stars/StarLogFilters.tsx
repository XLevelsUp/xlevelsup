'use client';

/**
 * Star Log filters: month, giver, receiver. They live in the URL, so a
 * filtered view can be shared and the CSV export uses the same filters.
 */

import { useRouter, useSearchParams } from 'next/navigation';
import MonthPicker from '@/components/erp/MonthPicker';
import type { StarLogPerson } from '@/lib/erp/stars';

const SELECT_CLASS =
  'w-full px-3 py-1.5 text-sm bg-dark-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-[var(--cyan)]';

export default function StarLogFilters({ people }: { people: StarLogPerson[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const update = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete('page');
    router.push(`/erp/stars?${params.toString()}`);
  };

  const personSelect = (key: 'giver' | 'receiver', label: string) => (
    <div>
      <label htmlFor={`star-filter-${key}`} className='block text-xs text-gray-400 mb-1'>
        {label}
      </label>
      <select
        id={`star-filter-${key}`}
        value={searchParams.get(key) ?? ''}
        onChange={(e) => update(key, e.target.value)}
        className={SELECT_CLASS}
      >
        <option value=''>Anyone</option>
        {people.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} ({p.employeeCode})
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
      <div>
        <span className='block text-xs text-gray-400 mb-1'>Month</span>
        <MonthPicker
          compact
          value={searchParams.get('month') ?? ''}
          onChange={(value) => update('month', value)}
          placeholder='All months'
        />
      </div>
      {personSelect('giver', 'Given by')}
      {personSelect('receiver', 'Given to')}
    </div>
  );
}
