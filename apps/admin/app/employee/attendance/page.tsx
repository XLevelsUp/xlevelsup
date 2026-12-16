/**
 * Employee Attendance Page
 * View attendance records and request changes / regularisation
 */

import { requireEmployeeAuth } from '@/lib/erp/employee-portal-auth';
import { getEmployeeAttendanceWithRequests } from '@/lib/erp/attendance-change-requests';
import { getEmployeeAttendanceChangeRequests } from '@/lib/erp/attendance-change-requests';
import { supabase } from '@/lib/supabase';
import type {
  AttendanceChangeRequest,
  AttendanceWithChangeRequest,
  TimeLog,
} from '@/types/erp';
import AttendanceRecordsTable from '@/components/erp/employee/AttendanceRecordsTable';
import AttendanceChangeRequestForm from '@/components/erp/employee/AttendanceChangeRequestForm';
import AttendanceChangeRequestsList from '@/components/erp/employee/AttendanceChangeRequestsList';
import RegularisationRequestForm from '@/components/erp/employee/RegularisationRequestForm';
import { getTimeLogsByRange, getTimeLogSummary } from '@/lib/erp/time-logs';
import { getAllHolidays } from '@/lib/erp/holidays';
import ClockInOut from '@/components/erp/employee/ClockInOut';
import Link from 'next/link';
import { PageHeader } from '@/components/employee/ui';
import LinkPendingSpinner from '@/components/ui/LinkPendingSpinner';

export default async function EmployeeAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{
    date?: string;
    missed?: string;
    tab?: string;
    attendanceId?: string;
    status?: string;
  }>;
}) {
  const session = await requireEmployeeAuth();
  const params = await searchParams;

  // Get attendance records for the last 3 months
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
  const startDate = threeMonthsAgo.toISOString().split('T')[0];

  // Independent, so loaded side by side — this page is also what every clock
  // in/out and request submitted here re-renders, so its load time is part of
  // each click. loadAttendanceHistory never rejects.
  const [timeLogSummary, { attendanceRecords, changeRequests, timeLogs, isFeatureAvailable }, holidays] =
    await Promise.all([
      getTimeLogSummary(session.id),
      loadAttendanceHistory(session.id, startDate),
      getAllHolidays(),
    ]);

  // Determine active form tab from URL param (default: regularisation)
  const activeTab = params?.tab === 'status' ? 'status' : 'regularisation';

  return (
    <div>
      <PageHeader
        eyebrow={session.employment_type === 'freelancer' ? undefined : 'Attendance'}
        title='My attendance'
        subtitle='Your clock-ins, the last three months of records, and corrections'
        actions={
          isFeatureAvailable ? (
            <a
              href='#request'
              className='inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-[#0a0a0f] transition-colors hover:bg-white/90 lg:hidden'
            >
              Request a correction
            </a>
          ) : undefined
        }
      />
      <div>
        {!isFeatureAvailable && (
          <div className="mb-6 bg-yellow-900/20 border border-yellow-700/30 rounded-lg p-6">
            <div className="flex items-start gap-3">
              <div className="text-2xl">⚠️</div>
              <div>
                <h3 className="text-lg font-semibold text-yellow-300 mb-2">
                  Feature Not Available Yet
                </h3>
                <p className="text-sm text-yellow-200 mb-3">
                  The attendance regularisation feature requires a database migration to be run by
                  your administrator.
                </p>
                <p className="text-xs text-yellow-300 font-mono bg-yellow-900/30 p-2 rounded">
                  Admin: Run db/migrations/add-regularisation-fields.sql in Supabase
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
          {/* Left — Clock In/Out + Attendance Records + Requests History */}
          <div className="min-w-0 space-y-4 lg:col-span-2 lg:space-y-6">
            {/* Clock In / Clock Out. The card is h-full so it fills its slot on
                the dashboard; this wrapper has no set height, so here it is only
                as tall as its content instead of the whole stretched column. */}
            <div>
              <ClockInOut employeeId={session.id} initialSummary={timeLogSummary} />
            </div>

            {/* Attendance Calendar / Table */}
            <div className="rounded-2xl border border-white/[0.07] bg-[#111118] p-4 md:p-6">
              <h2 className="mb-4 text-[15px] font-semibold">Records · last 3 months</h2>
              <AttendanceRecordsTable
                records={attendanceRecords}
                employeeId={session.id}
                timeLogs={timeLogs}
                holidays={holidays}
              />
            </div>

            {/* Change Requests List */}
            {isFeatureAvailable && (
              <div className="rounded-2xl border border-white/[0.07] bg-[#111118] p-4 md:p-6">
                <h2 className="mb-4 text-[15px] font-semibold">My correction requests</h2>
                <AttendanceChangeRequestsList requests={changeRequests} />
              </div>
            )}
          </div>

          {/* Right — Request Forms */}
          {isFeatureAvailable && (
            <div id="request" className="scroll-mt-20 lg:col-span-1">
              <div className="rounded-2xl border border-white/[0.07] bg-[#111118] p-4 md:p-6 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto overscroll-contain">
                {/* Tab switcher */}
                {/* Soft navigations (was a full page reload per tab click),
                    with a spinner while the other form renders server-side. */}
                <div className="flex gap-1 mb-5 bg-black/40 p-1 rounded-xl">
                  <Link
                    href="?tab=regularisation"
                    scroll={false}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 text-xs py-2 rounded-lg transition-colors font-medium ${
                      activeTab === 'regularisation'
                        ? 'bg-[var(--cyan)] text-black'
                        : 'text-gray-400 hover:text-gray-200'
                    }`}
                  >
                    Fix clock times
                    <LinkPendingSpinner />
                  </Link>
                  <Link
                    href="?tab=status"
                    scroll={false}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 text-xs py-2 rounded-lg transition-colors font-medium ${
                      activeTab === 'status'
                        ? 'bg-[var(--cyan)] text-black'
                        : 'text-gray-400 hover:text-gray-200'
                    }`}
                  >
                    Change status
                    <LinkPendingSpinner />
                  </Link>
                </div>

                {activeTab === 'regularisation' ? (
                  <>
                    <h2 className="text-lg font-bold mb-1">Time Regularisation</h2>
                    <p className="text-xs text-gray-400 mb-4">
                      Request corrections for missed or incorrect clock-in / clock-out times
                    </p>
                    <RegularisationRequestForm
                      employeeId={session.id}
                      initialDate={params?.date}
                      initialType={
                        params?.missed === 'true' ? 'missed_clock_out' : undefined
                      }
                    />
                  </>
                ) : (
                  <>
                    <h2 className="text-lg font-bold mb-1">Attendance Status Change</h2>
                    <p className="text-xs text-gray-400 mb-4">
                      Request a change to your attendance status (present, leave, etc.)
                    </p>
                    <AttendanceChangeRequestForm
                      employeeId={session.id}
                      initialDate={params?.date}
                      initialIsMissed={params?.missed === 'true'}
                      initialAttendanceId={params?.attendanceId ? parseInt(params.attendanceId, 10) : null}
                      initialCurrentStatus={params?.status || null}
                    />
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The page's attendance history. Regularisation needs the
 * attendance_change_requests table (db/migrations/add-regularisation-fields.sql);
 * if any of these queries fail — the joined one fails when that table is
 * missing — fall back to plain attendance rows and flag the feature as
 * unavailable. This used to spend an extra query on every render probing for
 * the table first; the failed join already says the same thing.
 */
async function loadAttendanceHistory(
  employeeId: number,
  startDate: string,
): Promise<{
  attendanceRecords: AttendanceWithChangeRequest[];
  changeRequests: AttendanceChangeRequest[];
  timeLogs: TimeLog[];
  isFeatureAvailable: boolean;
}> {
  try {
    const [attendanceRecords, changeRequests, timeLogs] = await Promise.all([
      getEmployeeAttendanceWithRequests(employeeId, startDate),
      getEmployeeAttendanceChangeRequests(employeeId),
      getTimeLogsByRange(employeeId, startDate, new Date().toISOString().split('T')[0]),
    ]);
    return { attendanceRecords, changeRequests, timeLogs, isFeatureAvailable: true };
  } catch (error) {
    console.error('Attendance page error:', error);
  }

  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('employee_id', employeeId)
    .gte('date', startDate)
    .order('date', { ascending: false });

  return {
    attendanceRecords: !error && data ? data : [],
    changeRequests: [],
    timeLogs: [],
    isFeatureAvailable: false,
  };
}
