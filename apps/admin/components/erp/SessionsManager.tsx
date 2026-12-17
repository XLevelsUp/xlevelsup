'use client';

import { Fragment, useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import MonthPicker from './MonthPicker';
import OfficeLocationsPanel from './OfficeLocationsPanel';
import type { Employee } from '@/types/erp';
import type { TimeLogWithEmployee } from '@/lib/erp/time-logs';
import {
  formatDistance,
  summariseDay,
  type DayWorkPlace,
  type DayWorkPlaceSummary,
  type OfficeLocation,
  type PlaceReading,
  type SessionPlaces,
} from '@/lib/erp/geofence';
import { getGoogleMapsLink } from '@/lib/utils/geolocation';
import { formatDisplayDate, formatDuration } from '@/lib/erp/utils';
import Link from 'next/link';
import { SortableHeaderCell, SortStatus } from './Table';
import { useTableSort } from './useTableSort';
import { dateSortValue } from '@/lib/table-sort';

const SESSION_HEADERS = [
  { label: 'Date', sortKey: 'date', align: 'left' },
  { label: 'Employee', sortKey: 'employee', align: 'left' },
  { label: 'Department', sortKey: 'department', align: 'left' },
  { label: 'Sessions', sortKey: 'sessions', align: 'center' },
  // Shown only when work-place data is passed (admins and HR).
  { label: 'Work Location', sortKey: 'place', align: 'center', placesOnly: true },
  { label: 'Total Hours', sortKey: 'hours', align: 'right' },
  { label: 'Status', sortKey: 'status', align: 'center' },
  { label: 'Actions', align: 'center' },
] as const;

/**
 * Office vs work from home for each session, worked out on the server from
 * the clock-in location (lib/erp/geofence.ts). Only passed for admins and HR;
 * null for anyone else, who then sees no location at all.
 */
interface WorkPlacesData {
  places: Record<number, SessionPlaces>;
  offices: OfficeLocation[];
  officesTableMissing: boolean;
}

interface SessionsManagerProps {
  employees: Employee[];
  initialTimeLogs: TimeLogWithEmployee[];
  initialMonth: string;
  initialEmployeeId?: number;
  workPlaces: WorkPlacesData | null;
}

type PlaceFilter = 'all' | DayWorkPlace;

const DAY_PLACE_LABELS: Record<DayWorkPlace, string> = {
  office: '🏢 Office',
  wfh: '🏠 WFH',
  mixed: '🏢 + 🏠 Office + WFH',
  unknown: 'No location',
};

const DAY_PLACE_STYLES: Record<DayWorkPlace, string> = {
  office: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  wfh: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  mixed: 'bg-cyan/10 text-cyan border-cyan/30',
  unknown: 'bg-gray-800 text-gray-400 border-gray-700',
};

const PLACE_SORT_ORDER: Record<DayWorkPlace, number> = {
  office: 0,
  mixed: 1,
  wfh: 2,
  unknown: 3,
};

// Readings worse than this are flagged so an admin knows not to lean on them.
const ROUGH_ACCURACY_METERS = 100;

function PlaceBadge({ place, noOffice }: { place: DayWorkPlace; noOffice: boolean }) {
  const label = place === 'unknown' && noOffice ? 'No office set' : DAY_PLACE_LABELS[place];
  return (
    <span
      className={`inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-semibold border ${DAY_PLACE_STYLES[place]}`}
    >
      {label}
    </span>
  );
}

/** One clock-in or clock-out reading: where it was, how far, how accurate. */
function ReadingDetail({ reading, noOffice }: { reading: PlaceReading; noOffice: boolean }) {
  const hasPoint = reading.latitude !== undefined && reading.longitude !== undefined;
  if (!hasPoint) {
    return <span className='text-gray-500 ml-1'>· no location</span>;
  }

  let label: string;
  if (reading.place === 'office') label = `🏢 ${reading.officeName}`;
  else if (reading.place === 'wfh')
    label = `🏠 WFH · ${formatDistance(reading.distanceMeters ?? 0)} from office`;
  else label = noOffice ? '📍 location recorded' : '📍';

  const rough =
    reading.accuracyMeters !== undefined && reading.accuracyMeters > ROUGH_ACCURACY_METERS;

  return (
    <span className='ml-1'>
      ·{' '}
      <a
        href={getGoogleMapsLink(reading.latitude!, reading.longitude!)}
        target='_blank'
        rel='noopener noreferrer'
        onClick={(e) => e.stopPropagation()}
        className={`hover:underline ${
          reading.place === 'office'
            ? 'text-emerald-300'
            : reading.place === 'wfh'
              ? 'text-purple-300'
              : 'text-gray-400'
        }`}
        title='Open in Google Maps'
      >
        {label}
      </a>
      {reading.accuracyMeters !== undefined && (
        <span
          className={rough ? 'text-yellow-400 ml-1' : 'text-gray-500 ml-1'}
          title={rough ? 'Rough reading; the device was unsure where it was' : 'Reported accuracy'}
        >
          (±{formatDistance(reading.accuracyMeters)})
        </span>
      )}
    </span>
  );
}

export default function SessionsManager({
  employees,
  initialTimeLogs,
  initialMonth,
  initialEmployeeId,
  workPlaces,
}: SessionsManagerProps) {
  const router = useRouter();
  const [month, setMonth] = useState(initialMonth);
  const [employeeId, setEmployeeId] = useState<number | undefined>(
    initialEmployeeId,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [placeFilter, setPlaceFilter] = useState<PlaceFilter>('all');
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  const showPlaces = workPlaces !== null;
  const noOffice = !workPlaces || workPlaces.offices.length === 0;
  const columnCount = showPlaces ? 8 : 7;

  const applyFilters = (overrides?: Partial<{ month: string; employeeId: number | undefined }>) => {
    const next = { month, employeeId, ...overrides };
    const params = new URLSearchParams();
    params.set('month', next.month);
    if (next.employeeId) params.set('employee_id', next.employeeId.toString());

    router.push(`/erp/attendance/sessions?${params.toString()}`);
  };

  const toggleRow = (key: string) => {
    setExpandedRows((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Group logs by employee and date
  const groupedSessions: Record<string, {
    employee: TimeLogWithEmployee['employee'];
    date: string;
    sessions: TimeLogWithEmployee[];
    totalHours: number;
    hasActiveSession: boolean;
  }> = {};

  initialTimeLogs.forEach((log) => {
    const empId = log.employee_id;
    const date = log.date;
    const groupKey = `${empId}_${date}`;

    if (!groupedSessions[groupKey]) {
      groupedSessions[groupKey] = {
        employee: log.employee,
        date,
        sessions: [],
        totalHours: 0,
        hasActiveSession: false,
      };
    }

    groupedSessions[groupKey].sessions.push(log);

    if (log.status === 'active') {
      groupedSessions[groupKey].hasActiveSession = true;
    }

    groupedSessions[groupKey].totalHours += log.total_hours || 0;
  });

  // Convert to array and sort by date descending
  const groupedArray = Object.entries(groupedSessions).map(([key, value]) => {
    // Where the day was worked: office, WFH, both, or unknown.
    const day: DayWorkPlaceSummary | null = workPlaces
      ? summariseDay(
          value.sessions
            .filter((s) => workPlaces.places[s.id])
            .map((s) => ({ places: workPlaces.places[s.id], total_hours: s.total_hours })),
        )
      : null;
    return { key, ...value, day };
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Filter grouped results by search query locally
  const searchedGrouped = groupedArray.filter((group) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      group.employee?.name?.toLowerCase().includes(query) ||
      group.employee?.employee_id?.toLowerCase().includes(query) ||
      group.employee?.department?.toLowerCase().includes(query)
    );
  });

  const filteredGrouped = searchedGrouped.filter(
    (group) => placeFilter === 'all' || group.day?.place === placeFilter,
  );

  // Month at a glance for whatever the search narrows to (ignores the place
  // filter, so the counts don't collapse to the one chosen).
  const placeTotals = showPlaces
    ? searchedGrouped.reduce(
        (totals, group) => {
          if (!group.day) return totals;
          totals.days[group.day.place] += 1;
          totals.officeHours += group.day.officeHours;
          totals.wfhHours += group.day.wfhHours;
          return totals;
        },
        {
          days: { office: 0, wfh: 0, mixed: 0, unknown: 0 } as Record<DayWorkPlace, number>,
          officeHours: 0,
          wfhHours: 0,
        },
      )
    : null;

  const { rows: sortedGrouped, sortProps } = useTableSort(filteredGrouped, {
    date: { value: (g) => dateSortValue(g.date), firstDirection: 'desc' },
    employee: (g) => g.employee?.name,
    department: (g) => g.employee?.department,
    sessions: { value: (g) => g.sessions.length, firstDirection: 'desc' },
    // Office first, then both, WFH, no location; days without data last.
    place: (g) => (g.day ? PLACE_SORT_ORDER[g.day.place] : null),
    hours: { value: (g) => g.totalHours, firstDirection: 'desc' },
    // Clocked-in days first.
    status: (g) => (g.hasActiveSession ? 0 : 1),
  });
  const headers = SESSION_HEADERS.filter((h) => showPlaces || !('placesOnly' in h));
  const sortedLabel = headers.find((h) => 'sortKey' in h && h.sortKey === sortProps.sort?.key)?.label;

  const formatTime = (timeString: string) => {
    try {
      const date = new Date(timeString);
      return date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return timeString;
    }
  };

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4'>
        <div>
          <h1 className='text-3xl font-bold gradient-text'>
            🕒 Detailed Sessions History
          </h1>
          <p className='text-gray-400 mt-2'>
            View log-in / log-out sessions and working hours for each employee
          </p>
        </div>
        <Link href='/erp/attendance'>
          <Button variant='secondary'>
            ← Back to Attendance
          </Button>
        </Link>
      </div>

      {workPlaces && (
        <OfficeLocationsPanel
          offices={workPlaces.offices}
          tableMissing={workPlaces.officesTableMissing}
        />
      )}

      {/* Filters */}
      <div className='glass p-4 rounded-lg'>
        <div className={`grid grid-cols-1 gap-4 ${showPlaces ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}>
          <div>
            <label className='block text-sm font-medium mb-2'>Month</label>
            <MonthPicker
              value={month}
              onChange={(next) => {
                setMonth(next);
                applyFilters({ month: next });
              }}
            />
          </div>
          <div>
            <label className='block text-sm font-medium mb-2'>Employee</label>
            <select
              value={employeeId || ''}
              onChange={(e) => {
                const next = e.target.value ? parseInt(e.target.value) : undefined;
                setEmployeeId(next);
                applyFilters({ employeeId: next });
              }}
              className='w-full px-4 py-2 rounded-lg bg-dark-800 border border-gray-700 text-white focus:outline-none focus:border-cyan transition-colors'
            >
              <option value=''>All Employees</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.employee_id})
                </option>
              ))}
            </select>
          </div>
          {showPlaces && (
            <div>
              <label htmlFor='place-filter' className='block text-sm font-medium mb-2'>Work Location</label>
              <select
                id='place-filter'
                value={placeFilter}
                onChange={(e) => setPlaceFilter(e.target.value as PlaceFilter)}
                className='w-full px-4 py-2 rounded-lg bg-dark-800 border border-gray-700 text-white focus:outline-none focus:border-cyan transition-colors'
              >
                <option value='all'>All</option>
                <option value='office'>Office only</option>
                <option value='wfh'>WFH only</option>
                <option value='mixed'>Office + WFH</option>
                <option value='unknown'>No location</option>
              </select>
            </div>
          )}
          <div>
            <label className='block text-sm font-medium mb-2'>Local Search</label>
            <input
              type='text'
              placeholder='Search by name, ID or dept...'
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className='w-full px-4 py-2 rounded-lg bg-dark-800 border border-gray-700 text-white focus:outline-none focus:border-cyan transition-colors'
            />
          </div>
        </div>

        {placeTotals && !noOffice && searchedGrouped.length > 0 && (
          <div className='mt-4 pt-4 border-t border-gray-800 flex flex-wrap gap-x-6 gap-y-2 text-sm'>
            <span className='text-gray-400'>
              Days: <span className='text-emerald-300 font-semibold'>{placeTotals.days.office}</span> office ·{' '}
              <span className='text-purple-300 font-semibold'>{placeTotals.days.wfh}</span> WFH ·{' '}
              <span className='text-cyan font-semibold'>{placeTotals.days.mixed}</span> both ·{' '}
              <span className='text-gray-300 font-semibold'>{placeTotals.days.unknown}</span> no location
            </span>
            <span className='text-gray-400'>
              Hours: <span className='text-emerald-300 font-semibold'>{formatDuration(placeTotals.officeHours, true)}</span> office ·{' '}
              <span className='text-purple-300 font-semibold'>{formatDuration(placeTotals.wfhHours, true)}</span> WFH
            </span>
          </div>
        )}
      </div>

      {/* Grouped Table */}
      <div className='glass rounded-lg overflow-hidden'>
        {filteredGrouped.length === 0 ? (
          <div className='text-center py-12 text-gray-400'>
            <p>No login/logout sessions found for the selected filters.</p>
          </div>
        ) : (
          <div className='overflow-x-auto'>
            <SortStatus label={sortedLabel} sort={sortProps.sort} sortFailed={sortProps.sortFailed} />
            <table className='w-full border-collapse'>
              <thead>
                <tr className='border-b border-gray-700 select-none'>
                  {headers.map((h) => (
                    <SortableHeaderCell
                      key={h.label}
                      label={h.label}
                      sortKey={'sortKey' in h ? h.sortKey : undefined}
                      sort={sortProps.sort}
                      onSort={sortProps.onSort}
                      align={h.align}
                      className='px-4 py-3 text-sm font-semibold text-gray-300 uppercase'
                    />
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedGrouped.map((group) => {
                  const isExpanded = !!expandedRows[group.key];
                  return (
                    <Fragment key={group.key}>
                      <tr
                        className={`border-b border-gray-800 hover:bg-dark-700 transition-colors cursor-pointer ${
                          isExpanded ? 'bg-dark-700/50' : ''
                        }`}
                        onClick={() => toggleRow(group.key)}
                      >
                        <td className='px-4 py-4 text-sm font-medium text-white'>
                          {formatDisplayDate(group.date)}
                        </td>
                        <td className='px-4 py-4'>
                          <div className='font-medium text-white'>{group.employee?.name}</div>
                          <div className='text-xs text-gray-500'>{group.employee?.employee_id}</div>
                        </td>
                        <td className='px-4 py-4 text-sm text-gray-300'>
                          {group.employee?.department}
                        </td>
                        <td className='px-4 py-4 text-center text-sm text-white font-medium'>
                          {group.sessions.length} session{group.sessions.length > 1 ? 's' : ''}
                        </td>
                        {showPlaces && (
                          <td className='px-4 py-4 text-center'>
                            {group.day && <PlaceBadge place={group.day.place} noOffice={noOffice} />}
                          </td>
                        )}
                        <td className='px-4 py-4 text-right text-sm text-cyan font-bold'>
                          {formatDuration(group.totalHours, true)}
                        </td>
                        <td className='px-4 py-4 text-center'>
                          {group.hasActiveSession ? (
                            <span className='px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-500/20 text-green-400'>
                              🔴 Clocked In
                            </span>
                          ) : (
                            <span className='px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-700 text-gray-300'>
                              Completed
                            </span>
                          )}
                        </td>
                        <td className='px-4 py-4 text-center'>
                          <button
                            className='text-xs font-semibold text-cyan hover:underline transition-colors'
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleRow(group.key);
                            }}
                          >
                            {isExpanded ? 'Hide Details ▲' : 'Show Sessions ▼'}
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Details Container */}
                      {isExpanded && (
                        <tr className='bg-[#0a0a0a]/80 border-b border-gray-800'>
                          <td colSpan={columnCount} className='px-6 py-4'>
                            <div className='space-y-3 pl-4 border-l-2 border-cyan/40'>
                              <div className='flex flex-wrap items-baseline justify-between gap-2 mb-2'>
                                <p className='text-xs font-semibold uppercase tracking-wider text-gray-400'>
                                  Session History Breakdown ({group.sessions.length} session{group.sessions.length > 1 ? 's' : ''}):
                                </p>
                                {group.day && !noOffice && (group.day.officeHours > 0 || group.day.wfhHours > 0) && (
                                  <p className='text-xs text-gray-400'>
                                    <span className='text-emerald-300'>Office {formatDuration(group.day.officeHours, true)}</span>
                                    {' · '}
                                    <span className='text-purple-300'>WFH {formatDuration(group.day.wfhHours, true)}</span>
                                    {group.day.unknownHours > 0 && (
                                      <> · No location {formatDuration(group.day.unknownHours, true)}</>
                                    )}
                                  </p>
                                )}
                              </div>
                              <div className='grid grid-cols-1 gap-2'>
                                {group.sessions.map((session, index) => {
                                  const places = workPlaces?.places[session.id];
                                  return (
                                  <div
                                    key={session.id}
                                    className='bg-dark-800/60 border border-gray-800/80 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm'
                                  >
                                    <div className='space-y-1'>
                                      <div className='flex flex-wrap items-center gap-2'>
                                        <span className='text-xs bg-cyan/10 text-cyan px-2 py-0.5 rounded border border-cyan/20'>
                                          Session {group.sessions.length - index}
                                        </span>
                                        <span className={`text-xs px-2 py-0.5 rounded ${
                                          session.status === 'active'
                                            ? 'bg-green-500/20 text-green-400'
                                            : 'bg-gray-800 text-gray-400'
                                        }`}>
                                          {session.status.toUpperCase()}
                                        </span>
                                        {places && <PlaceBadge place={places.place} noOffice={noOffice} />}
                                      </div>
                                      <div className='text-xs text-gray-400 mt-1'>
                                        <strong>In:</strong> {formatTime(session.clock_in_time)}
                                        {places && <ReadingDetail reading={places.clockIn} noOffice={noOffice} />}
                                      </div>
                                      <div className='text-xs text-gray-400'>
                                        <strong>Out:</strong> {session.clock_out_time ? formatTime(session.clock_out_time) : 'In Progress'}
                                        {places?.clockOut && <ReadingDetail reading={places.clockOut} noOffice={noOffice} />}
                                      </div>
                                    </div>
                                    <div className='text-right'>
                                      <div className='text-xs text-gray-500'>Duration</div>
                                      <div className='font-mono font-bold text-white text-base'>
                                        {session.total_hours ? formatDuration(session.total_hours, true) : 'Ongoing'}
                                      </div>
                                      {session.notes && (
                                        <p className='text-xs text-gray-400 italic max-w-xs truncate mt-1'>
                                          &ldquo;{session.notes}&rdquo;
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
