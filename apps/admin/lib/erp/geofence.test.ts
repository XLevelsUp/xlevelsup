import { describe, expect, it } from 'vitest';
import {
  classifyReading,
  classifySession,
  formatDistance,
  parseCoordinates,
  summariseDay,
  type OfficeLocation,
} from './geofence';

// A made-up office; ~0.0009° of latitude is ~100 m.
const OFFICE: OfficeLocation = {
  id: 1,
  name: 'Main office',
  latitude: 12.9716,
  longitude: 77.5946,
  radius_meters: 200,
};
const SECOND: OfficeLocation = {
  id: 2,
  name: 'Client site',
  latitude: 13.0827,
  longitude: 80.2707,
  radius_meters: 300,
};

describe('classifyReading', () => {
  it('is office inside the circle', () => {
    const r = classifyReading(12.9725, 77.5946, 30, [OFFICE]); // ~100 m north
    expect(r.place).toBe('office');
    expect(r.officeName).toBe('Main office');
    expect(r.distanceMeters).toBeGreaterThan(90);
    expect(r.distanceMeters).toBeLessThan(110);
  });

  it('is wfh outside every circle', () => {
    const r = classifyReading(12.99, 77.5946, 20, [OFFICE, SECOND]); // ~2 km
    expect(r.place).toBe('wfh');
    expect(r.officeName).toBeUndefined();
    expect(r.distanceMeters).toBeGreaterThan(1900);
  });

  it('counts any office as office', () => {
    const r = classifyReading(13.0828, 80.2707, 15, [OFFICE, SECOND]);
    expect(r.place).toBe('office');
    expect(r.officeName).toBe('Client site');
  });

  it('is unknown without a reading', () => {
    expect(classifyReading(null, null, null, [OFFICE]).place).toBe('unknown');
    expect(classifyReading(12.97, undefined, 10, [OFFICE]).place).toBe('unknown');
    expect(classifyReading('', '', '', [OFFICE]).place).toBe('unknown');
  });

  it('is unknown, keeping the reading, when no office is set up', () => {
    const r = classifyReading(12.97, 77.59, 10, []);
    expect(r.place).toBe('unknown');
    expect(r.latitude).toBe(12.97);
  });

  it('accepts NUMERIC values that arrive as strings', () => {
    expect(classifyReading('12.9716', '77.5946', '12.5', [OFFICE]).place).toBe('office');
  });

  it('treats the edge of the circle as inside', () => {
    const office = { ...OFFICE, radius_meters: 112 };
    expect(classifyReading(12.9726, 77.5946, null, [office]).place).toBe('office');
  });
});

describe('classifySession', () => {
  it('takes its place from the clock-in', () => {
    const s = classifySession(
      {
        clock_out_time: '2026-12-09T13:00:00Z',
        clock_in_latitude: 12.9716,
        clock_in_longitude: 77.5946,
        clock_out_latitude: 12.99,
        clock_out_longitude: 77.5946,
      },
      [OFFICE],
    );
    expect(s.place).toBe('office');
    expect(s.clockOut?.place).toBe('wfh');
  });

  it('falls back to the clock-out when clock-in had no reading', () => {
    const s = classifySession(
      { clock_out_time: '2026-12-09T13:00:00Z', clock_out_latitude: 12.99, clock_out_longitude: 77.5946 },
      [OFFICE],
    );
    expect(s.place).toBe('wfh');
  });

  it('has no clock-out reading while still running', () => {
    const s = classifySession(
      { clock_out_time: null, clock_in_latitude: 12.9716, clock_in_longitude: 77.5946 },
      [OFFICE],
    );
    expect(s.clockOut).toBeNull();
    expect(s.place).toBe('office');
  });
});

describe('summariseDay', () => {
  const at = (place: 'office' | 'wfh' | 'unknown') => ({
    place,
    clockIn: { place },
    clockOut: null,
  });

  it('is mixed with office and wfh sessions, splitting the hours', () => {
    const day = summariseDay([
      { places: at('office'), total_hours: 4.5 },
      { places: at('wfh'), total_hours: 3 },
      { places: at('unknown'), total_hours: 1 },
    ]);
    expect(day).toEqual({ place: 'mixed', officeHours: 4.5, wfhHours: 3, unknownHours: 1 });
  });

  it('ignores unknown sessions for the day place', () => {
    expect(summariseDay([{ places: at('wfh'), total_hours: 2 }, { places: at('unknown') }]).place).toBe('wfh');
  });

  it('is unknown when no session has a place', () => {
    expect(summariseDay([{ places: at('unknown'), total_hours: 8 }]).place).toBe('unknown');
    expect(summariseDay([]).place).toBe('unknown');
  });
});

describe('formatDistance', () => {
  it('uses metres under a kilometre', () => {
    expect(formatDistance(349.6)).toBe('350 m');
  });
  it('uses km above', () => {
    expect(formatDistance(2440)).toBe('2.4 km');
    expect(formatDistance(23_400)).toBe('23 km');
  });
});

describe('parseCoordinates', () => {
  it('reads a Google Maps style pair', () => {
    expect(parseCoordinates('12.9716, 77.5946')).toEqual({ latitude: 12.9716, longitude: 77.5946 });
    expect(parseCoordinates('  12.9716   77.5946 ')).toEqual({ latitude: 12.9716, longitude: 77.5946 });
  });
  it('rejects anything else', () => {
    expect(parseCoordinates('12.9716')).toBeNull();
    expect(parseCoordinates('95, 77')).toBeNull();
    expect(parseCoordinates('12, 200')).toBeNull();
    expect(parseCoordinates('abc, def')).toBeNull();
  });
});
