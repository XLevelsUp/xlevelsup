-- Migration: Office geofences — telling office sessions from work-from-home ones
--
-- Clock-in and clock-out already record the device's location in time_logs
-- (add-location-tracking.sql). This adds where the office is: a session whose
-- clock-in falls inside any office's circle counts as an office session, and
-- one outside every circle counts as work from home. The sessions screen
-- works that out when it shows them, so past sessions are classified as soon
-- as an office is added. Nothing is stored on time_logs.
--
-- More than one row is allowed (a second office, a client site people work
-- from); all of them count as "office".
--
-- Only admins and HR see office/WFH; the app reads this table with the
-- service-role key. RLS is on with no policies, so the public anon key can
-- neither read nor change it.
--
-- Run manually in the Supabase SQL Editor. Safe to run more than once.
-- Undo: DROP TABLE IF EXISTS office_locations;

CREATE TABLE IF NOT EXISTS office_locations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  latitude NUMERIC(10, 8) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude NUMERIC(11, 8) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  -- How far from the point still counts as the office, in metres. Indoor
  -- readings drift, so keep it generous; 200 m suits a single building.
  radius_meters INTEGER NOT NULL DEFAULT 200 CHECK (radius_meters BETWEEN 25 AND 5000),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE office_locations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON office_locations FROM anon, authenticated;

COMMENT ON TABLE office_locations IS
  'Office geofences: a clock-in inside any circle is an office session, outside all of them work from home. Admin/HR only.';
