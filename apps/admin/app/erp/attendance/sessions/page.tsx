import { getSession, erpPageRedirect } from '@/lib/auth';
import { canSeeWorkLocations } from '@/lib/erp/work-location-access';
import { redirect } from 'next/navigation';
import { getAllEmployees } from '@/lib/erp/employees';
import { getAllTimeLogs, type TimeLogWithEmployee } from '@/lib/erp/time-logs';
import { getOfficeLocations } from '@/lib/erp/office-locations';
import { classifySession, type SessionPlaces } from '@/lib/erp/geofence';
import ERPLayoutWrapper from '@/components/erp/ERPLayoutWrapper';
import SessionsManager from '@/components/erp/SessionsManager';
import { getCurrentMonth } from '@/lib/erp/utils';

// Where someone clocked in, kept off the page for anyone who may not see it.
function withoutLocation(log: TimeLogWithEmployee): TimeLogWithEmployee {
  return {
    ...log,
    clock_in_latitude: null,
    clock_in_longitude: null,
    clock_in_location_accuracy: null,
    clock_out_latitude: null,
    clock_out_longitude: null,
    clock_out_location_accuracy: null,
  };
}

export default async function AttendanceSessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; employee_id?: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect('/erp/login');
  }
  // Accountants are invoice-only; every other role keeps its existing access.
  const denied = erpPageRedirect(session);
  if (denied) {
    redirect(denied);
  }

  const params = await searchParams;
  const month = params.month || getCurrentMonth();
  const employeeId = params.employee_id
    ? parseInt(params.employee_id)
    : undefined;

  // Office vs work from home, and the locations behind it, are for admins and
  // HR (narrowed to a preview list while it's tried out; see
  // config/work-location.config.ts). Anyone else who can open this page sees
  // the sessions without them.
  const canSeeLocation = await canSeeWorkLocations(session);

  const [employees, timeLogs, officeResult] = await Promise.all([
    getAllEmployees({ status: 'active' }),
    getAllTimeLogs({ month, employee_id: employeeId }),
    canSeeLocation ? getOfficeLocations() : Promise.resolve(null),
  ]);

  let places: Record<number, SessionPlaces> | null = null;
  if (officeResult) {
    places = {};
    for (const log of timeLogs) {
      places[log.id] = classifySession(log, officeResult.offices);
    }
  }

  return (
    <ERPLayoutWrapper userEmail={session.email} userRole={session.role}>
      <main className='max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full'>
        <SessionsManager
          employees={employees}
          initialTimeLogs={canSeeLocation ? timeLogs : timeLogs.map(withoutLocation)}
          initialMonth={month}
          initialEmployeeId={employeeId}
          workPlaces={
            places && officeResult
              ? {
                  places,
                  offices: officeResult.offices,
                  officesTableMissing: officeResult.missingTable,
                }
              : null
          }
        />
      </main>
    </ERPLayoutWrapper>
  );
}
