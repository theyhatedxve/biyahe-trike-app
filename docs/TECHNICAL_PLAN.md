# Technical Plan — Biyahe: Trike Booking

## 1. Overview
**Biyahe: Trike Booking** is a lightweight, localized tricycle booking mobile app starting in **Calbayog City, Samar** (e.g., NorthWest Samar State University → Coffee Haus, Bugallon Street).

- **Frontend:** React Native (Expo) + TypeScript + Reanimated (60fps) + MapLibre
- **Backend:** Node.js + Hono + TypeScript
- **Database:** Supabase (PostgreSQL + PostGIS)
- **Security:** Argon2id password hashing + AES-256-GCM field-level encryption (server-side only)

---

## 2. Architecture & Directory Structure

Monorepo layout so frontend, backend, and shared validation/types live together cleanly:

```text
biyahe-trike-booking/
├── docs/                          # SDD documentation (6 files)
├── packages/
│   └── shared/                    # Shared TypeScript types, Zod schemas, fare math constants
│       └── src/
│           ├── types.ts
│           ├── schemas.ts
│           └── constants.ts
├── apps/
│   ├── mobile/                    # React Native (Expo) app (Passenger & Driver)
│   │   ├── app/                   # Expo Router screens
│   │   │   ├── (auth)/            # Login, Register, Role select
│   │   │   ├── (passenger)/       # Home map, Book ride, Active trip, History, Profile
│   │   │   └── (driver)/          # Driver home, Online toggle, Incoming request, Active trip
│   │   ├── src/
│   │   │   ├── components/        # Reusable UI (TripCard, FareSheet, StatusBadge, Button)
│   │   │   ├── features/          # Feature hooks & API calls (auth, booking, location, fare)
│   │   │   ├── lib/               # API client, offline cache (AsyncStorage/MMKV), crypto-safe storage
│   │   │   ├── store/             # Zustand single-source-of-truth state stores
│   │   │   └── theme/             # Design tokens (colors, spacing, typography)
│   │   └── app.json
│   └── api/                       # Node.js + Hono REST & WebSocket/SSE API
│       ├── src/
│       │   ├── config/            # Validated env config (Twelve-Factor)
│       │   ├── db/                # Postgres pool (pg / drizzle-orm or kts) & migrations
│       │   ├── lib/
│       │   │   ├── crypto.ts      # Argon2id hashing + AES-256-GCM encrypt/decrypt
│       │   │   ├── jwt.ts         # Short-lived access & refresh tokens
│       │   │   ├── routing.ts     # Road distance calculator (OSRM / OpenRouteService)
│       │   │   └── fare.ts        # Deterministic fare engine
│       │   ├── middleware/        # Auth guard, role guard (RBAC), rate limit, error handler
│       │   ├── modules/
│       │   │   ├── auth/          # Register, login, refresh, logout
│       │   │   ├── users/         # Profile read/update
│       │   │   ├── drivers/       # Driver application, status, GPS heartbeat
│       │   │   ├── fare/          # Distance & fare estimate endpoint
│       │   │   ├── trips/         # Request, match, accept, start (takeoff), complete, cancel
│       │   │   └── admin/         # TODA/Barangay driver verification & fare config
│       │   └── index.ts           # Server entry point
│       ├── Dockerfile
│       └── package.json
└── docker-compose.yml
```

---

## 3. Module Scaffolding Breakdown

| Module | Responsibility | Key Exports |
| :--- | :--- | :--- |
| `packages/shared` | Single source of truth for request/response shapes & Zod validators | `TripStatus`, `FareEstimateSchema`, `BookingRequestSchema` |
| `api/lib/crypto` | Server-only security primitives | `hashPassword`, `verifyPassword`, `encryptField`, `decryptField` |
| `api/lib/fare` | Calculates exact trip fare (base + per km + discount) | `calculateFare(distanceKm, config, discountType)` |
| `api/modules/auth` | Account creation, Argon2id verification, JWT rotation | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh` |
| `api/modules/drivers` | Driver onboarding, approval state, online toggle, location ping | `POST /drivers/apply`, `PATCH /drivers/location`, `PATCH /drivers/availability` |
| `api/modules/trips` | Full ACID trip lifecycle + nearest-driver matching | `POST /trips`, `PATCH /trips/:id/accept`, `PATCH /trips/:id/start`, `PATCH /trips/:id/complete` |
| `api/modules/admin` | Barangay/TODA verification & fare rule management | `GET /admin/drivers/pending`, `PATCH /admin/drivers/:id/verify` |
| `mobile/store` | Client state for auth, active trip, and cached fare estimate | `useAuthStore`, `useTripStore`, `useLocationStore` |

---

## 4. Design Patterns & Principle Enforcement

- **KISS:** One REST API (Hono) + one Postgres DB (Supabase). No microservices or heavy message brokers in v1.
- **DRY:** Validation schemas and TypeScript types live in `packages/shared` and are imported by both `apps/mobile` and `apps/api`.
- **SOLID:**
  - *Single Responsibility:* `fare.ts` only calculates fares; `crypto.ts` only hashes/encrypts; `routing.ts` only fetches road distance.
  - *Dependency Inversion:* Route handlers depend on small repository/service functions rather than raw SQL scattered everywhere.
- **Composition over Inheritance:** React Native UI uses composable components (`Card`, `Badge`, `BottomSheet`) instead of deep class hierarchies.
- **ACID Compliance:** Matching a driver to a trip and changing `status` runs inside a PostgreSQL transaction with row-level locking (`SELECT ... FOR UPDATE SKIP LOCKED`) so two drivers never accept the same trip.
- **PoLP & Secure by Default:** All routes require auth by default except `/health`, `/auth/register`, `/auth/login`, and public share-link views. Keys never leave the server.

---

## 5. Database Entities Summary

Full SQL definitions live in [SYSTEM_DESIGN.md](file:///C:/Users/chrst/.gemini/antigravity/scratch/biyahe-trike-booking/docs/SYSTEM_DESIGN.md).

| Entity | Key Fields | Purpose |
| :--- | :--- | :--- |
| `users` | `id`, `full_name`, `email`, `phone_enc`, `phone_hash`, `password_hash`, `role`, `discount_type`, `is_active`, `created_at` | Passengers, drivers, and admins |
| `driver_profiles` | `user_id`, `toda_zone`, `plate_number`, `license_no_enc`, `gov_id_enc`, `verification_status`, `is_online`, `current_location`, `last_ping_at` | Driver verification, plate, and live GPS point |
| `fare_configs` | `id`, `city_code`, `base_fare_php`, `base_distance_km`, `per_km_php`, `student_discount_pct`, `pwd_senior_discount_pct`, `is_active` | City/barangay configurable fare matrix |
| `trips` | `id`, `passenger_id`, `driver_id`, `pickup_label`, `pickup_point`, `dropoff_label`, `dropoff_point`, `distance_km`, `estimated_fare_php`, `final_fare_php`, `discount_type`, `status`, `share_token`, `requested_at`, `accepted_at`, `takeoff_at`, `completed_at`, `cancelled_at` | Core booking & safety record |
| `trip_status_logs` | `id`, `trip_id`, `actor_id`, `from_status`, `to_status`, `note`, `created_at` | Immutable audit trail of trip state changes |
| `refresh_tokens` | `id`, `user_id`, `token_hash`, `expires_at`, `revoked_at` | Secure JWT session rotation & logout |

---

## 6. Data Flow Strategy

1. **Single Source of Truth:** Server state is managed via **TanStack Query**; ephemeral UI & active trip snapshot live in **Zustand**.
2. **Offline / Weak Signal Cache:** Whenever a fare estimate or active trip is fetched, the mobile app writes a copy to **MMKV / AsyncStorage**. If signal drops in a barangay, the passenger can still show the **driver name, plate number, takeoff time, and fare**.
3. **Live Updates:** While a trip is `searching`, `matched`, or `in_progress`, the app polls/subscribes gently (every 3–5s or via SSE/WebSocket) and pauses immediately when `completed` or `cancelled` to save battery and data.
4. **Secure Storage on Mobile:** Access and refresh tokens live in `expo-secure-store` (OS keychain/keystore), never in plain AsyncStorage.

---

## 7. Sequenced Implementation Backlog

- **Phase 0 — Workspace & Foundation:** Monorepo setup, `packages/shared`, Expo app skeleton, Hono API skeleton, Docker/env templates.
- **Phase 1 — Database & Security Core:** Supabase Postgres + PostGIS migration, `crypto.ts` (Argon2id + AES-256-GCM), `auth` module, `refresh_tokens`.
- **Phase 2 — Fare Engine & Maps:** `routing.ts` (road distance), `fare.ts` (base + per km + discount), MapLibre screen with pickup/dropoff pins (NwSSU → Coffee Haus test case).
- **Phase 3 — Driver Onboarding & Admin Verification:** Driver application flow (plate number + encrypted ID/license), TODA/Barangay admin approval endpoint & simple web/in-app queue.
- **Phase 4 — Booking, Matching & Active Trip Safety Card:** Auto-match nearest online verified driver, accept/reject, `takeoff_at` timestamp, plate & driver card, share token link, local offline cache.
- **Phase 5 — Polish & Smooth Motion:** Reanimated 60fps transitions, bottom sheets, loading skeletons, accessibility pass, dark/light contrast check.
- **Phase 6 — Testing & Release Prep:** Unit/integration tests, EAS Android APK build, VPS API deploy + health checks.

---

## 8. Assumptions & Constraints (Out of Scope for v1)

- **Cash only:** No GCash, Maya, or card payment processing in v1.
- **Single city start:** Configured for Calbayog City (`CBY`), though schema supports multiple `city_code` values later.
- **No multi-passenger carpooling:** One booking = one tricycle trip in v1.
- **No in-app voice/video calling:** Phone/SMS handoff or basic preset status messages only.
- **No automated LTO/ID OCR:** Manual approval by Barangay/TODA admin.

---

## 9. Testing Strategy

- **Unit Tests (`vitest`):** Fare formula edge cases (0 km, base distance, rounding, Student/PWD/Senior discounts), AES-256-GCM round-trip & tamper rejection, Argon2id hash/verify.
- **Integration Tests (`vitest` + Hono `app.request`):** Full auth flow, role access control (passenger cannot approve drivers), atomic double-accept race condition on trips.
- **E2E Smoke Tests (Maestro or Expo manual checklist):**
  1. Register passenger → book NwSSU to Coffee Haus → verify fare shown.
  2. Driver accepts → starts trip → verify `driver name`, `plate number`, and `takeoff_at` appear on passenger screen.
  3. Toggle airplane mode → confirm cached Active Trip Card stays visible.

---

## 10. Deployment & Packaging Strategy

- **Mobile App:** Built with **Expo Application Services (EAS Build)** → Android APK (testing) and AAB (Google Play Store). iOS build supported from the same codebase.
- **Backend API:** Packaged as a lightweight multi-stage Node.js Docker container running on a small VPS (or Fly.io / Railway).
- **Database:** Managed **Supabase (PostgreSQL + PostGIS)** with automated daily backups and SSL enforced.
