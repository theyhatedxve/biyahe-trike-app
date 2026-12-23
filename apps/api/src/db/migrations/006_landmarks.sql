CREATE TABLE IF NOT EXISTS landmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL UNIQUE,
  lat DOUBLE PRECISION NOT NULL CHECK (lat BETWEEN 11.9 AND 12.3),
  lng DOUBLE PRECISION NOT NULL CHECK (lng BETWEEN 124.4 AND 124.8),
  usage_count INT NOT NULL DEFAULT 1,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE landmarks ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON landmarks TO biyahe_backend;
CREATE POLICY private_api_landmarks ON landmarks TO biyahe_backend USING (true) WITH CHECK (true);

INSERT INTO landmarks (name, normalized_name, lat, lng, is_verified) VALUES
  ('NwSSU Main Gate', 'nwssu main gate', 12.070726, 124.596784, true),
  ('Coffee Haus, Bugallon St.', 'coffee haus, bugallon st.', 12.0669, 124.6025, true),
  ('Calbayog City Hall', 'calbayog city hall', 12.0661, 124.6049, true),
  ('Sts. Peter and Paul Cathedral', 'sts. peter and paul cathedral', 12.0694, 124.6041, true),
  ('Calbayog City Public Market', 'calbayog city public market', 12.0679, 124.6054, true),
  ('Nijaga Park, Calbayog', 'nijaga park, calbayog', 12.06811, 124.593126, true),
  ('Gaisano Grand Calbayog', 'gaisano grand calbayog', 12.0638, 124.6095, true),
  ('Calbayog Airport', 'calbayog airport', 12.0725, 124.5446, true)
ON CONFLICT (normalized_name) DO NOTHING;
