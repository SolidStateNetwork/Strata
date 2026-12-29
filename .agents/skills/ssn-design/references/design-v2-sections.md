# `DESIGN.md` v2 - 17-Section Specification Template

Copy the structure below into the target project's `DESIGN.md`. Every token uses the `--ssn-*` namespace (or a project-scoped alias declared once in Section 17). Replace example values with verified project values.

## 1. Visual Direction & Principles
- **Product tone:** State 3 concrete visual attributes (for example: calm, high-contrast, dense-yet-scannable) and 2 explicit non-goals (for example: no neon glow, no ornamental card stacking).
- **Primary density:** `comfortable` (marketing/editorial) | `compact` (dashboards/tools) | `adaptive`.
- **Default polarity:** `light` | `dark` | `system`.

## 2. Color System - L1-L4 Surface & Ink Tiers
Define neutrals before brand accents. Each surface tier must document its pairing rules.

| Tier | Token | Role | Light Hex | Dark Hex |
| --- | --- | --- | --- | --- |
| L1 | `--ssn-surface-canvas` | Page background | `#F6F7F9` | `#0E1116` |
| L2 | `--ssn-surface-base` | Cards, panels, tables | `#FFFFFF` | `#161B22` |
| L3 | `--ssn-surface-raised` | Inputs, subtle wells, hover rows | `#EEF1F5` | `#1F2630` |
| L4 | `--ssn-surface-overlay` | Modals, menus, popovers | `#FFFFFF` | `#252D3A` |

| Ink / Line | Token | Role | Light Hex | Dark Hex | Min Contrast |
| --- | --- | --- | --- | --- | --- |
| Primary ink | `--ssn-ink-primary` | Headings, body copy | `#111827` | `#F3F4F6` | 7.0:1 |
| Secondary ink | `--ssn-ink-secondary` | Labels, metadata | `#4B5563` | `#CBD5E1` | 4.5:1 |
| Muted ink | `--ssn-ink-muted` | Hints, disabled captions | `#64748B` | `#94A3B8` | 4.5:1 (active text) |
| Subtle border | `--ssn-border-subtle` | Dividers, resting cards | `#DCE1E8` | `#2C3542` | Decorative |
| Strong border | `--ssn-border-strong` | Inputs, focus boundaries | `#64748B` | `#7A8699` | 3.0:1 |

Semantic & accent tokens:
- `--ssn-accent-primary`, `--ssn-accent-hover`, `--ssn-accent-ink` (text rendered on accent fill, >= 4.5:1)
- `--ssn-status-success`, `--ssn-status-warning`, `--ssn-status-danger`, `--ssn-status-info` (each with `-bg`, `-border`, and `-ink` variants)

## 3. Light & Dark Polarity Mapping
- Toggle mechanism: `prefers-color-scheme` default with optional `[data-theme="light" | "dark"]` root attribute override.
- Declare `color-scheme: light dark;` on `:root` so native form controls and scrollbars match polarity.
- Rules for polarity parity: never invert images blindly; lower shadow opacity in dark mode and rely on L1-L4 luminance steps + hairline borders for depth.

## 4. Typography Families & Loading Strategy
- **Sans UI:** `--ssn-font-sans` with local system fallback stack (zero unapproved remote CDN calls).
- **Monospace:** `--ssn-font-mono` for code, IDs, tabular numbers, and logs.
- **Display (optional):** `--ssn-font-display`; omit if identical to `--ssn-font-sans`.
- **Loading rules:** Self-host `.woff2` files when custom fonts are required, use `font-display: swap`, and declare fallback metrics to limit layout shift.

## 5. Fluid Type Scale, Leading & Tracking
| Token | Size (`clamp` or `rem`) | Line Height | Tracking | Usage |
| --- | --- | --- | --- | --- |
| `--ssn-text-xs` | `0.75rem` | `1.35` | `0.01em` | Badges, compact captions |
| `--ssn-text-sm` | `0.875rem` | `1.45` | `0` | Secondary UI, table cells |
| `--ssn-text-base` | `1rem` | `1.55` | `0` | Default body copy |
| `--ssn-text-lg` | `1.125rem` | `1.45` | `-0.01em` | Lead text, card titles |
| `--ssn-text-xl` | `clamp(1.25rem, 1.1rem + 0.5vw, 1.5rem)` | `1.3` | `-0.015em` | Section headings |
| `--ssn-text-2xl` | `clamp(1.5rem, 1.25rem + 1vw, 2.25rem)` | `1.18` | `-0.02em` | Page titles |
| `--ssn-text-display` | `clamp(2rem, 1.5rem + 2vw, 3.25rem)` | `1.08` | `-0.025em` | Hero display headlines |

- Enforce `font-variant-numeric: tabular-nums` on numbers in tables, gauges, prices, and timestamps.
- Cap prose line length at `62ch` to `68ch`.

## 6. Spacing Grid & Rhythm Tokens
Base unit: `4px` (`0.25rem`). Do not introduce arbitrary one-off spacing values outside the scale.
- `--ssn-space-0`: `0`
- `--ssn-space-1`: `0.25rem` (4 px)
- `--ssn-space-2`: `0.5rem` (8 px)
- `--ssn-space-3`: `0.75rem` (12 px)
- `--ssn-space-4`: `1rem` (16 px)
- `--ssn-space-5`: `1.25rem` (20 px)
- `--ssn-space-6`: `1.5rem` (24 px)
- `--ssn-space-8`: `2rem` (32 px)
- `--ssn-space-10`: `2.5rem` (40 px)
- `--ssn-space-12`: `3rem` (48 px)
- `--ssn-space-16`: `4rem` (64 px)
- `--ssn-space-24`: `6rem` (96 px)

## 7. Layout Grid, Containers & Breakpoints
- **Breakpoints:**
  - `sm`: `480px` (large phones)
  - `md`: `768px` (tablets / narrow laptops)
  - `lg`: `1024px` (standard desktop shell)
  - `xl`: `1280px` (wide dashboard layout)
  - `2xl`: `1536px` (ultra-wide cap)
- **Container caps:** `--ssn-container-prose: 42rem`, `--ssn-container-content: 72rem`, `--ssn-container-wide: 90rem`.
- **Page gutter:** `clamp(1rem, 3vw, 2rem)`.
- **Zero horizontal overflow:** Verify layout at `320px`, `768px`, `1280px`, and `1440px`.

## 8. Corner Radius Tokens
- `--ssn-radius-none`: `0`
- `--ssn-radius-sm`: `0.25rem` (4 px - badges, kbd tags)
- `--ssn-radius-md`: `0.5rem` (8 px - buttons, inputs, alerts)
- `--ssn-radius-lg`: `0.75rem` (12 px - cards, panels)
- `--ssn-radius-xl`: `1rem` (16 px - dialogs, sheets)
- `--ssn-radius-full`: `9999px` (avatars, pill toggles)

Nested radius rule: `inner-radius = max(0, outer-radius - padding)`.

## 9. Elevation, Shadows & Surface Separators
Define explicit z-index layers alongside shadows to prevent stacking drift.
- `--ssn-z-base: 0`, `--ssn-z-sticky: 20`, `--ssn-z-drawer: 40`, `--ssn-z-modal: 60`, `--ssn-z-toast: 80`.
- `--ssn-shadow-none: none` (L1/L2 flat surfaces separated by border)
- `--ssn-shadow-sm`: `0 1px 2px rgb(0 0 0 / 0.06)` (raised controls)
- `--ssn-shadow-md`: `0 6px 16px rgb(0 0 0 / 0.10)` (dropdowns, popovers)
- `--ssn-shadow-lg`: `0 18px 40px rgb(0 0 0 / 0.18)` (modals, drawers)

## 10. Borders, Dividers & Focus Rings
- Hairline border: `1px solid var(--ssn-border-subtle)`.
- Input / interactive border: `1px solid var(--ssn-border-strong)`.
- Focus ring: `--ssn-focus-ring: 2px solid var(--ssn-accent-primary)` with `outline-offset: 2px`.
- High-contrast mode compatibility: preserve CSS outlines (do not replace visible outlines with subtle drop shadows only).

## 11. Iconography & Graphic Marks
- Use a single stroke weight family (recommended `1.5px` or `1.75px` rounded caps) across all inline SVGs.
- Standard sizes: `16px` (inline/compact), `20px` (controls/nav), `24px` (empty states/headers).
- Decorative icons carry `aria-hidden="true"`; icon-only controls carry an explicit `aria-label`.

## 12. Core Component Primitives
Specify dimensions, padding, border, radius, and token mappings for:
- **Buttons:** Primary, secondary, ghost, danger (`min-height: 2.5rem` desktop, `2.75rem` touch).
- **Inputs & selects:** Single-line height, inline validation message slot, prefix/suffix icon spacing.
- **Cards & panels:** L2 fill, subtle border, consistent header/body/footer rhythm.
- **Badges & status pills:** Text + subtle semantic tint; never color-only.
- **Tables:** Sticky header on scroll, right-aligned numeric columns, horizontal scroll wrapper on narrow screens.
- **Alerts & inline banners:** `role="alert"` for errors, `role="status"` for non-blocking updates.

## 13. Interactive States & Micro-Feedback
Document exact token shifts for all seven states:
1. `default` - resting surface/border/ink tokens
2. `hover` - subtle fill or border contrast step (never shift layout size)
3. `focus-visible` - high-contrast `--ssn-focus-ring`
4. `active` - slight luminance shift or `scale(0.98)` via compositor transform
5. `disabled` - clear contrast reduction plus `cursor: not-allowed` and `aria-disabled` / `disabled`
6. `loading` - preserve control width to prevent layout jump; announce busy state with `aria-busy="true"`
7. `invalid` - `--ssn-status-danger-border` + explicit `aria-describedby` error message

## 14. Data Visualization & Status Palette
- Provide a minimum 6-slot categorical palette distinguishable under protanopia, deuteranopia, and tritanopia.
- Pair chart series with direct labels, line dash patterns, or marker shapes rather than color alone.
- Keep gridlines subtle (`--ssn-border-subtle`) and axis ticks in `--ssn-ink-muted` with `tabular-nums`.

## 15. Media, Imagery & Aspect-Ratio Framing
- Declare explicit `aspect-ratio` containers (`16/9`, `4/3`, `1/1`) to prevent Cumulative Layout Shift (CLS).
- Always set `width`, `height`, and meaningful `alt` text (`alt=""` for purely decorative images).
- Apply `object-fit: cover` with controlled `object-position` and subtle hairline edge frames on light-on-light or dark-on-dark imagery.

## 16. Accessibility & Contrast Compliance Matrix
| Surface / Ink Pair | Foreground | Background | Ratio | Threshold | Status |
| --- | --- | --- | --- | --- | --- |
| Body on canvas | `--ssn-ink-primary` | `--ssn-surface-canvas` | Measure | >= 4.5:1 | Pass / Fix |
| Body on card | `--ssn-ink-primary` | `--ssn-surface-base` | Measure | >= 4.5:1 | Pass / Fix |
| Secondary on card | `--ssn-ink-secondary` | `--ssn-surface-base` | Measure | >= 4.5:1 | Pass / Fix |
| Muted on canvas | `--ssn-ink-muted` | `--ssn-surface-canvas` | Measure | >= 4.5:1 | Pass / Fix |
| Ink on accent | `--ssn-accent-ink` | `--ssn-accent-primary` | Measure | >= 4.5:1 | Pass / Fix |
| Focus ring on base | `--ssn-accent-primary` | `--ssn-surface-base` | Measure | >= 3.0:1 | Pass / Fix |
| Input border on base | `--ssn-border-strong` | `--ssn-surface-base` | Measure | >= 3.0:1 | Pass / Fix |

Include keyboard navigation expectations (Skip-to-content link, Escape to close overlays, focus return on close) and `prefers-reduced-motion: reduce` support.

## 17. Token Governance, Naming Contract & Anti-Patterns
- **Naming grammar:** `--ssn-<category>-<role>[-<variant>]` (kebab-case only).
- **Minimal `:root` starter:**

```css
:root {
  color-scheme: light dark;
  --ssn-surface-canvas: #f6f7f9;
  --ssn-surface-base: #ffffff;
  --ssn-surface-raised: #eef1f5;
  --ssn-surface-overlay: #ffffff;
  --ssn-ink-primary: #111827;
  --ssn-ink-secondary: #4b5563;
  --ssn-ink-muted: #64748b;
  --ssn-border-subtle: #dce1e8;
  --ssn-border-strong: #64748b;
  --ssn-accent-primary: #0f5cc0;
  --ssn-accent-ink: #ffffff;
  --ssn-font-sans: ui-sans-serif, system-ui, -apple-system, sans-serif;
  --ssn-font-mono: ui-monospace, SFMono-Regular, Menlo, monospace;
  --ssn-radius-md: 0.5rem;
  --ssn-space-4: 1rem;
  --ssn-focus-ring: 2px solid var(--ssn-accent-primary);
}
```

- **Deprecation policy:** Add new semantic tokens before removing old ones; record breaking visual token changes in `.ai/04-decisions.md`.
- **Forbidden anti-patterns:** Raw hardcoded hex values in feature components, low-contrast muted text below 4.5:1, color-only validation cues, fixed pixel widths that overflow at `320px`, and unapproved external font or stylesheet URLs.
