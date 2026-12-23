# Screen Flows — Biyahe: Trike Booking

## 1. Route Map & Screen Hierarchy

Built with **Expo Router** using role-based route groups:

```text
app/
├── (auth)/
│   ├── welcome.tsx                 # Intro & role quick pitch
│   ├── login.tsx                   # Email + Password login
│   └── register.tsx                # Sign up (Passenger or Driver)
├── (passenger)/
│   ├── index.tsx                   # Home Map + "Where to?" search bar
│   ├── estimate.tsx                # Route preview + Fare breakdown + Discount toggle
│   ├── trip/[id].tsx               # Searching → Matched → Active Trip Safety Card
│   ├── history.tsx                 # Past trips list
│   └── profile.tsx                 # Account info, default discount, logout
├── (driver)/
│   ├── apply.tsx                   # Upload Plate No, TODA Zone, License & Gov ID
│   ├── pending.tsx                 # Waiting for Barangay/TODA Admin approval
│   ├── index.tsx                   # Online/Offline toggle + Incoming Request sheet
│   ├── trip/[id].tsx               # Navigate to pickup → Start Trip → Complete Trip
│   └── earnings.tsx                # Simple daily cash summary
└── (admin)/
    ├── approvals.tsx               # Pending drivers list (approve/reject)
    └── fares.tsx                   # Active Calbayog fare rules editor
```

---

## 2. Detailed Screen Breakdown

### Auth Group
| Route | Purpose | Key Components | Primary Actions |
| :--- | :--- | :--- | :--- |
| `/(auth)/welcome` | First impression | Biyahe logo, short tagline, role CTAs | Go to Login or Register |
| `/(auth)/login` | Sign in | Email input, password input (with toggle), error banner | `POST /auth/login` → redirect by role |
| `/(auth)/register` | Create account | Name, email, phone, password, role switch (`Passenger`/`Driver`) | `POST /auth/register` |

### Passenger Group
| Route | Purpose | Key Components | Primary Actions |
| :--- | :--- | :--- | :--- |
| `/(passenger)/` | Start a booking | Full-screen MapLibre map, current GPS dot, "Where are you going?" pill, quick Calbayog landmarks (e.g., NwSSU, Bugallon St.) | Select pickup & dropoff → go to Estimate |
| `/(passenger)/estimate` | Confirm fare before booking | Mini route line, distance (km), **Estimated Fare (₱)**, Discount chip (`None` / `Student` / `PWD` / `Senior`), Cash badge | Tap **Book Trike** (`POST /trips`) |
| `/(passenger)/trip/[id]` | Live tracking & safety card | State banner (`Searching` / `Driver on the way` / `On trip`), **Driver Name**, **Plate Number**, **Takeoff Time**, Share Trip button, Offline badge if cached | Cancel (before takeoff) or **Share Safety Card** |
| `/(passenger)/history` | Review past rides | Scrollable list of trip cards (date, route, plate, fare) | Tap card to view receipt |
| `/(passenger)/profile` | Manage settings | Name, default discount preference, app version | Save profile / Logout |

### Driver Group
| Route | Purpose | Key Components | Primary Actions |
| :--- | :--- | :--- | :--- |
| `/(driver)/apply` | Submit credentials | Plate number, TODA zone, license number, gov ID input | `POST /drivers/apply` |
| `/(driver)/pending` | Status waiting screen | Verification status badge, refresh button | Pull to refresh status |
| `/(driver)/` | Accept rides | Big **Go Online / Offline** toggle, map, slide-up Incoming Request card (pickup, dropoff, fare) | Accept (`PATCH /trips/:id/accept`) or Skip |
| `/(driver)/trip/[id]` | Execute ride | Passenger first name, pickup/dropoff labels, big primary button (`Start Trip` → `Complete Trip`) | Stamps `takeoff_at`, completes ride & shows cash fare |
| `/(driver)/earnings` | Daily tally | Today's trip count + total cash collected | Switch date filter |

### Admin Group
| Route | Purpose | Key Components | Primary Actions |
| :--- | :--- | :--- | :--- |
| `/(admin)/approvals` | Verify drivers | List of pending drivers, plate number, TODA zone, decrypted ID view (audit-logged) | Approve / Reject driver |
| `/(admin)/fares` | Manage tariffs | Base fare, base km, per km, discount % inputs | Update active `fare_configs` |

---

## 3. Multi-Step User Flows

### Flow A — Passenger Books a Trip (NwSSU → Coffee Haus)
```text
Home Map → Search "Coffee Haus, Bugallon St." → Confirm Pickup (NwSSU)
→ Fare Estimate Sheet (shows distance + ₱ fare + Student discount)
→ Tap "Book Trike" → Searching (auto-match nearest driver)
→ Matched (shows Driver Name + Plate Number)
→ Driver taps "Start Trip" → Active Trip Safety Card shows exact Takeoff Time
→ (Optional) Tap "Share Trip" → Sends read-only safety link
→ Driver taps "Complete Trip" → Summary Receipt (Pay exact ₱ cash)
```

### Flow B — Driver Onboarding & Verification
```text
Register (Role: Driver) → Fill Plate Number, TODA Zone, License & ID
→ Backend encrypts License & ID with AES-256-GCM → Status: pending
→ Admin reviews in Approvals screen → Taps Approve
→ Driver status becomes approved → Driver can toggle Online & receive trips
```

### Flow C — Weak Signal Recovery
```text
Active Trip loaded → Saved to local cache (MMKV/AsyncStorage)
→ Signal drops → App shows subtle "Offline — showing saved trip" banner
→ Driver Name, Plate Number, Takeoff Time, and Fare remain visible
→ Signal returns → App quietly syncs latest trip status from server
```
