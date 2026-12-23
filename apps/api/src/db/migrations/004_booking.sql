ALTER TABLE trips ADD COLUMN request_id UUID;
ALTER TABLE trips ADD COLUMN route_geometry JSONB;
ALTER TABLE trips ADD COLUMN duration_minutes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE trips ADD COLUMN provisional BOOLEAN NOT NULL DEFAULT true;
CREATE UNIQUE INDEX idx_trip_booking_request ON trips(passenger_id,request_id);
CREATE TABLE fare_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id), fare_config_id UUID NOT NULL REFERENCES fare_configs(id),
  request JSONB NOT NULL, estimate JSONB NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT now()+interval '5 minutes'
);
CREATE INDEX idx_quote_expiry ON fare_quotes(expires_at);
ALTER TABLE fare_quotes ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,DELETE ON fare_quotes TO biyahe_backend;
CREATE POLICY private_api_quotes ON fare_quotes TO biyahe_backend USING(true) WITH CHECK(true);
CREATE TABLE trip_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), trip_id UUID NOT NULL REFERENCES trips(id),
  driver_id UUID NOT NULL REFERENCES users(id), expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','skipped','expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(trip_id,driver_id)
);
CREATE UNIQUE INDEX idx_pending_offer_trip ON trip_offers(trip_id) WHERE status='pending';
CREATE UNIQUE INDEX idx_pending_offer_driver ON trip_offers(driver_id) WHERE status='pending';
ALTER TABLE trip_offers ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE ON trip_offers TO biyahe_backend;
CREATE POLICY private_api_offers ON trip_offers TO biyahe_backend USING(true) WITH CHECK(true);

CREATE FUNCTION protect_trip_transition() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status='completed' AND (NEW.final_fare_php IS DISTINCT FROM OLD.final_fare_php
    OR NEW.estimated_fare_php IS DISTINCT FROM OLD.estimated_fare_php) THEN
    RAISE EXCEPTION 'Completed fare is immutable';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
    (OLD.status='requested' AND NEW.status IN ('matched','cancelled')) OR
    (OLD.status='matched' AND NEW.status IN ('in_progress','cancelled')) OR
    (OLD.status='in_progress' AND NEW.status='completed')
  ) THEN RAISE EXCEPTION 'Invalid trip transition'; END IF;
  IF NEW.status='in_progress' AND NEW.takeoff_at IS NULL THEN
    RAISE EXCEPTION 'Takeoff timestamp required';
  END IF;
  IF NEW.status='completed' AND (NEW.final_fare_php IS DISTINCT FROM NEW.estimated_fare_php
    OR NEW.completed_at IS NULL) THEN RAISE EXCEPTION 'Completion requires exact cash fare'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER valid_trip_transition BEFORE UPDATE ON trips
  FOR EACH ROW EXECUTE FUNCTION protect_trip_transition();
