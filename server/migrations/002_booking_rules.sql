-- Booking rules, enforced by the database itself (so no bug in the app can break them).
-- Safe to run more than once. Needs the btree_gist extension (ships with Postgres).

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- extra columns on appointments
ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS cancel_reason TEXT,
  ADD COLUMN IF NOT EXISTS building_id   INT REFERENCES buildings(id),
  ADD COLUMN IF NOT EXISTS unit          TEXT;

-- copy the flat onto old rows (new rows get it from the app)
UPDATE appointments a
SET building_id = r.building_id,
    unit = lower(coalesce(r.wing, '') || '-' || r.flat)
FROM residents r
WHERE r.user_id = a.resident_id AND a.unit IS NULL;

ALTER TABLE appointments
  ALTER COLUMN building_id SET NOT NULL,
  ALTER COLUMN unit SET NOT NULL;

-- the old rule (one booking per exact start time) is replaced by overlap rules
DROP INDEX IF EXISTS one_booking_per_slot;

-- Rule 1: a professional cannot have two CONFIRMED bookings that overlap.
ALTER TABLE appointments DROP CONSTRAINT IF EXISTS provider_no_double_confirm;
ALTER TABLE appointments ADD CONSTRAINT provider_no_double_confirm
  EXCLUDE USING gist (
    professional_id WITH =,
    tsrange(scheduled_date + start_time, scheduled_date + end_time) WITH &&
  ) WHERE (status = 'confirmed');

-- Rule 2: one visitor at a time in a flat (requested or confirmed bookings both count).
ALTER TABLE appointments DROP CONSTRAINT IF EXISTS one_visitor_per_flat;
ALTER TABLE appointments ADD CONSTRAINT one_visitor_per_flat
  EXCLUDE USING gist (
    building_id WITH =,
    unit WITH =,
    tsrange(scheduled_date + start_time, scheduled_date + end_time) WITH &&
  ) WHERE (status IN ('requested', 'confirmed'));

-- Rule 3: a resident can book the same professional only once per day.
-- (cancelled bookings do not count, so rebooking after a cancel is fine)
CREATE UNIQUE INDEX IF NOT EXISTS one_booking_per_day
  ON appointments (resident_id, professional_id, scheduled_date)
  WHERE status IN ('requested', 'confirmed', 'completed');
