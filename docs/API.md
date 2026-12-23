# API Specification — Biyahe: Trike Booking

Base URL (local): `http://localhost:3000/api/v1`  
Format: JSON (`application/json`). All protected routes require `Authorization: Bearer <accessToken>`.

---

## 1. Environment Variables Reference

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `PORT` | Yes | HTTP server port (default `3000`) |
| `NODE_ENV` | Yes | `development` \| `staging` \| `production` |
| `DATABASE_URL` | Yes | Supabase PostgreSQL connection string (SSL required in prod) |
| `JWT_ACCESS_SECRET` | Yes | Secret for signing short-lived access tokens (15m) |
| `JWT_REFRESH_SECRET` | Yes | Secret for signing refresh tokens (7d–30d) |
| `DATA_ENCRYPTION_KEY` | Yes | **32-byte base64** key for **AES-256-GCM** field encryption |
| `BLIND_INDEX_KEY` | Yes | **32-byte base64** key for HMAC-SHA256 blind indexes (phone lookup) |
| `ROUTING_API_URL` | Yes | Road distance service URL (e.g., OSRM or OpenRouteService) |
| `ROUTING_API_KEY` | Optional | API key if using a hosted routing provider |
| `CORS_ORIGINS` | Yes | Allowed origins (comma-separated) |

> **Never commit `.env` files or place `DATA_ENCRYPTION_KEY` / `DATABASE_URL` inside the mobile app.**

---

## 2. Endpoints by Module

### System
| Method | Path | Description | Source File |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Health check (API + DB ping) | `apps/api/src/index.ts` |

### Auth (`apps/api/src/modules/auth/`)
| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/auth/register` | Public | Register passenger or driver (Argon2id password hash + AES-256-GCM phone encryption) |
| `POST` | `/auth/login` | Public | Verify Argon2id password, issue access + refresh token |
| `POST` | `/auth/refresh` | Public | Rotate refresh token and issue new access token |
| `POST` | `/auth/logout` | User | Revoke current refresh token |

### Users (`apps/api/src/modules/users/`)
| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/users/me` | User | Fetch current user profile (masked phone) |
| `PATCH` | `/users/me` | User | Update `full_name` or default `discount_type` |

### Fare (`apps/api/src/modules/fare/`)
| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/fare/estimate` | User | Compute road distance & ₱ fare from pickup/dropoff coordinates + optional discount |

**Example request (`NwSSU → Coffee Haus, Bugallon St.`):**
```json
{
  "pickup": { "lat": 12.0672, "lng": 124.5961, "label": "NwSSU Main Gate" },
  "dropoff": { "lat": 12.0669, "lng": 124.6025, "label": "Coffee Haus, Bugallon St." },
  "discountType": "student"
}
```

### Drivers (`apps/api/src/modules/drivers/`)
| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/drivers/apply` | Driver | Submit `plateNumber`, `todaZone`, encrypted `licenseNo` & `govId` |
| `GET` | `/drivers/me` | Driver | Check own verification status & online state |
| `PATCH` | `/drivers/availability` | Driver (Approved) | Toggle `isOnline` on/off |
| `PATCH` | `/drivers/location` | Driver (Approved) | Send latest GPS `{ lat, lng }` ping |

### Trips (`apps/api/src/modules/trips/`)
| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/trips` | Passenger | Create trip & trigger nearest-driver match |
| `GET` | `/trips/active` | Passenger / Driver | Fetch current active trip (for reconnect & offline cache sync) |
| `GET` | `/trips/history` | Passenger / Driver | Paginated list of past trips |
| `GET` | `/trips/:id` | Participant / Admin | Fetch single trip detail (driver name, plate, takeoff time, fare) |
| `GET` | `/trips/share/:token` | Public | Read-only safety card (driver first name, plate number, takeoff time, status) |
| `PATCH` | `/trips/:id/accept` | Driver (Approved) | Atomically accept a `requested` trip |
| `PATCH` | `/trips/:id/start` | Driver (Assigned) | Mark trip `in_progress` and stamp exact **`takeoff_at`** |
| `PATCH` | `/trips/:id/complete` | Driver (Assigned) | Mark trip `completed`, lock `final_fare_php` |
| `PATCH` | `/trips/:id/cancel` | Passenger / Driver | Cancel trip before `in_progress` |

### Admin (`apps/api/src/modules/admin/`)
| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/admin/drivers/pending` | Admin | List pending driver applications |
| `PATCH` | `/admin/drivers/:id/verify` | Admin | Approve or reject a driver |
| `GET` | `/admin/fares` | Admin | List fare configurations |
| `PATCH` | `/admin/fares/:id` | Admin | Update active fare matrix |

---

## 3. Mutating Side-Effects Checklist

Every `POST`, `PATCH`, and `DELETE` route has defined side effects:

- `POST /auth/register`: Inserts `users` row (Argon2id hash, AES-256-GCM phone, HMAC blind index) + creates initial `refresh_tokens` row.
- `POST /auth/login`: Inserts new `refresh_tokens` row; rejects inactive accounts.
- `POST /auth/refresh`: Marks old refresh token `revoked_at` and inserts a rotated replacement token inside one transaction.
- `POST /auth/logout`: Sets `revoked_at = now()` on the presented refresh token.
- `POST /drivers/apply`: Inserts `driver_profiles` row with encrypted license/gov ID and `verification_status = 'pending'`.
- `PATCH /drivers/availability`: Updates `is_online` (blocked unless `verification_status = 'approved'`).
- `PATCH /drivers/location`: Updates `current_location` (PostGIS point) and `last_ping_at = now()`.
- `POST /trips`: Recomputes fare server-side; inserts `trips` (`status = 'requested'`) + generates `share_token` + inserts `trip_status_logs`.
- `PATCH /trips/:id/accept`: Locks trip row (`FOR UPDATE`); fails with `409` if already matched; sets `driver_id`, `status = 'matched'`, `accepted_at = now()`, logs transition.
- `PATCH /trips/:id/start`: Sets `status = 'in_progress'`, **`takeoff_at = now()`** (immutable), logs transition.
- `PATCH /trips/:id/complete`: Sets `status = 'completed'`, `completed_at = now()`, `final_fare_php = estimated_fare_php`, logs transition.
- `PATCH /trips/:id/cancel`: Allowed only before `in_progress`; sets `status = 'cancelled'`, `cancelled_at = now()`, `cancel_reason`, logs transition.
- `PATCH /admin/drivers/:id/verify`: Updates `verification_status`, `verified_by`, `verified_at`.

---

## 4. Known Issues & Maintenance Rules

1. **Key Rotation:** Keep a version prefix on encrypted fields (or plan a re-encryption script) if `DATA_ENCRYPTION_KEY` ever rotates.
2. **Never trust client totals:** Always ignore any fare/price fields sent by the mobile app.
3. **Rate Limiting:** Apply stricter rate limits on `/auth/*`, `/fare/estimate`, and `/trips/share/:token` to prevent brute-force and scraping.
4. **Pagination:** Always paginate `/trips/history` (`limit <= 50`) so low-end phones never load huge lists.
5. **PII Logs:** Never log plaintext passwords, phone numbers, license numbers, or tokens in server logs.
