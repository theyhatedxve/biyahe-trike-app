DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'extensions') THEN
    CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;
    CREATE EXTENSION IF NOT EXISTS postgis SCHEMA extensions;
  ELSE
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
    CREATE EXTENSION IF NOT EXISTS postgis;
  END IF;
END $$;
CREATE TYPE user_role AS ENUM ('passenger', 'driver', 'admin');
CREATE TYPE discount_type AS ENUM ('none', 'student', 'pwd', 'senior');
CREATE TYPE verification_status AS ENUM ('pending', 'approved', 'rejected', 'suspended');
CREATE TYPE trip_status AS ENUM ('requested', 'matched', 'in_progress', 'completed', 'cancelled');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  phone_enc BYTEA NOT NULL, phone_hash TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'passenger', discount_type discount_type NOT NULL DEFAULT 'none',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE driver_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  toda_zone TEXT NOT NULL, plate_number TEXT NOT NULL UNIQUE,
  license_no_enc BYTEA NOT NULL, gov_id_enc BYTEA NOT NULL,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  rejection_reason TEXT, verified_by UUID REFERENCES users(id), verified_at TIMESTAMPTZ,
  is_online BOOLEAN NOT NULL DEFAULT false,
  current_location GEOGRAPHY(POINT,4326), last_ping_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (NOT is_online OR verification_status = 'approved')
);
CREATE INDEX idx_driver_online_geo ON driver_profiles USING GIST(current_location)
  WHERE is_online AND verification_status = 'approved';
CREATE TABLE fare_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), city_code TEXT NOT NULL,
  base_fare_php NUMERIC(8,2) NOT NULL CHECK(base_fare_php >= 0),
  base_distance_km NUMERIC(6,2) NOT NULL CHECK(base_distance_km >= 0),
  per_km_php NUMERIC(8,2) NOT NULL CHECK(per_km_php >= 0),
  student_discount_pct NUMERIC(5,2) NOT NULL CHECK(student_discount_pct BETWEEN 0 AND 100),
  pwd_senior_discount_pct NUMERIC(5,2) NOT NULL CHECK(pwd_senior_discount_pct BETWEEN 0 AND 100),
  provisional BOOLEAN NOT NULL DEFAULT true, is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_fare_active_city ON fare_configs(city_code) WHERE is_active;
INSERT INTO fare_configs(city_code,base_fare_php,base_distance_km,per_km_php,
  student_discount_pct,pwd_senior_discount_pct) VALUES ('CBY',15,2,5,20,20);
CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL, revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_user ON refresh_tokens(user_id);
CREATE TABLE admin_audit_logs (
  id BIGSERIAL PRIMARY KEY, actor_id UUID NOT NULL REFERENCES users(id),
  subject_id UUID NOT NULL REFERENCES users(id), action TEXT NOT NULL,
  note TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), passenger_id UUID NOT NULL REFERENCES users(id),
  driver_id UUID REFERENCES users(id), fare_config_id UUID NOT NULL REFERENCES fare_configs(id),
  pickup_label TEXT NOT NULL, pickup_point GEOGRAPHY(POINT,4326) NOT NULL,
  dropoff_label TEXT NOT NULL, dropoff_point GEOGRAPHY(POINT,4326) NOT NULL,
  distance_km NUMERIC(6,2) NOT NULL CHECK(distance_km > 0),
  estimated_fare_php NUMERIC(8,2) NOT NULL CHECK(estimated_fare_php >= 0),
  final_fare_php NUMERIC(8,2) CHECK(final_fare_php >= 0),
  discount_type discount_type NOT NULL DEFAULT 'none', status trip_status NOT NULL DEFAULT 'requested',
  share_token TEXT UNIQUE, requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at TIMESTAMPTZ, takeoff_at TIMESTAMPTZ, completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ, cancel_reason TEXT, updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_passenger_active ON trips(passenger_id)
  WHERE status IN ('requested','matched','in_progress');
CREATE UNIQUE INDEX idx_driver_active ON trips(driver_id)
  WHERE status IN ('matched','in_progress');
CREATE INDEX idx_trips_passenger ON trips(passenger_id,requested_at DESC);
CREATE INDEX idx_trips_driver ON trips(driver_id,requested_at DESC);
CREATE TABLE trip_status_logs (
  id BIGSERIAL PRIMARY KEY, trip_id UUID NOT NULL REFERENCES trips(id),
  actor_id UUID NOT NULL REFERENCES users(id), from_status trip_status, to_status trip_status NOT NULL,
  note TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE FUNCTION protect_takeoff() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.takeoff_at IS NOT NULL AND NEW.takeoff_at IS DISTINCT FROM OLD.takeoff_at THEN
    RAISE EXCEPTION 'takeoff_at is immutable';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER immutable_takeoff BEFORE UPDATE ON trips FOR EACH ROW EXECUTE FUNCTION protect_takeoff();

-- No public/anon policies: only the private backend database role may access these tables.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE fare_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE trip_status_logs ENABLE ROW LEVEL SECURITY;
