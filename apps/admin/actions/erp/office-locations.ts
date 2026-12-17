'use server';

/**
 * Admin/HR management of office geofences, narrowed to the preview list in
 * config/work-location.config.ts while it's tried out. See
 * lib/erp/geofence.ts for how they turn a clock-in into office or WFH.
 */

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireWorkLocationAccess, WORK_LOCATION_FORBIDDEN_ERROR } from '@/lib/erp/work-location-access';
import {
  createOfficeLocation,
  deleteOfficeLocation,
  updateOfficeLocation,
} from '@/lib/erp/office-locations';
import {
  MAX_RADIUS_METERS,
  MIN_RADIUS_METERS,
  type OfficeLocation,
} from '@/lib/erp/geofence';

// A form field as a number. Not z.coerce: that turns a blank field into 0,
// and 0 is a valid latitude.
const numberField = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .transform(Number)
    // zod 4's number() already rejects NaN and Infinity.
    .pipe(z.number({ message: `${label} must be a number` }));

const officeSchema = z.object({
  name: z.string().trim().min(1, 'Give the office a name').max(100),
  latitude: numberField('Latitude').pipe(
    z.number().min(-90, 'Latitude must be between -90 and 90').max(90, 'Latitude must be between -90 and 90'),
  ),
  longitude: numberField('Longitude').pipe(
    z.number().min(-180, 'Longitude must be between -180 and 180').max(180, 'Longitude must be between -180 and 180'),
  ),
  radius_meters: numberField('Radius').pipe(
    z
      .number()
      .int('Radius must be a whole number of metres')
      .min(MIN_RADIUS_METERS, `Radius must be at least ${MIN_RADIUS_METERS} m`)
      .max(MAX_RADIUS_METERS, `Radius can be at most ${MAX_RADIUS_METERS} m`),
  ),
});

export interface OfficeLocationActionResult {
  success: boolean;
  error?: string;
  office?: OfficeLocation;
}

function parse(formData: FormData) {
  const text = (key: string) => String(formData.get(key) ?? '');
  return officeSchema.parse({
    name: text('name'),
    latitude: text('latitude'),
    longitude: text('longitude'),
    radius_meters: text('radius_meters'),
  });
}

function failure(error: unknown, fallback: string): OfficeLocationActionResult {
  console.error(`${fallback}:`, error);
  if (error instanceof z.ZodError) return { success: false, error: error.issues[0].message };
  if (error instanceof Error && error.message.startsWith('Forbidden')) {
    return { success: false, error: 'Only admins and HR can change office locations.' };
  }
  if (error instanceof Error && error.message === WORK_LOCATION_FORBIDDEN_ERROR) {
    return { success: false, error: WORK_LOCATION_FORBIDDEN_ERROR };
  }
  return { success: false, error: fallback };
}

export async function createOfficeLocationAction(
  formData: FormData,
): Promise<OfficeLocationActionResult> {
  try {
    const session = await requireWorkLocationAccess();
    const office = await createOfficeLocation(parse(formData), session.userId);
    revalidatePath('/erp/attendance/sessions');
    return { success: true, office };
  } catch (error) {
    return failure(error, 'Failed to add the office');
  }
}

export async function updateOfficeLocationAction(
  id: number,
  formData: FormData,
): Promise<OfficeLocationActionResult> {
  try {
    await requireWorkLocationAccess();
    const office = await updateOfficeLocation(id, parse(formData));
    revalidatePath('/erp/attendance/sessions');
    return { success: true, office };
  } catch (error) {
    return failure(error, 'Failed to update the office');
  }
}

export async function deleteOfficeLocationAction(id: number): Promise<OfficeLocationActionResult> {
  try {
    await requireWorkLocationAccess();
    await deleteOfficeLocation(id);
    revalidatePath('/erp/attendance/sessions');
    return { success: true };
  } catch (error) {
    return failure(error, 'Failed to remove the office');
  }
}
