'use client';

/**
 * Where the office is, for telling office sessions from work-from-home ones
 * (lib/erp/geofence.ts). Admin/HR only: shown on the sessions screen.
 *
 * The easy way to set it is to stand in the office and press "Use my current
 * location"; pasting coordinates copied from Google Maps works too.
 */

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  createOfficeLocationAction,
  deleteOfficeLocationAction,
  updateOfficeLocationAction,
} from '@/actions/erp/office-locations';
import {
  DEFAULT_RADIUS_METERS,
  MAX_RADIUS_METERS,
  MIN_RADIUS_METERS,
  formatDistance,
  parseCoordinates,
  type OfficeLocation,
} from '@/lib/erp/geofence';
import { getCurrentPosition, getGoogleMapsLink } from '@/lib/utils/geolocation';
import { confirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from '@/lib/toast';

interface Props {
  offices: OfficeLocation[];
  tableMissing: boolean;
}

interface Draft {
  id: number | null;
  name: string;
  coordinates: string;
  radius: string;
}

const EMPTY_DRAFT: Draft = {
  id: null,
  name: '',
  coordinates: '',
  radius: String(DEFAULT_RADIUS_METERS),
};

const INPUT =
  'w-full px-3 py-2 rounded-lg bg-dark-800 border border-gray-700 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-cyan transition-colors';
const SMALL_BUTTON =
  'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

export default function OfficeLocationsPanel({ offices, tableMissing }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(offices.length === 0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [locating, setLocating] = useState(false);
  const [lastAccuracy, setLastAccuracy] = useState<number | null>(null);
  const [isSaving, startSaving] = useTransition();

  if (tableMissing) {
    return (
      <div className='glass rounded-lg p-4 border border-yellow-700/40 text-sm text-yellow-200'>
        <strong>Office / WFH needs a database update.</strong> Run{' '}
        <code className='text-yellow-100'>db/migrations/create-office-locations.sql</code> in the
        Supabase SQL Editor, then set the office location here.
      </div>
    );
  }

  const startEditing = (office?: OfficeLocation) => {
    setLastAccuracy(null);
    setDraft(
      office
        ? {
            id: office.id,
            name: office.name,
            coordinates: `${office.latitude}, ${office.longitude}`,
            radius: String(office.radius_meters),
          }
        : { ...EMPTY_DRAFT, name: offices.length === 0 ? 'Office' : '' },
    );
  };

  const useCurrentLocation = async () => {
    if (!draft) return;
    setLocating(true);
    try {
      const position = await getCurrentPosition();
      setDraft({
        ...draft,
        coordinates: `${position.latitude.toFixed(6)}, ${position.longitude.toFixed(6)}`,
      });
      setLastAccuracy(position.accuracy);
    } catch (error) {
      const message =
        error && typeof error === 'object' && 'message' in error
          ? String(error.message)
          : 'Could not get your location';
      toast.error(message);
    } finally {
      setLocating(false);
    }
  };

  const save = () => {
    if (!draft) return;
    const point = parseCoordinates(draft.coordinates);
    if (!point) {
      toast.error('Enter the coordinates as "latitude, longitude", e.g. 12.971600, 77.594600');
      return;
    }
    const formData = new FormData();
    formData.set('name', draft.name);
    formData.set('latitude', String(point.latitude));
    formData.set('longitude', String(point.longitude));
    formData.set('radius_meters', draft.radius);

    startSaving(async () => {
      const result = draft.id
        ? await updateOfficeLocationAction(draft.id, formData)
        : await createOfficeLocationAction(formData);
      if (result.success) {
        toast.success(draft.id ? 'Office updated' : 'Office added');
        setDraft(null);
        router.refresh();
      } else {
        toast.error(result.error || 'Could not save the office');
      }
    });
  };

  const remove = async (office: OfficeLocation) => {
    const confirmed = await confirmDialog({
      title: `Remove "${office.name}"?`,
      message:
        'Sessions clocked in there will no longer count as office. Past sessions are re-checked against the offices that remain.',
      confirmLabel: 'Remove',
      tone: 'danger',
    });
    if (!confirmed) return;
    startSaving(async () => {
      const result = await deleteOfficeLocationAction(office.id);
      if (result.success) {
        toast.success('Office removed');
        router.refresh();
      } else {
        toast.error(result.error || 'Could not remove the office');
      }
    });
  };

  return (
    <div className='glass rounded-lg'>
      <button
        type='button'
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className='w-full flex items-center justify-between gap-4 px-4 py-3 text-left'
      >
        <div>
          <div className='font-semibold text-white'>🏢 Office location (geofence)</div>
          <div className='text-xs text-gray-400 mt-0.5'>
            {offices.length === 0
              ? 'Not set yet. Until it is, sessions show as "No office set".'
              : `Clock-ins inside ${offices.length === 1 ? 'this area count' : 'any of these areas count'} as office; anywhere else is WFH. Employees never see this.`}
          </div>
        </div>
        <span className='text-xs font-semibold text-cyan shrink-0'>{open ? 'Hide ▲' : 'Manage ▼'}</span>
      </button>

      {open && (
        <div className='border-t border-gray-800 px-4 py-4 space-y-4'>
          {offices.length > 0 && (
            <ul className='space-y-2'>
              {offices.map((office) => (
                <li
                  key={office.id}
                  className='flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-dark-800/60 border border-gray-800 rounded-lg px-3 py-2 text-sm'
                >
                  <div>
                    <div className='font-medium text-white'>{office.name}</div>
                    <div className='text-xs text-gray-400'>
                      <a
                        href={getGoogleMapsLink(office.latitude, office.longitude)}
                        target='_blank'
                        rel='noopener noreferrer'
                        className='hover:text-cyan hover:underline'
                      >
                        {office.latitude.toFixed(6)}, {office.longitude.toFixed(6)}
                      </a>{' '}
                      · within {formatDistance(office.radius_meters)}
                    </div>
                  </div>
                  <div className='flex gap-2'>
                    <button
                      type='button'
                      onClick={() => startEditing(office)}
                      disabled={isSaving}
                      className={`${SMALL_BUTTON} bg-gray-800 text-gray-200 hover:bg-gray-700`}
                    >
                      Edit
                    </button>
                    <button
                      type='button'
                      onClick={() => remove(office)}
                      disabled={isSaving}
                      className={`${SMALL_BUTTON} bg-red-600/20 text-red-300 hover:bg-red-600/30`}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {draft ? (
            <div className='bg-dark-800/40 border border-gray-800 rounded-lg p-3 space-y-3'>
              <div className='grid grid-cols-1 md:grid-cols-3 gap-3'>
                <div>
                  <label htmlFor='office-name' className='block text-xs font-medium text-gray-300 mb-1'>
                    Name
                  </label>
                  <input
                    id='office-name'
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder='e.g. Main office'
                    maxLength={100}
                    className={INPUT}
                  />
                </div>
                <div>
                  <label htmlFor='office-coordinates' className='block text-xs font-medium text-gray-300 mb-1'>
                    Coordinates (latitude, longitude)
                  </label>
                  <input
                    id='office-coordinates'
                    value={draft.coordinates}
                    onChange={(e) => {
                      setDraft({ ...draft, coordinates: e.target.value });
                      setLastAccuracy(null);
                    }}
                    placeholder='12.971600, 77.594600'
                    className={INPUT}
                  />
                </div>
                <div>
                  <label htmlFor='office-radius' className='block text-xs font-medium text-gray-300 mb-1'>
                    Counts as office within (metres)
                  </label>
                  <input
                    id='office-radius'
                    type='number'
                    min={MIN_RADIUS_METERS}
                    max={MAX_RADIUS_METERS}
                    step={25}
                    value={draft.radius}
                    onChange={(e) => setDraft({ ...draft, radius: e.target.value })}
                    className={INPUT}
                  />
                </div>
              </div>

              <div className='flex flex-wrap items-center gap-2'>
                <button
                  type='button'
                  onClick={useCurrentLocation}
                  disabled={locating || isSaving}
                  className={`${SMALL_BUTTON} bg-cyan/10 text-cyan border border-cyan/30 hover:bg-cyan/20`}
                >
                  {locating ? 'Getting your location…' : '📍 Use my current location'}
                </button>
                {lastAccuracy !== null && (
                  <span className={`text-xs ${lastAccuracy > 100 ? 'text-yellow-300' : 'text-gray-400'}`}>
                    Accurate to about {formatDistance(lastAccuracy)}
                    {lastAccuracy > 100 && '. That\'s rough; try again on a phone, or paste the point from Google Maps.'}
                  </span>
                )}
              </div>

              <p className='text-xs text-gray-500'>
                Indoor readings drift, especially from laptops, so a radius of 150–300 m suits a
                single building. Too small and people at their desks show as WFH.
              </p>

              <div className='flex gap-2'>
                <button
                  type='button'
                  onClick={save}
                  disabled={isSaving || locating}
                  className={`${SMALL_BUTTON} bg-gradient-to-r from-cyan to-purple text-white`}
                >
                  {isSaving ? 'Saving…' : draft.id ? 'Save changes' : 'Add office'}
                </button>
                <button
                  type='button'
                  onClick={() => setDraft(null)}
                  disabled={isSaving}
                  className={`${SMALL_BUTTON} bg-gray-800 text-gray-300 hover:bg-gray-700`}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type='button'
              onClick={() => startEditing()}
              className={`${SMALL_BUTTON} bg-cyan/10 text-cyan border border-cyan/30 hover:bg-cyan/20`}
            >
              {offices.length === 0 ? '+ Set the office location' : '+ Add another office'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
