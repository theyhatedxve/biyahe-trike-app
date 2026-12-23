# Biyahe · Trike Booking

An Expo mobile app and Hono API for everyday tricycle journeys in Calbayog City.
The supplied Biyahe logos and emerald/amber palette are used throughout.

## Implemented scope

- **Phase 0:** npm workspaces, shared TypeScript/Zod contracts, Expo Router, Hono, Docker and environment templates.
- **Phase 1:** PostGIS schema, Argon2id passwords, versioned AES-256-GCM personal data, phone blind indexes, short-lived access tokens, rotating opaque refresh tokens, profiles and role guards.
- **Phase 2:** MapLibre maps on native and web, landmark/map/GPS location selection, OSRM road routing, server-calculated fare breakdown and discounts.
- **Phase 3:** encrypted driver applications, status/rejection/resubmission, verified-only availability/location updates, paginated admin queue, credential review and audit-logged decisions.

- **Phases 4–6** include booking, matching, active trips, offline trip recovery, sharing, history, earnings and local build configuration. Deployment is postponed.

No fake bookings, driver availability numbers or completed trips appear in the UI.
The initial tariff is **provisional**: ₱15 for 2 km, then ₱5/km, with 20% eligible discounts.

## Start locally (PowerShell)

Use Node 24 LTS and npm. On Windows, `npm.cmd` avoids PowerShell script-policy issues.

1. Install packages:

   ```powershell
   npm.cmd ci
   ```

2. Prepare configuration:

   ```powershell
   Copy-Item apps/api/.env.example apps/api/.env
   Copy-Item apps/mobile/.env.example apps/mobile/.env
   node -e "const c=require('crypto');for(const n of ['JWT_ACCESS_SECRET','DATA_ENCRYPTION_KEY','BLIND_INDEX_KEY'])console.log(n+'='+c.randomBytes(32).toString('base64'))"
   ```

   Paste each generated value into its matching API variable. Keep these keys stable:
   replacing an encryption key makes previously encrypted data unreadable.

3. Start an empty local database using Docker Desktop, then run migrations:

   ```powershell
   docker compose up -d db
   npm.cmd run db:migrate
   ```

   Alternatively, supply a dedicated Supabase Postgres database URL. Read
   [database and security setup](docs/IMPLEMENTATION.md) before using a hosted database.
   Migrations run transactionally and never reset or reseed existing databases.

4. Start the API and web preview in separate terminals:

   ```powershell
   npm.cmd run dev:api
   npm.cmd run web
   ```

   Open <http://localhost:8081>. The welcome and guest route planner work before the
   API is configured; signing in, saving data and estimating fares need a running API/database.
   `GET http://localhost:3000/api/v1/health` must return HTTP 200 before testing accounts.

5. Build the native Android app:

   On Windows, install CMake 3.31.1 from Android Studio's SDK Manager under SDK Tools
   with Show Package Details enabled. The Expo plugin selects its newer Ninja for
   native libraries to support long Windows paths. After changing the plugin or
   updating an existing native project, run `npm.cmd exec -w @biyahe/mobile -- expo prebuild --platform android --no-install` first.

   ```powershell
   npm.cmd run android -w @biyahe/mobile
   ```

   This requires Android Studio/SDK and a device or emulator. **MapLibre needs a development build;
   Expo Go cannot load it.** Subsequent development: `npm.cmd run dev:mobile`.
   Set `EXPO_PUBLIC_API_URL` to `http://10.0.2.2:3000/api/v1` for the Android emulator,
   or your computer's LAN address for a physical phone. Restart Metro after environment changes.

## Try each role

- **Passenger:** Explore Calbayog → sign in/create account → choose locations and fare type → see estimate.
- **Driver:** create a Driver account → submit registered details → wait for review → refresh status → go online after approval.
- **Admin:** register a Passenger account, then explicitly promote it using the private operator command:

  ```powershell
  npm.cmd run admin:promote -- reviewer@example.com
  ```

  Sign in again to enter the review queue. There is no public admin registration or default admin password.
  Reviewing credentials records an audit entry; rejecting an application requires a correction reason.

## Verify

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run check:lines
npm.cmd run build:api
npm.cmd run export:web -w @biyahe/mobile
```

Tests include an isolated, in-memory PostgreSQL engine with PostGIS (PGlite), real migrations,
authentication, refresh rotation, role restrictions, driver review, RLS and transaction rollback.
OSRM responses are controlled in tests. Hosted TLS, separate database connections, native keystore,
device GPS and APK behavior still require their target environments.

See [implementation details and file guide](docs/IMPLEMENTATION.md) and
[UI decisions](design-system/biyahe/MASTER.md). Existing planning documents describe the full future system.
