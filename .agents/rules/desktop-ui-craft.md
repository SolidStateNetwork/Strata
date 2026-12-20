# Scoped Rule: Desktop UI Craft & Design System (`src/**`)

Apply every rule below whenever creating or editing React components, stores, styles, or frontend utilities under `src/`.

## 1. Native Desktop Ergonomics
- **Selection discipline:** Apply `select-none` to window chrome, toolbars, navigation rails, and segmented switches; keep filesystem paths, remote IDs, checksums, error messages, and logs selectable for copy/paste.
- **Keyboard-first control:** Support logical tab order, visible focus rings, arrow-key navigation in trees and lists, and `Escape` to close modals, popovers, and inspector drawers.
- **Scalable desktop surfaces:** Use virtualized trees (`@headless-tree/react`) for large cloud folder hierarchies and resizable split-panes (`react-resizable-panels`) for multi-column cockpit layouts as those packages are introduced in Phase B/C.
- **Module budget:** Keep every `.ts` and `.tsx` file under `500` lines with zero TypeScript `any` types.

## 2. Target Design System (Phase B/C Contract)
- **Dual-theme polarity:** Support `data-mode="light" | "dark"` using Neutral Paper Light (`#FAFAFA` canvas / `#FFFFFF` surface) and Obsidian Dark (`#0C0D0F` canvas / `#141619` surface) paired with the Strata Amber/Copper accent.
- **Token-normalized primitives:** Build UI controls with `coss ui` (Base UI + Tailwind CSS v4) normalized strictly to `--strata-*` CSS custom properties. Avoid scattering raw hex literals across components once tokens are introduced.
- **Self-hosted typography & zero CDNs:** Load fonts locally via `@fontsource/*` packages (never `fonts.googleapis.com` or `fonts.gstatic.com`, enforced by `verify-lexicon-completeness.mjs`). Apply `tabular-nums` to byte sizes, transfer speeds, percentages, and hashes.

## 3. Accessibility & Motion
- Maintain WCAG 2.1 AA contrast across both light and dark themes.
- Honor `prefers-reduced-motion: reduce` for all transitions, drawers, and progress indicators.
- Avoid fabricated status copy or placeholder telemetry when wiring real backend IPC commands.
