-- 0001 — baseline.
--
-- Folds in everything that used to live in the imperative src/migrate.ts and the
-- two loose, unnumbered .sql files beside it. Every statement is idempotent, so
-- this is safe to run against a database that already has the columns.
--
-- Databases created before versioned migrations existed will have this applied
-- and recorded as a no-op; new databases get the same end state.

-- Users -----------------------------------------------------------------------
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_image TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS location TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS favorites JSONB DEFAULT '[]';
ALTER TABLE users ADD COLUMN IF NOT EXISTS adoption_history JSONB DEFAULT '[]';
ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user';
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW();

-- Pets ------------------------------------------------------------------------
ALTER TABLE pets ADD COLUMN IF NOT EXISTS listing_type TEXT;
UPDATE pets SET listing_type = 'adopt' WHERE listing_type IS NULL;
ALTER TABLE pets ALTER COLUMN listing_type SET DEFAULT 'adopt';
ALTER TABLE pets ALTER COLUMN listing_type SET NOT NULL;
-- Selling pets was retired; old "sell" listings become ordinary adoptions.
UPDATE pets SET listing_type = 'adopt' WHERE listing_type = 'sell';

-- Appointments ----------------------------------------------------------------
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS location_country TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS location_country_code TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS location_state TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS location_state_code TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS location_city TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS location_address TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS location_lat TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS location_lng TEXT;

-- Payments --------------------------------------------------------------------
-- Customer-reported transfers into the trust's own wallet/bank accounts,
-- pending manual verification. `amount` is created as TEXT here to match the
-- historical shape; 0002 converts it to integer minor units.
CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  method TEXT NOT NULL,
  purpose TEXT NOT NULL,
  pet_id INTEGER,
  appointment_id INTEGER,
  amount TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'BDT',
  receiver_account TEXT,
  sender_name TEXT NOT NULL,
  sender_account TEXT NOT NULL,
  transaction_id TEXT NOT NULL,
  bank_name TEXT,
  branch_name TEXT,
  paid_at TIMESTAMP NOT NULL,
  note TEXT,
  proof_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  reviewed_by INTEGER,
  reviewed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- One transaction ID can only be claimed once per method.
CREATE UNIQUE INDEX IF NOT EXISTS payments_method_transaction_id_key
  ON payments (method, LOWER(transaction_id));
CREATE INDEX IF NOT EXISTS payments_user_id_idx ON payments (user_id);
