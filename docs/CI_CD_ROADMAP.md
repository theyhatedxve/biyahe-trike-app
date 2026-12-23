# CI/CD Roadmap — Biyahe: Trike Booking

## 1. Twelve-Factor App Compliance Checklist

| # | Factor | How Biyahe Complies |
| :---: | :--- | :--- |
| I | Codebase | Single monorepo tracked in Git (`apps/mobile`, `apps/api`, `packages/shared`) |
| II | Dependencies | Explicit `package.json` + lockfile; zero global host assumptions |
| III | Config | All secrets & URLs read from env vars and validated at startup |
| IV | Backing services | Supabase Postgres & routing API attached via URLs |
| V | Build, release, run | Separate Docker build stage, release env injection, and container start |
| VI | Processes | Stateless Hono API processes (sessions/tokens stored in DB/JWT) |
| VII | Port binding | API binds directly to `PORT` env var |
| VIII | Concurrency | Scale horizontally by adding API container replicas |
| IX | Disposability | Graceful shutdown on `SIGTERM` (drain HTTP + close DB pool) |
| X | Dev/prod parity | Same Postgres + PostGIS schema and Docker setup across envs |
| XI | Logs | Structured JSON logs to `stdout`/`stderr` (no PII) |
| XII | Admin processes | SQL migrations run as explicit one-off release commands |

---

## 2. Containerization Strategy

### Multi-Stage Dockerfile (`apps/api/Dockerfile`)
1. **Stage 1 (`deps`):** Install workspace dependencies with frozen lockfile.
2. **Stage 2 (`build`):** Compile `packages/shared` and `apps/api` TypeScript → `dist/`.
3. **Stage 3 (`runner`):** Minimal `node:22-alpine` image, non-root `node` user, copy only production `node_modules` and `dist/`, expose `3000`, `HEALTHCHECK` against `/api/v1/health`.

### Local Dev (`docker-compose.yml`)
- Optional local PostGIS container (`postgis/postgis:16-3.4-alpine`) for offline testing before pointing to Supabase.
- `api` service mounting env vars from `.env.local`.

---

## 3. Environment Orchestration

| Setting | Staging | Production |
| :--- | :--- | :--- |
| Supabase Project | `biyahe-staging` | `biyahe-prod` (daily backups + SSL enforced) |
| Encryption Keys | Unique staging keys | Unique prod keys (stored in secret manager / VPS env) |
| API URL | `https://api-staging.biyahe.app` | `https://api.biyahe.app` |
| Mobile Profile | EAS `preview` (internal APK) | EAS `production` (Play Store AAB / App Store IPA) |
| Logging Level | `debug` (still no PII) | `info` |

---

## 4. CI/CD Workflow Requirements (GitHub Actions)

### On Pull Request (`ci.yml`)
1. Checkout & setup Node 22.
2. Install dependencies (`--frozen-lockfile`).
3. Type-check (`tsc --noEmit`) across `shared`, `api`, and `mobile`.
4. Lint (`eslint` / `biome`).
5. Run unit & integration tests (`vitest`).
6. Verify Docker image builds cleanly (`docker build` — no push).

### On Merge to `main` (`deploy-api.yml`)
1. Run all CI checks.
2. Build & push Docker image tagged with commit SHA to GHCR (`ghcr.io/<org>/biyahe-api:<sha>`).
3. Deploy to VPS (staging first, then production via manual approval).
4. Run smoke health check against `GET /api/v1/health`.

### Mobile Builds (EAS)
- Trigger `eas build --platform android --profile preview` manually or on release tags (`v*`) to generate testable APKs.

---

## 5. VPS Deployment Choreography

1. **Pre-requisites on VPS:** Docker, Docker Compose, reverse proxy (Caddy or Nginx with automatic HTTPS), SSH deploy user with least privilege.
2. **Pull & Swap (Zero-Downtime Style):**
   ```bash
   # Executed via SSH action inside /opt/biyahe
   git pull origin main
   docker compose pull api
   docker compose run --rm api node dist/db/migrate.js   # run pending SQL migrations
   docker compose up -d --no-deps --force-recreate api
   curl -fsS http://127.0.0.1:3000/api/v1/health
   ```
3. **Rollback Plan:** Keep the previous image tag (`:previous`). If `/health` fails, immediately revert `docker compose` to `:previous` and alert the owner. Migrations must stay **backward-compatible** (add column first, remove old column in a later release).
