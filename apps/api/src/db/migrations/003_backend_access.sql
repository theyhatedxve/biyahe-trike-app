-- Grant this group only to the private API login, never Supabase's anon/authenticated roles.
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='biyahe_backend') THEN
    CREATE ROLE biyahe_backend NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END $$;
GRANT USAGE ON SCHEMA public TO biyahe_backend;
GRANT SELECT,INSERT,UPDATE ON users,driver_profiles,fare_configs,refresh_tokens,rate_limits TO biyahe_backend;
GRANT SELECT,INSERT ON admin_audit_logs,trip_status_logs TO biyahe_backend;
GRANT SELECT,INSERT,UPDATE ON trips TO biyahe_backend;
GRANT DELETE ON rate_limits TO biyahe_backend;
GRANT USAGE,SELECT ON SEQUENCE admin_audit_logs_id_seq,trip_status_logs_id_seq TO biyahe_backend;
CREATE POLICY private_api_users ON users TO biyahe_backend USING(true) WITH CHECK(true);
CREATE POLICY private_api_drivers ON driver_profiles TO biyahe_backend USING(true) WITH CHECK(true);
CREATE POLICY private_api_fares ON fare_configs TO biyahe_backend USING(true) WITH CHECK(true);
CREATE POLICY private_api_sessions ON refresh_tokens TO biyahe_backend USING(true) WITH CHECK(true);
CREATE POLICY private_api_limits ON rate_limits TO biyahe_backend USING(true) WITH CHECK(true);
CREATE POLICY private_api_audit ON admin_audit_logs TO biyahe_backend USING(true) WITH CHECK(true);
CREATE POLICY private_api_trips ON trips TO biyahe_backend USING(true) WITH CHECK(true);
CREATE POLICY private_api_trip_logs ON trip_status_logs TO biyahe_backend USING(true) WITH CHECK(true);
CREATE INDEX idx_rate_reset ON rate_limits(reset_at);
