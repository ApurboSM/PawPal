-- 0003 — remove selling pets, and remove appointment fees.
--
-- Biral Bari is a rescue. Pets are rehomed, not sold, and visits are not
-- charged for. Both concepts are deleted rather than left disabled, so there is
-- nothing to re-enable by accident and no amount a payment could be expected to
-- match.

-- 1. pets.listing_type ---------------------------------------------------------
-- 0001 already rewrote every 'sell' row to 'adopt', so the column now holds a
-- single value for every row and carries no information.
ALTER TABLE pets DROP COLUMN IF EXISTS listing_type;

-- The enum type was declared in the schema but never attached to a column.
DROP TYPE IF EXISTS pet_listing_type;

-- 2. payment purposes ----------------------------------------------------------
-- Existing rows keep their money and their audit trail; only the label moves,
-- because the UI can no longer render a purpose it does not know about.
--
-- A past 'pet_purchase' was in practice an adoption contribution, so it reads
-- as one. 'appointment_fee' has no successor, so it becomes 'other'. Each
-- relabelled row gets an event, so its history explains why the purpose differs
-- from what the customer originally chose. Re-running matches nothing.
WITH relabelled AS (
  UPDATE payments
     SET purpose = CASE purpose
                     WHEN 'pet_purchase' THEN 'adoption_fee'
                     WHEN 'appointment_fee' THEN 'other'
                   END
   WHERE purpose IN ('pet_purchase', 'appointment_fee')
  RETURNING id, purpose
)
INSERT INTO payment_events (payment_id, event_type, note)
SELECT id,
       'purpose_relabelled',
       'Purpose migrated to ' || purpose ||
       ' when selling pets and appointment fees were removed'
  FROM relabelled;

-- Now that no row can hold a retired purpose, constrain the column. The
-- original schema left this as free text.
ALTER TABLE payments
  ADD CONSTRAINT payments_purpose_check
  CHECK (purpose IN ('adoption_fee', 'donation', 'other')) NOT VALID;
ALTER TABLE payments VALIDATE CONSTRAINT payments_purpose_check;
