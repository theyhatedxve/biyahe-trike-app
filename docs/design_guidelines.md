# Design Guidelines — Biyahe: Trike Booking

## 1. Brand Personality
- **Friendly, local, fast, and safe.**
- Designed for **one-handed mobile use** by students and daily commuters in bright outdoor sunlight.
- Zero clutter: the passenger should see **Fare, Driver Name, Plate Number, and Takeoff Time** within 1 second.

---

## 2. Design Tokens (Theme Constants)

Store inside `apps/mobile/src/theme/tokens.ts` as the single source of truth.

### Colors
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `brand.primary` | `#0E7C66` | Main CTAs, active route line, Online toggle (high contrast teal-green) |
| `brand.primaryDark` | `#095B4B` | Pressed state, focused border |
| `brand.accent` | `#F59E0B` | Warm amber highlights (tricycle badge, fare emphasis, searching state) |
| `neutral.bg` | `#F8FAFC` | Screen background |
| `neutral.surface` | `#FFFFFF` | Cards, bottom sheets, inputs |
| `neutral.border` | `#E2E8F0` | Dividers, input outlines |
| `neutral.text` | `#0F172A` | Primary body & headings |
| `neutral.textMuted` | `#475569` | Secondary labels (e.g., distance, timestamps) |
| `status.success` | `#15803D` | Trip completed, driver verified |
| `status.warning` | `#B45309` | Offline cached banner, pending approval |
| `status.danger` | `#DC2626` | Cancel trip, rejected driver, validation errors |

### Typography
- **Font Family:** System default (`Inter` optional if bundled lightly — system font keeps APK smaller & faster).
- **Scale:**
  - `displayFare`: `32px` / Bold / `tabular-nums` (for ₱ fare amount)
  - `title`: `22px` / Bold
  - `heading`: `18px` / SemiBold
  - `body`: `15px` / Regular
  - `caption`: `13px` / Medium
  - `plate`: `16px` / Bold / monospace-style uppercase tracking (`letterSpacing: 1.2`)

### Spacing, Radius & Elevation
- **Spacing scale:** `4, 8, 12, 16, 20, 24, 32` px.
- **Border Radius:**
  - Buttons & inputs: `14px`
  - Cards: `18px`
  - Bottom sheets (top corners): `24px`
  - Pills/badges: `999px`
- **Shadows:** Keep subtle (`elevation: 3` on Android) so older budget phones stay smooth.

---

## 3. Layout Architecture

- **Mobile-First (Passenger & Driver):**
  - Full-bleed map canvas behind a draggable bottom sheet.
  - Always respect **Safe Area Insets** (`react-native-safe-area-context`) for notches and gesture bars.
  - Primary actions live in the **bottom thumb zone** (minimum height `52px`).
- **Admin Views (Tablet/Web Responsive):**
  - Max content width `1024px`, simple single-column list on phone, 2-column table + detail drawer on `>= 768px`.

---

## 4. Reusable Component Guidelines

| Component | Rules |
| :--- | :--- |
| **PrimaryButton** | Min height `52px`, full width in sheets, loading spinner replaces text while keeping width fixed. |
| **FareBreakdownCard** | Always shows Distance (`km`), Base/Extra summary, Discount badge (if applied), and large **`tabular-nums` ₱ Fare**. |
| **TripSafetyCard** | Hero card during active trip. Must prominently show: **Driver Name**, **Plate Number badge**, **Exact Takeoff Time** (e.g., `3:14 PM`), and **Share Trip** button. |
| **StatusBadge** | Pill with icon + color + short label (never rely on color alone). |
| **OfflineBanner** | Thin amber bar at top: *"No signal — showing saved trip info"*. |
| **FormInput** | Label above input, `48px`+ tap target, inline error message directly below field. |

---

## 5. Motion & Smooth 60fps Rules (Reanimated)

- Animate **only GPU-friendly properties**: `transform` (`translateY`, `scale`) and `opacity`.
- Use spring physics for bottom sheets (`damping: 20, stiffness: 180`) so interactions feel crisp, not bouncy.
- Keep micro-transitions fast: `180–260ms`.
- Respect system **Reduce Motion** (`useReducedMotion()` from Reanimated).
- Avoid heavy blur filters on Android to keep the app lightweight and smooth on entry-level phones.

---

## 6. Accessibility (a11y) Checklist

- Contrast ratio **≥ 4.5:1** for all normal text (verified against `#FFFFFF` and `#F8FAFC`).
- Minimum touch target **`48 × 48 dp`** for every button, toggle, and map pin control.
- Explicit `accessibilityLabel` and `accessibilityRole` on icon-only buttons (e.g., *"Share trip details"*, *"Toggle online status"*).
- Clear error text (explain *what* went wrong and *how* to fix it).
- Support Dynamic Type / font scaling without clipping the Fare or Plate Number.
