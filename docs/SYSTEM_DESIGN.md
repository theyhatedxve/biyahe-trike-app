# System Design — Biyahe: Trike Booking

## 1. Real-World vs. Target Digitized Workflow

### Current Real-World Flow (Calbayog City)
1. A student at **NorthWest Samar State University (NwSSU)** walks to the road and waits for a passing tricycle.
2. The student asks *"Tagpira pa Coffee Haus sa Bugallon St.?"* (fare is guessed or negotiated).
3. There is no record of the **driver's name**, **plate number**, or **exact takeoff time** unless the passenger writes it down manually.

### Target Digitized Flow (Biyahe)
1. Passenger opens **Biyahe**, sets pickup (**NwSSU**) and dropoff (**Coffee Haus, Bugallon St.**).
2. App calculates road distance via the backend and displays the **exact estimated fare** (with optional Student/PWD/Senior discount).
3. Passenger taps **Book Trike**. Backend atomically finds and notifies the **nearest online, admin-verified driver**.
4. Driver accepts. Passenger immediately sees **Driver Name, Plate Number, and ETA**.
5. When the passenger boards, Driver taps **Start Trip**. Backend stamps exact **`takeoff_at`** time (UTC) and locks the **Active Trip Safety Card** on the passenger's phone (cached offline too).
6. Passenger can **Share Trip** (read-only link showing driver, plate, and takeoff time).
7. At Coffee Haus, Driver taps **Complete Trip** and passenger pays the exact fare in **cash**.

---

## 2. Core Tech Stack Overview

| Layer | Technology | Role |
| :--- | :--- | :--- |
| Mobile App | React Native (Expo) + TypeScript | Passenger & driver UI, GPS, offline cache |
| UI Motion | React Native Reanimated | 60fps transitions, bottom sheets, gestures |
| Maps | MapLibre + OpenStreetMap | Lightweight map tiles & pins |
| Backend API | Node.js + Hono + TypeScript | REST API, matching, fare math, encryption |
| Database | Supabase (PostgreSQL + PostGIS) | ACID storage & spatial distance queries |
| Security | Argon2id + AES-256-GCM + JWT | Password hashing, PII encryption, sessions |

---

## 3. Complete Database Schema (PostgreSQL + PostGIS)

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";

CREATE TYPE user_role AS ENUM ('passenger', 'driver', 'admin');
CREATE TYPE discount_type AS ENUM ('none', 'student', 'pwd', 'senior');
CREATE TYPE verification_status AS ENUM ('pending', 'approved', 'rejected', 'suspended');
CREATE TYPE trip_status AS ENUM (
  'requested',
  'matched',
  'in_progress',
  'completed',
  'cancelled'
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone_enc BYTEA NOT NULL,             -- AES-256-GCM encrypted
  phone_hash TEXT NOT NULL UNIQUE,      -- HMAC-SHA256 blind index for lookup
  password_hash TEXT NOT NULL,          -- Argon2id PHC string
  role user_role NOT NULL DEFAULT 'passenger',
  discount_type discount_type NOT NULL DEFAULT 'none',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE driver_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  toda_zone TEXT NOT NULL,              -- e.g., 'Calbayog Central / NwSSU'
  plate_number TEXT NOT NULL UNIQUE,    -- Plaintext for safety display & search
  license_no_enc BYTEA NOT NULL,        -- AES-256-GCM encrypted
  gov_id_enc BYTEA NOT NULL,            -- AES-256-GCM encrypted
  verification_status verification_status NOT NULL DEFAULT 'pending',
  verified_by UUID REFERENCES users(id),
  verified_at TIMESTAMPTZ,
  is_online BOOLEAN NOT NULL DEFAULT false,
  current_location GEOGRAPHY(POINT, 4326),
  last_ping_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_driver_online_geo
  ON driver_profiles USING GIST (current_location)
  WHERE is_online = true AND verification_status = 'approved';

CREATE TABLE fare_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city_code TEXT NOT NULL,              -- 'CBY' for Calbayog City
  base_fare_php NUMERIC(8,2) NOT NULL CHECK (base_fare_php >= 0),
  base_distance_km NUMERIC(6,2) NOT NULL CHECK (base_distance_km >= 0),
  per_km_php NUMERIC(8,2) NOT NULL CHECK (per_km_php >= 0),
  student_discount_pct NUMERIC(5,2) NOT NULL DEFAULT 20.00,
  pwd_senior_discount_pct NUMERIC(5,2) NOT NULL DEFAULT 20.00,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  passenger_id UUID NOT NULL REFERENCES users(id),
  driver_id UUID REFERENCES users(id),
  fare_config_id UUID NOT NULL REFERENCES fare_configs(id),
  pickup_label TEXT NOT NULL,
  pickup_point GEOGRAPHY(POINT, 4326) NOT NULL,
  dropoff_label TEXT NOT NULL,
  dropoff_point GEOGRAPHY(POINT, 4326) NOT NULL,
  distance_km NUMERIC(6,2) NOT NULL CHECK (distance_km > 0),
  estimated_fare_php NUMERIC(8,2) NOT NULL CHECK (estimated_fare_php >= 0),
  final_fare_php NUMERIC(8,2) CHECK (final_fare_php >= 0),
  discount_type discount_type NOT NULL DEFAULT 'none',
  status trip_status NOT NULL DEFAULT 'requested',
  share_token TEXT UNIQUE,              -- Random URL-safe token for safety sharing
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at TIMESTAMPTZ,
  takeoff_at TIMESTAMPTZ,               -- Exact time the tricycle took off
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancel_reason TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_trips_passenger ON trips(passenger_id, requested_at DESC);
CREATE INDEX idx_trips_driver ON trips(driver_id, requested_at DESC);
CREATE INDEX idx_trips_active ON trips(status) WHERE status IN ('requested', 'matched', 'in_progress');

CREATE TABLE trip_status_logs (
  id BIGSERIAL PRIMARY KEY,
  trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL REFERENCES users(id),
  from_status trip_status,
  to_status trip_status NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_trip_logs_trip ON trip_status_logs(trip_id, created_at);

CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,      -- SHA-256 hash of opaque token
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## 4. Business Rules, Invariants & Edge Cases

### Fare Calculation Rule
```text
extra_km = max(0, distance_km - base_distance_km)
subtotal = base_fare_php + (extra_km * per_km_php)
discount = subtotal * (discount_pct / 100)   // based on discount_type
final_fare = round(subtotal - discount, 0)   // nearest whole Peso for cash convenience
```

### Invariants
1. **One active trip at a time:** A passenger cannot create a new trip while another trip is `requested`, `matched`, or `in_progress`.
2. **Verified drivers only:** Only drivers with `verification_status = 'approved'` and `is_online = true` can be matched or accept trips.
3. **Immutable `takeoff_at`:** Once set when moving `matched → in_progress`, `takeoff_at` cannot be overwritten.
4. **Server-calculated fares:** Mobile client never sends `estimated_fare_php` or `final_fare_php`; the backend always recomputes them from coordinates + active `fare_configs`.
5. **Fresh GPS required:** Drivers whose `last_ping_at` is older than **90 seconds** are excluded from auto-matching.

### Edge Cases
- **No drivers nearby:** After 45s with no match inside 3 km, expand search to 5 km; if still none, return a clear *"No available tricycles right now"* state with retry.
- **Double accept race condition:** Handled via `SELECT ... FOR UPDATE` inside a Postgres transaction — first driver wins, second gets `409 Conflict`.
- **Weak/lost mobile signal:** Mobile app displays the cached Active Trip Card (driver name, plate number, takeoff time, fare) until connectivity returns.
- **Passenger cancels after match:** Allowed before `in_progress`; driver is immediately returned to `available` pool and logged in `trip_status_logs`.

---

## 5. Security & Data Consistency Constraints

| Concern | Enforcement |
| :--- | :--- |
| **Password Hashing** | **Argon2id** (`memoryCost: 19456` KiB, `timeCost: 2`, `parallelism: 1`) stored as PHC string. |
| **Field Encryption** | **AES-256-GCM** with unique random 12-byte IV per record + 16-byte auth tag. Stored format: `iv || authTag || ciphertext`. Key loaded from `DATA_ENCRYPTION_KEY` (32-byte base64) env var. |
| **Blind Indexing** | `phone_hash = HMAC-SHA256(normalized_phone, BLIND_INDEX_KEY)` allows unique checks without decrypting every row. |
| **Least Privilege (PoLP)** | Role middleware checks `passenger` / `driver` / `admin` on every endpoint. Passengers can only read their own trips; public share endpoint returns **only** driver first name, plate number, takeoff time, and status (no phone/email/IDs). |
| **ACID Consistency** | All trip transitions update `trips` and insert into `trip_status_logs` in **one transaction**. |
| **Supabase Safety** | API connects using a dedicated backend role over TLS. Direct public/anon table access is disabled via RLS deny-by-default. |

---

## 6. Unresolved Business / Domain Questions

| Question | Current Assumption | Who Decides |
| :--- | :--- | :--- |
| Exact official Calbayog TODA base fare & per-km rate? | Placeholder: ₱15 base (first 2 km) + ₱5/km | Project owner / local TODA tariff |
| Should Student/PWD/Senior discount require ID upload? | Honor-system toggle for v1 (driver may verify physical ID) | Project owner / TODA |
| How long should public `share_token` links stay valid? | 2 hours after `completed_at` / `cancelled_at` | Security review |
| Should drivers receive SMS/push fallback on low data? | Push notification (Expo Push) in v1 | Project owner |
