# Biyahe interface decisions · Phases 0–3

## Product and hierarchy

This is a daily-use mobile app for commuters and tricycle drivers in Calbayog.
The passenger's task is to choose two places and understand a road-based cash fare.
The route leads the home screen; the fare leads the result. Discounts support that decision.
Driver onboarding leads with the application or its real verification status. Admin screens lead
with pending work and one explicit review decision at a time.

## Identity and composition

- Use the supplied outlined Biyahe logos without altering the mark or wordmark.
- Primary emerald `#0E7C66`, deep emerald `#095B4B`, amber `#F59E0B`.
- Amber identifies the destination and vehicle canopy. Use dark text on amber.
- Ink `#0F172A`, muted text `#475569`, background `#F8FAFC`, white surfaces.
- A calm map and a compact route sheet, without metric tiles, invented reviews or decorative charts.
- One clear primary action per task; secondary actions use subdued green surfaces.
- Display fare in tabular numerals, with distance, cash payment, discounts and provisional status nearby.
- Keep the app at a comfortable mobile width on desktop; allow scrolling on short displays.
- The location picker uses the same app width. Account and application forms use visible field labels.

## Tokens and states

`apps/mobile/src/theme/tokens.ts` owns shared colors, text roles and layout styles.
Use the platform system font. Titles are 30/36, section headings 20/26 and body text 15/23.
Welcome headlines and fare amounts have stronger hierarchy. Spacing follows 4/8/12/16/20/24/32.
Buttons have 54-point minimum height, text inputs 54, and choices/icon actions at least 48.
Use 12–18-point radii for controls and containers. Avoid costly blur or continuous motion.

Loading disables duplicate mutations. Field validation stays beside the field; request errors have
plain recovery instructions. The queue has a real empty state. Pending, approved, rejected and
suspended states use words as well as color. Rejection notes guide resubmission.
Changing a route clears its old estimate. Routing failures never produce made-up distances.
Selecting a pin has an accessible landmark-list alternative. GPS permission is requested only on use.
No transition animation is required in these phases, so reduced motion does not hide information.
Web controls have visible keyboard focus; native uses accessibility roles and platform focus.

## Verification scope

Check welcome, route picker, route swapping, discounts, sign-in validation, account saving,
driver submission/status, admin review and error recovery. Check desktop and narrow layouts.
The browser preview complements Android verification; it does not prove native MapLibre, keystore,
keyboard or permission behavior. See `docs/IMPLEMENTATION.md` for actual verification status.
