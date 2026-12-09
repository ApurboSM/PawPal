-- 0002 — payments: integer money, referential integrity, audit trail.
--
-- The risky part is amount TEXT -> amount_minor BIGINT. It is written to refuse
-- rather than mangle: if any row fails to convert, the NOT NULL at the end
-- aborts the whole migration inside its transaction and the old column is still
-- there. Take a database snapshot before running this anyway.

-- 1. Money as an exact integer count of poisha -------------------------------
ALTER TABLE payments ADD COLUMN IF NOT EXISTS amount_minor BIGINT;

-- Convert only values matching the shape the API has always enforced
-- (^\d+(\.\d{1,2})?$). Anything else is left NULL and trips the NOT NULL below.
UPDATE payments
   SET amount_minor = ROUND(amount::numeric * 100)::bigint
 WHERE amount_minor IS NULL
   AND amount ~ '^[0-9]+(\.[0-9]{1,2})?$';

-- Fail loudly, naming the offending rows, instead of silently dropping them.
DO $$
DECLARE
  bad_count INTEGER;
  bad_ids TEXT;
BEGIN
  SELECT COUNT(*), COALESCE(STRING_AGG(id::text, ', ' ORDER BY id), '')
    INTO bad_count, bad_ids
    FROM payments
   WHERE amount_minor IS NULL;

  IF bad_count > 0 THEN
    RAISE EXCEPTION
      'Cannot convert % payment row(s) to integer minor units (ids: %). Fix or delete them, then re-run.',
      bad_count, bad_ids;
  END IF;
END $$;

ALTER TABLE payments ALTER COLUMN amount_minor SET NOT NULL;
ALTER TABLE payments DROP COLUMN IF EXISTS amount;

-- 2. Provenance of the figure -------------------------------------------------
-- Everything that exists today is a customer claim reconciled by hand.
ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS amount_source TEXT NOT NULL DEFAULT 'reported';

-- 3. Soft delete --------------------------------------------------------------
-- A hard delete erased verified payments without trace and freed the
-- transaction id for resubmission.
ALTER TABLE payments ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

-- 4. Constraints the schema never declared ------------------------------------
ALTER TABLE payments
  ADD CONSTRAINT payments_currency_check CHECK (currency IN ('BDT')) NOT VALID;
ALTER TABLE payments
  ADD CONSTRAINT payments_status_check
  CHECK (status IN ('pending', 'verified', 'rejected')) NOT VALID;
ALTER TABLE payments
  ADD CONSTRAINT payments_amount_minor_positive CHECK (amount_minor > 0) NOT VALID;

-- Validated separately so a long table does not hold an ACCESS EXCLUSIVE lock.
ALTER TABLE payments VALIDATE CONSTRAINT payments_currency_check;
ALTER TABLE payments VALIDATE CONSTRAINT payments_status_check;
ALTER TABLE payments VALIDATE CONSTRAINT payments_amount_minor_positive;

-- 5. Foreign keys -------------------------------------------------------------
-- There were none anywhere in the schema, so deleting a pet left orphaned rows
-- pointing at a dead id.
ALTER TABLE payments
  ADD CONSTRAINT payments_user_id_fk
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT;
ALTER TABLE payments
  ADD CONSTRAINT payments_pet_id_fk
  FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE SET NULL;
ALTER TABLE payments
  ADD CONSTRAINT payments_appointment_id_fk
  FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL;
ALTER TABLE payments
  ADD CONSTRAINT payments_reviewed_by_fk
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL;

-- 6. Indexes the hot queries need ---------------------------------------------
CREATE INDEX IF NOT EXISTS payments_status_idx ON payments (status);
CREATE INDEX IF NOT EXISTS payments_created_at_idx ON payments (created_at);

-- 7. Append-only audit trail --------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_events (
  id SERIAL PRIMARY KEY,
  payment_id INTEGER NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  actor_ip TEXT,
  note TEXT,
  payload JSONB,
  signature_verified BOOLEAN,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS payment_events_payment_id_idx ON payment_events (payment_id);

-- Give existing rows a first event so the trail is not retroactively empty.
INSERT INTO payment_events (payment_id, event_type, to_status, note, created_at)
SELECT p.id, 'created', p.status, 'Backfilled when the audit trail was added', p.created_at
  FROM payments p
 WHERE NOT EXISTS (SELECT 1 FROM payment_events e WHERE e.payment_id = p.id);

-- 8. Foreign keys and indexes on the other tables -----------------------------
-- Every one of these columns was an unindexed bare integer that queries filter
-- on directly, so each dashboard load was a sequential scan.
CREATE INDEX IF NOT EXISTS pets_owner_id_idx ON pets (owner_id);
CREATE INDEX IF NOT EXISTS pets_status_idx ON pets (status);
CREATE INDEX IF NOT EXISTS appointments_user_id_idx ON appointments (user_id);
CREATE INDEX IF NOT EXISTS appointments_participant_user_id_idx
  ON appointments (participant_user_id);
CREATE INDEX IF NOT EXISTS adoption_applications_user_id_idx
  ON adoption_applications (user_id);
CREATE INDEX IF NOT EXISTS adoption_applications_pet_id_idx
  ON adoption_applications (pet_id);
CREATE INDEX IF NOT EXISTS emergency_contacts_user_id_idx ON emergency_contacts (user_id);
CREATE INDEX IF NOT EXISTS pet_medical_records_user_id_idx ON pet_medical_records (user_id);
CREATE INDEX IF NOT EXISTS pet_medical_records_pet_id_idx ON pet_medical_records (pet_id);
