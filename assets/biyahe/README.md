# Biyahe: Tricycle Booking — brand assets

The mark depicts a Philippine motorized tricycle from the front: a covered passenger sidecar beside an exposed motorcycle with handlebars and a front wheel. The forward rake of the canopy and passenger window supplies one restrained motion cue. Large solid shapes, rounded terminals and an open cabin window carry the identity in a single color.

Open **index.html** for a visual catalog with individual SVG and PNG download links.

## First-use assets

| Asset | Editable SVG | PNG |
| --- | --- | --- |
| App icon | [SVG](svg/app-icon.svg) | [1024 × 1024 PNG](png/app-icon.png) |
| Primary horizontal logo | [SVG](svg/logo-horizontal-color.svg) | [2048 × 650 transparent PNG](png/logo-horizontal-color.png) |
| Stacked logo | [SVG](svg/logo-stacked-color.svg) | [2048 × 2048 transparent PNG](png/logo-stacked-color.png) |
| Descriptor logo | [SVG](svg/logo-descriptor-color.svg) | [2048 × 748 transparent PNG](png/logo-descriptor-color.png) |
| Standalone symbol | [SVG](svg/symbol-color.svg) | [1024 × 1024 transparent PNG](png/symbol-color.png) |
| Horizontal logo, light background | [SVG](svg/logo-horizontal-light.svg) | [PNG](png/logo-horizontal-light.png) |
| Horizontal logo, dark background | [SVG](svg/logo-horizontal-dark.svg) | [PNG](png/logo-horizontal-dark.png) |

## Color and monochrome versions

Each of `logo-horizontal`, `logo-stacked`, `logo-descriptor` and `symbol` is exported separately in four treatments, in both `svg/` and `png/`:

- `-color`: emerald and amber on transparency, for light surfaces.
- `-on-dark`: white and amber on transparency, for dark surfaces.
- `-black`: solid black on transparency.
- `-white`: solid white on transparency.

The app icon and the explicitly named `-light` and `-dark` background versions are opaque. All other production PNGs have real alpha transparency. No checkerboard is baked into any file. No embedded bitmap, external font dependency, filter, gradient or shadow appears in any production SVG.

## Final colors

Existing colors from `docs/design_guidelines.md` are preserved.

| Color | HEX | Role |
| --- | --- | --- |
| Emerald | `#0E7C66` | Primary symbol, wordmark and app background |
| Deep emerald | `#095B4B` | Dark-background presentation |
| Warm amber | `#F59E0B` | Passenger-sidecar canopy |
| White | `#FFFFFF` | Reversed artwork and light background |
| Black | `#000000` | Monochrome reproduction |

Amber is an accent, not the descriptor text color. Preserve the supplied colors rather than substituting a generic green or yellow.

## Typography

- Wordmark: **Segoe UI Bold**.
- Descriptor: **Segoe UI Regular**.
- UI recommendation: the existing system font; **Inter** if a shared cross-platform family is later bundled.

Every production SVG uses outlined text: the letters are editable vector paths and display consistently without the font installed. `source/wordmark-live.svg` provides a live-text editing aid; it requires Segoe UI and is not the production lockup. Font software is not redistributed. Use the supplied outlined wordmark when placing the identity in an app or document.

## Size, spacing and placement

- The app master is exactly **1024 × 1024 px**, with a solid full-bleed background, square corners and no text. Let the operating system apply its icon mask.
- The app symbol occupies approximately 73% of the canvas width. Its actual raster bounds are `[140, 224, 886, 819]`; the smallest edge clearance is 138 px. The bottom-weighted vehicle is optically centered with slightly more space above the canopy.
- Preserve the symbol's aspect ratio and the symbol-to-type relationship in each supplied lockup. Do not stretch, rotate or independently resize the vehicle components.
- Keep at least one canopy-height of clear space around the visible artwork when placing a transparent logo.
- Use the standalone symbol for compact map locations and notification glyphs. The small symbol exports tighten only the surrounding whitespace; the vehicle paths and proportions remain identical.
- `small/` contains color symbols, opaque app icons and white notification symbols at **16, 24, 32, 48, 64 and 96 px**. White notification files are alpha masks suitable for a platform's tinting workflow. Actual platform resource wiring is a separate implementation step.
- Prefer **24 px or larger** for the symbol; 16 px is a compact fallback with reduced vehicle detail. Prefer a horizontal logo at least 140 px wide and the descriptor version at least 240 px wide. Omit the descriptor below that size.
- Use `-on-dark` or `-white` on dark surfaces. The white files can appear blank in a white preview window.

## Deliverables and verification

The set contains **19 separate SVG/PNG pairs**, **18 small-size PNGs**, three previews, a visual catalog and editable source. `manifest.json` lists every production asset and its exact PNG dimensions. The preview sheets supplement the separate files.

`verification.json` records checks for dimensions, alpha transparency, opaque icon corners and background, single-color output, and outlined vector artwork. The small-size preview was visually inspected. No application behavior or existing design document was changed.

## Regeneration

The original artwork is built directly as vectors, without an image-generation service. There is one master symbol in `source/export-brand.cjs`, shared by every export. `source/symbol-master.svg` can be edited directly in a vector editor; to regenerate the full coordinated set, transfer geometry edits to the `symbol()` function first.

Run with Node.js and `sharp` available to the export environment:

```powershell
node assets/brand/biyahe/source/export-brand.cjs
```

On Windows, regenerate font outlines only if typography changes:

```powershell
& assets/brand/biyahe/source/export-type.ps1
```

With Python and Pillow available, rebuild previews and verify exports:

```powershell
python assets/brand/biyahe/source/prepare-delivery.py
```

These are asset-authoring tools, not new app dependencies. The exported assets work independently of them.
