\set ON_ERROR_STOP on

-- This migration is intentionally non-destructive and idempotent:
-- CREATE TABLE/INDEX IF NOT EXISTS preserves imported data on repeated runs.
-- During local development, an explicit DROP TABLE companies CASCADE may be
-- executed manually before this file when a clean rebuild is required.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS companies (
  id text PRIMARY KEY,
  name text NOT NULL,
  category text NOT NULL,
  city text NOT NULL,
  address text,
  rating numeric(3, 1) NULL CHECK (rating BETWEEN 0 AND 5),
  reviews_count integer NOT NULL DEFAULT 0 CHECK (reviews_count >= 0),
  site text NULL,
  phone text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS companies_category_idx ON companies USING btree (category);
CREATE INDEX IF NOT EXISTS companies_city_idx ON companies USING btree (city);
CREATE INDEX IF NOT EXISTS companies_rating_idx ON companies USING btree (rating);
CREATE INDEX IF NOT EXISTS companies_name_trgm_idx
  ON companies USING gin (name gin_trgm_ops);

COMMIT;
