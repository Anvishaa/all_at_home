-- Run once on an existing database:
--   psql -U postgres -d allathome -f server/migrations/001_password_changed_at.sql
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;
