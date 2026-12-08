/**
 * Office vs work-from-home, from the location recorded at clock-in/out.
 *
 * Pure functions, no database: the sessions screen loads the offices
 * (office_locations) and the sessions, then asks these where each one was.
 *
 *   - A reading inside any office's circle is 'office'.
 *   - A reading outside every circle is 'wfh'.
 *   - No reading (location refused or timed out), or no office set up yet,
 *     is 'unknown'. Never guessed as either.
 *
 * A session takes its place from where it was clocked in; the clock-out
 * reading is kept alongside, so an admin can see a session started in the
 * office and closed from home. A day can hold sessions from both places
 * ('mixed'), which is a normal day, not a problem to flag.
 *
 * Admin/HR only. Nothing here may reach the employee portal.
 */

import { calculateDistance } from '@/lib/utils/geolocation';

export interface OfficeLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  created_at?: string;
  updated_at?: string;
}

export type WorkPlace = 'office' | 'wfh' | 'unknown';
export type DayWorkPlace = WorkPlace | 'mixed';

export interface PlaceReading {
  place: WorkPlace;
  /** The office it fell inside, for 'office'. */
  officeName?: string;
  /** Distance to the nearest office's centre, when there is a reading and an office. */
  distanceMeters?: number;
  /** What the device reported as its accuracy, in metres. */
  accuracyMeters?: number;
  latitude?: number;
  longitude?: number;
}

export interface SessionPlaces {
  /** The session's place: its clock-in reading, or clock-out if clock-in had none. */
  place: WorkPlace;
  clockIn: PlaceReading;
  /** null while the session is still running. */
  clockOut: PlaceReading | null;
}

export interface DayWorkPlaceSummary {
  place: DayWorkPlace;
  officeHours: number;
  wfhHours: number;
  unknownHours: number;
}

/** The fields of a time_logs row this module reads. */
export interface LocatedSession {
  clock_out_time?: string | null;
  total_hours?: number | null;
  clock_in_latitude?: number | string | null;
  clock_in_longitude?: number | string | null;
  clock_in_location_accuracy?: number | string | null;
  clock_out_latitude?: number | string | null;
  clock_out_longitude?: number | string | null;
  clock_out_location_accuracy?: number | string | null;
}

// NUMERIC columns can arrive as strings; null, '' and junk mean "no reading".
function toNumber(value: number | string | null | undefined): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : undefined;
}

/** Where one reading was, against every office. */
export function classifyReading(
  latitude: number | string | null | undefined,
  longitude: number | string | null | undefined,
  accuracy: number | string | null | undefined,
  offices: OfficeLocation[],
): PlaceReading {
  const lat = toNumber(latitude);
  const lon = toNumber(longitude);
  if (lat === undefined || lon === undefined) return { place: 'unknown' };

  const reading: PlaceReading = {
    place: 'unknown',
    latitude: lat,
    longitude: lon,
    accuracyMeters: toNumber(accuracy),
  };
  if (offices.length === 0) return reading;

  let nearest: { office: OfficeLocation; distance: number } | null = null;
  for (const office of offices) {
    const distance = calculateDistance(lat, lon, Number(office.latitude), Number(office.longitude));
    // Prefer an office whose circle holds the point, then the closest.
    const inside = distance <= office.radius_meters;
    const nearestInside = nearest !== null && nearest.distance <= nearest.office.radius_meters;
    if (
      nearest === null ||
      (inside && !nearestInside) ||
      (inside === nearestInside && distance < nearest.distance)
    ) {
      nearest = { office, distance };
    }
  }

  // offices is non-empty, so nearest is set.
  const { office, distance } = nearest!;
  reading.distanceMeters = Math.round(distance);
  if (distance <= office.radius_meters) {
    reading.place = 'office';
    reading.officeName = office.name;
  } else {
    reading.place = 'wfh';
  }
  return reading;
}

/** Where one session was worked. */
export function classifySession(
  session: LocatedSession,
  offices: OfficeLocation[],
): SessionPlaces {
  const clockIn = classifyReading(
    session.clock_in_latitude,
    session.clock_in_longitude,
    session.clock_in_location_accuracy,
    offices,
  );
  const clockOut = session.clock_out_time
    ? classifyReading(
        session.clock_out_latitude,
        session.clock_out_longitude,
        session.clock_out_location_accuracy,
        offices,
      )
    : null;

  const place = clockIn.place !== 'unknown' ? clockIn.place : (clockOut?.place ?? 'unknown');
  return { place, clockIn, clockOut };
}

/**
 * One day's sessions put together: where the day was worked, and the hours
 * in each place. Sessions with no location count towards unknownHours and
 * don't change the day's place unless every session is unknown.
 */
export function summariseDay(
  sessions: { places: SessionPlaces; total_hours?: number | null }[],
): DayWorkPlaceSummary {
  let officeHours = 0;
  let wfhHours = 0;
  let unknownHours = 0;
  let sawOffice = false;
  let sawWfh = false;

  for (const { places, total_hours } of sessions) {
    const hours = total_hours || 0;
    if (places.place === 'office') {
      sawOffice = true;
      officeHours += hours;
    } else if (places.place === 'wfh') {
      sawWfh = true;
      wfhHours += hours;
    } else {
      unknownHours += hours;
    }
  }

  let place: DayWorkPlace = 'unknown';
  if (sawOffice && sawWfh) place = 'mixed';
  else if (sawOffice) place = 'office';
  else if (sawWfh) place = 'wfh';

  return { place, officeHours, wfhHours, unknownHours };
}

/** "350 m" / "2.4 km" */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(meters < 10_000 ? 1 : 0)} km`;
}

/**
 * Parse "12.9716, 77.5946" (as Google Maps copies it) or two separate values.
 * Returns null unless both are valid coordinates.
 */
export function parseCoordinates(text: string): { latitude: number; longitude: number } | null {
  const parts = text.split(/[,\s]+/).filter(Boolean);
  if (parts.length !== 2) return null;
  const [latitude, longitude] = parts.map(Number);
  if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) return null;
  return { latitude, longitude };
}

export function isValidLatitude(value: number): boolean {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLongitude(value: number): boolean {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}

export const MIN_RADIUS_METERS = 25;
export const MAX_RADIUS_METERS = 5000;
export const DEFAULT_RADIUS_METERS = 200;
