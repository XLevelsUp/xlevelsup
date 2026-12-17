/**
 * Office geofences (office_locations, db/migrations/create-office-locations.sql).
 * Admin/HR only: callers check the role first (actions/erp/office-locations.ts,
 * app/erp/attendance/sessions).
 */

import { supabaseServer as supabase } from '@/lib/supabase-server';
import type { OfficeLocation } from './geofence';

const COLUMNS = 'id, name, latitude, longitude, radius_meters, created_at, updated_at';

// NUMERIC comes back from PostgREST as a number, but be sure: geofence maths
// on a string would quietly be wrong.
function normalise(row: OfficeLocation): OfficeLocation {
  return {
    ...row,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    radius_meters: Number(row.radius_meters),
  };
}

/**
 * Every office. If the table doesn't exist yet (migration not run), returns
 * an empty list with `missingTable` set, so the sessions screen still works
 * and can say what to run.
 */
export async function getOfficeLocations(): Promise<{
  offices: OfficeLocation[];
  missingTable: boolean;
}> {
  const { data, error } = await supabase
    .from('office_locations')
    .select(COLUMNS)
    .order('name', { ascending: true });

  if (error) {
    // 42P01: undefined_table. PGRST205: PostgREST can't find it in its schema cache.
    if (error.code === '42P01' || error.code === 'PGRST205') {
      return { offices: [], missingTable: true };
    }
    throw error;
  }
  return { offices: (data || []).map(normalise), missingTable: false };
}

export interface OfficeLocationInput {
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
}

export async function createOfficeLocation(
  input: OfficeLocationInput,
  createdBy: number,
): Promise<OfficeLocation> {
  const { data, error } = await supabase
    .from('office_locations')
    .insert({ ...input, created_by: createdBy })
    .select(COLUMNS)
    .single();
  if (error) throw error;
  return normalise(data);
}

export async function updateOfficeLocation(
  id: number,
  input: OfficeLocationInput,
): Promise<OfficeLocation> {
  const { data, error } = await supabase
    .from('office_locations')
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select(COLUMNS)
    .single();
  if (error) throw error;
  return normalise(data);
}

export async function deleteOfficeLocation(id: number): Promise<void> {
  const { error } = await supabase.from('office_locations').delete().eq('id', id);
  if (error) throw error;
}
