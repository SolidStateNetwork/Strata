<!-- Generated: 2026-12-29 | Source: pure-blood | Pages: 4 | Framework: Pure Blood v0.0.26 + pkg/ui (Vulkan/D3D12) | Format: v2 -->
<!-- Authoritative visual system specification for SolidStateNetwork/Strata. -->
<!-- Generated with ssn-design workflow (DESIGN.md v2 specification) -->

# Design System: Strata

## 0. Brand Context

- **Product Identity:** Strata is a multi-OS open-source cloud sync and virtual drive desktop client powered by Pure Blood `v0.0.26` (`pkg/ui` Vulkan/D3D12) and native cloud backends, unifying zero-disk streaming mounts, offline folder mirroring, and smart pinning inside one precision cockpit.
- **Target Users:** Linux (`Wayland`/`X11`) and Windows 10/11 engineers, creative professionals, self-hosters, and privacy-conscious power users managing multiple cloud providers and zero-knowledge `SVLT1` vaults.
- **Craft Dial:** `ENERGY 2 / RHYTHM 2 / MOTION 2` (composed, low-noise desktop utility calibrated for 8-hour daily sessions).
- **Brand Adjectives:**
  - *Tactile* -- `1px` crisp structural hairlines (`#E2E4E9` light / `#252932` dark), `6px` control radii, and calibrated hover lifts instead of diffuse blur shadows.
  - *Stratified* -- explicit surface depth ladder (`canvas` -> `surface` -> `elevated` -> `recessed`) mirroring geological and data strata.
  - *Deterministic* -- fixed `28px` explorer rows, `tabular-nums` telemetry columns, and single-axis progress meters (`scaleX`).
  - *Quiet* -- achromatic neutral chrome (`~92%` of viewport pixels) letting Tempered Strata Copper (`#B45309`) / Luminous Strata Amber (`#F59E0B`) mark only primary actions, active sync modes, and focus indicators; zero indigo/violet gradients or sparkle motifs.
- **Analyzed Sources:** `architecture/00-product-vision.md` through `04-security-and-zero-knowledge.md`, `packages/strata_core/src/tokens.blood`, `packages/strata_ui/` (`1320x840` default, `1024x680` minimum), and `assets/`. 

---

## 1. Visual Theme & Atmosphere

Strata adopts a **Tactile Precision Utility** aesthetic inspired by geological strata and precision desktop tools (Linear Desktop, Panic Transmit, and OrbStack). Every screen treats screen real estate as a high-signal instrument panel: dark graphite or calm off-white neutral layers separated by `1px` structural hairlines, crisp geometric sans UI labels paired with monospaced numeric telemetry, and a single warm copper/amber chromatic accent reserved for action and state.

- **Macro (Color & Space):** High-density neutral canvas (`#FAFAFA` light / `#0C0D0F` dark) filling edge-to-edge (`0px` outer shell padding) inside the native window frame.
- **Meso (Typography Character):** Tightly tracked `Inter Variable` UI headings (`-0.02em`) paired with `JetBrains Mono Variable` (`tabular-nums`) for byte sizes, transfer speeds, paths, and status counters.
- **Micro (Signature Technique):** `1px` hairline border stratification and `28px` desktop tree rows with inline tri-state checkboxes, offline pin pills, and `1px` split handles expanding silently to a `5px` pointer grab target.
- **Comparative Framing:** Calmer than terminal GUIs, sharper than consumer web-drive clones, and denser than marketing dashboards.

### Intent-to-Token Mapping

- Window canvas baseline -- `--strata-bg-canvas` (`#FAFAFA` light / `#0C0D0F` dark)
- Structural pane dividers -- `1px solid var(--strata-border-hairline)` (`#E2E4E9` light / `#252932` dark)
- Primary CTA action fill -- `--strata-accent-primary` (`#B45309` light / `#F59E0B` dark)
- Active mode LED indicator -- `--strata-accent-indicator` (`#D97706` light / `#F59E0B` dark)
- Explorer row vertical cadence -- `28px` height (`0 10px` horizontal padding)
- Interactive control corner radius -- `6px` (`--strata-radius-control`)
- Panel, drawer, and modal corner radius -- `8px` (`--strata-radius-panel`)
- Telemetry numeric alignment -- `font-variant-numeric: tabular-nums`
- Split-pane resize hit area -- `5px` invisible hitbox over `1px` hairline
- Keyboard focus halo -- `2px solid var(--strata-focus-ring)` with `2px` offset (`:focus-visible` only)

---

## 2. Color Palette & Roles

All light-mode values are anchored on `:root` and `[data-mode="light"]` (`color-scheme: light`). Every text token meets WCAG 2.1 AA (`>= 4.5:1`) on `#FFFFFF` and `#FAFAFA`; every non-text UI border/indicator used for state identification meets WCAG 1.4.11 (`>= 3.0:1`).

### Brand Colors

| Semantic Role | CSS Variable | Light Value | Contrast Note |
| :--- | :--- | :--- | :--- |
| Tempered Strata Copper (Primary CTA fill) | `--strata-accent-primary` | `#B45309` | `#FFFFFF` ink on fill = `5.02:1` (AA) |
| Primary CTA Hover | `--strata-accent-hover` | `#92400E` | `#FFFFFF` ink on fill = `6.70:1` (AA) |
| Active Mode / LED Indicator | `--strata-accent-indicator` | `#D97706` | `3.19:1` on `#FFFFFF` (`>= 3.0:1` non-text) |
| Accent Link / Label Text | `--strata-accent-text` | `#92400E` | `6.70:1` on `#FFFFFF` (AA) |
| Selected Row / Pill Wash | `--strata-accent-subtle` | `#FEF3C7` | `#92400E` text on wash = `6.05:1` (AA) |
| Focus Ring | `--strata-focus-ring` | `#B45309` | `5.02:1` on `#FFFFFF` (`>= 3.0:1`) |
| Primary On-Accent Ink | `--strata-on-accent` | `#FFFFFF` | `5.02:1` on `#B45309` |
| Status: Success (Synced / Mounted) | `--strata-status-success` | `#047857` | `5.48:1` on `#FFFFFF`; wash `#ECFDF5` |
| Status: Warning (VFS Near Quota / Paused) | `--strata-status-warning` | `#B45309` | `5.02:1` on `#FFFFFF`; wash `#FFFBEB` |
| Status: Danger (Error / Conflict / Delete) | `--strata-status-danger` | `#B91C1C` | `6.47:1` on `#FFFFFF`; wash `#FEF2F2` |
| Status: Info (Streaming / Cloud-Only) | `--strata-status-info` | `#0369A1` | `5.93:1` on `#FFFFFF`; wash `#F0F9FF` |

### Structural Colors

| Semantic Role | CSS Variable | Light Value | Contrast Note |
| :--- | :--- | :--- | :--- |
| App Canvas (rearmost frame) | `--strata-bg-canvas` | `#FAFAFA` | Base backdrop layer |
| Primary Surface (tree, inspector, sidebar) | `--strata-bg-surface` | `#FFFFFF` | Primary reading plane |
| Elevated Surface (modals, command palette, menus) | `--strata-bg-elevated` | `#FFFFFF` | Paired with `--strata-shadow-elevated` |
| Recessed Surface (code paths, meter tracks, terminal logs) | `--strata-bg-recessed` | `#F3F4F6` | Inset structural recess |
| Interactive Row Hover | `--strata-bg-hover` | `#ECEEF2` | Subtle hover step (`>= 1` step below surface) |
| Structural Hairline Divider | `--strata-border-hairline` | `#E2E4E9` | Non-essential pane/row separator |
| Strong Control Border (inputs, focusable toggles) | `--strata-border-strong` | `#717680` | `4.56:1` on `#FFFFFF` (`>= 3.0:1` WCAG 1.4.11) |
| Primary Heading / Strong Ink | `--strata-text-strong` | `#111315` | `18.57:1` on `#FFFFFF` (AAA) |
| Body / Default UI Ink | `--strata-text-default` | `#272A30` | `14.34:1` on `#FFFFFF` (AAA) |
| Muted Label / Secondary Meta | `--strata-text-muted` | `#525866` | `7.16:1` on `#FFFFFF` (AAA) |
| Elevated Shadow | `--strata-shadow-elevated` | `0 12px 32px rgba(17, 19, 21, 0.12), 0 2px 6px rgba(17, 19, 21, 0.06)` | Overlays/modals only |

### Color Boundary Rules

- **`L1` Infrastructure (Neutral Chrome):** `--strata-bg-canvas`, `--strata-bg-surface`, `--strata-bg-elevated`, `--strata-bg-recessed`, `--strata-bg-hover`, `--strata-border-hairline`, `--strata-border-strong`, and the text ladder (`strong`, `default`, `muted`). Accounts for `>= 90%` of rendered pixels.
- **`L2` System (Chromatic Action & State):** `--strata-accent-*`, `--strata-focus-ring`, and `--strata-status-*`. Reserved strictly for primary CTAs, active mode indicators, selected rows, focus halos, and live sync/vault states.
- **`L3` Campaign / Release Callouts:** None permanently defined in Strata. Any future release banner must isolate tokens under a scoped selector and expire with its release branch; never leak into explorer trees or forms.
- **`L4` Content Imagery & Provider Icons:** Cloud provider brand glyphs (`Google Drive`, `OneDrive`, `Dropbox`, `S3`, `Nextcloud`) keep subtle `16px` recognizable marks inside onboarding and sidebar headers only; they are never added to `--strata-*` surface/chrome tokens.

---

## 2.5. Dark Mode System

Dark mode (`[data-mode="dark"]`, `color-scheme: dark`) is the **default desktop polarity** for Strata. User choice persists in `localStorage.strata_theme_mode` (`"dark" | "light" | "system"`), falling back to OS `prefers-color-scheme`.

### Light-to-Dark Token Mapping

| CSS Variable | Light (`[data-mode="light"]`) | Dark (`[data-mode="dark"]`) | Dark Contrast / Role |
| :--- | :--- | :--- | :--- |
| `--strata-bg-canvas` | `#FAFAFA` | `#0C0D0F` | Deep graphite base frame |
| `--strata-bg-surface` | `#FFFFFF` | `#141619` | Primary workspace panes |
| `--strata-bg-elevated` | `#FFFFFF` | `#1B1E23` | Modals, command palette, popovers |
| `--strata-bg-recessed` | `#F3F4F6` | `#090A0C` | Log stream, meter track, path chips |
| `--strata-bg-hover` | `#ECEEF2` | `#1F2329` | Row and button hover surface |
| `--strata-border-hairline` | `#E2E4E9` | `#252932` | `1px` crisp structural divider |
| `--strata-border-strong` | `#717680` | `#6B7280` | `3.86:1` on `#141619` (`>= 3.0:1`) |
| `--strata-text-strong` | `#111315` | `#F3F4F6` | `16.32:1` on `#141619` (AAA) |
| `--strata-text-default` | `#272A30` | `#D1D5DB` | `12.23:1` on `#141619` (AAA) |
| `--strata-text-muted` | `#525866` | `#9CA3AF` | `6.97:1` on `#141619` (AA/AAA) |
| `--strata-accent-primary` | `#B45309` | `#F59E0B` | Luminous Amber fill; `#0C0D0F` ink = `9.45:1` |
| `--strata-accent-hover` | `#92400E` | `#FBBF24` | `#0C0D0F` ink = `11.6:1` |
| `--strata-accent-indicator` | `#D97706` | `#F59E0B` | Active LED/mode indicator |
| `--strata-accent-text` | `#92400E` | `#FBBF24` | `10.8:1` on `#141619` (AAA) |
| `--strata-accent-subtle` | `#FEF3C7` | `rgba(245, 158, 11, 0.14)` | Selected row/pill tint |
| `--strata-focus-ring` | `#B45309` | `#F59E0B` | High-visibility focus ring |
| `--strata-on-accent` | `#FFFFFF` | `#0C0D0F` | Ink inside primary amber CTA |
| `--strata-status-success` | `#047857` | `#34D399` | On `#141619`; wash `rgba(52, 211, 153, 0.14)` |
| `--strata-status-warning` | `#B45309` | `#FBBF24` | On `#141619`; wash `rgba(251, 191, 36, 0.14)` |
| `--strata-status-danger` | `#B91C1C` | `#F87171` | On `#141619`; wash `rgba(248, 113, 113, 0.14)` |
| `--strata-status-info` | `#0369A1` | `#38BDF8` | On `#141619`; wash `rgba(56, 189, 248, 0.14)` |
| `--strata-shadow-elevated` | `0 12px 32px rgba(17, 19, 21, 0.12), 0 2px 6px rgba(17, 19, 21, 0.06)` | `0 16px 40px rgba(0, 0, 0, 0.55), 0 0 0 1px #252932` | Deep ambient + crisp edge ring |

### Dark Surface Elevation Stack

1. **Level 0 (Recessed Well):** `#090A0C` -- transfer log stream, meter track grooves, crypt key input wells.
2. **Level 1 (Canvas Base):** `#0C0D0F` -- outer window backdrop, top header gutter.
3. **Level 2 (Primary Surface):** `#141619` -- sidebar, folder explorer pane, inspector drawer.
4. **Level 3 (Elevated Overlay):** `#1B1E23` -- `CommandPalette`, `ConflictModal`, `OnboardingWizard`, context menus.

---

## 3. Typography Rules

All fonts are **100% self-hosted** via `@fontsource-variable/inter` and `@fontsource-variable/jetbrains-mono` (zero external font CDN requests).

- **UI Sans Stack (`--strata-font-sans`):** `"Inter Variable", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
- **Monospace Stack (`--strata-font-mono`):** `"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`

| Role | Size | Line-Height | Weight | Tracking | Font Stack / Feature |
| :--- | :--- | :--- | :--- | :--- | :--- |
| View Title (`H1`) | `20px` (`1.25rem`) | `28px` (`1.4`) | `600` | `-0.02em` | Sans |
| Section Heading (`H2`) | `16px` (`1rem`) | `24px` (`1.5`) | `600` | `-0.015em` | Sans |
| Panel / Card Heading (`H3`) | `13px` (`0.8125rem`) | `18px` (`1.38`) | `600` | `-0.005em` | Sans |
| Body / Control Label | `13px` (`0.8125rem`) | `18px` (`1.38`) | `400` / `500` | `0em` | Sans |
| Tree Row Label | `12.5px` (`0.78125rem`) | `28px` (row box) | `400` (`500` dir) | `0em` | Sans, `min-w-0 truncate` |
| Inspector Field Label | `11.5px` (`0.71875rem`) | `16px` (`1.39`) | `500` | `+0.01em` | Sans, `--strata-text-muted` |
| Micro Meta / Badge | `11px` (`0.6875rem`) | `14px` (`1.27`) | `500` | `+0.02em` | Mono or Sans |
| Numeric Telemetry / Paths | `12px` (`0.75rem`) | `18px` (`1.5`) | `400` / `500` | `0em` | Mono, `tabular-nums` |
| Code / Filter Badge | `11px` (`0.6875rem`) | `16px` (`1.45`) | `500` | `+0.01em` | Mono, `tabular-nums` |

**Numeric & Wrapping Rules:**
- Apply `font-variant-numeric: tabular-nums` to all byte sizes, speeds (`MB/s`), percentages, progress counters, timestamps, and quota labels.
- Single-line file paths and remote names apply `min-w-0 truncate` with full value tooltip on hover or focus.

---

## 4. Component Stylings

Native desktop primitives render via Blood `pkg/ui`, `pkg/ui.app`, `pkg/ui.tokens`, `pkg/motion`, and `pkg/image` (Vulkan via `wgpu-native` on Linux, D3D12 on Windows).

| Component | Height / Dimensions | Radius | Border / Surface | Typography / Details |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Button** | `32px` desktop (`44px` coarse) | `6px` | `none`; fill `--strata-accent-primary`, hover `--strata-accent-hover` | `13px` `500`, ink `--strata-on-accent`, `0 12px` padding |
| **Secondary Button** | `32px` desktop (`44px` coarse) | `6px` | `1px solid var(--strata-border-strong)`, fill `--strata-bg-surface`, hover `--strata-bg-hover` | `13px` `500`, ink `--strata-text-strong` |
| **Danger Button** | `32px` desktop (`44px` coarse) | `6px` | `1px solid var(--strata-status-danger)`, ink `--strata-status-danger` (solid fill only inside Tier-2 confirmation modal) | `13px` `500` |
| **Ghost / Icon Button** | `28px x 28px` (`44px` coarse) | `6px` | transparent default, hover `--strata-bg-hover` | `16px` icon, mandatory `aria-label` |
| **Text / Secret Input** | `32px` height | `6px` | `1px solid var(--strata-border-strong)`, fill `--strata-bg-recessed` | `13px` sans (`12px` mono for paths/keys), `2px` `--strata-focus-ring` |
| **3-Mode Segmented Switch** | `32px` outer height (`26px` segment) | `6px` outer / `4px` thumb | track `--strata-bg-recessed`, `1px solid var(--strata-border-hairline)`; active thumb `--strata-bg-elevated` + `1px solid var(--strata-border-strong)` | `Stream \| Hybrid \| Mirror` with `14px` icon + `12px` `500` label; active indicator dot `--strata-accent-indicator` |
| **Explorer Tree Row** (virtualized `pkg/ui` tree) | `28px` fixed height | `4px` hover/select | selected fill `--strata-accent-subtle` with `2px` left bar `--strata-accent-indicator` | Tri-state checkbox (`14px`), expand chevron (`14px`), `16px` icon, `12.5px` label, offline pin pill, right-aligned `tabular-nums` size |
| **Split Resize Handle** (native `pkg/ui` split handle) | `1px` visual (`5px` hitbox) | `0px` | hairline `--strata-border-hairline`; hover/drag `--strata-accent-indicator` | `cursor: col-resize` / `row-resize`, keyboard `ArrowLeft`/`ArrowRight` adjustable |
| **VFS Cache Meter Bar** | `6px` track height | `999px` | track `--strata-bg-recessed`; fill `--strata-accent-primary` (`>= 85%` switches to `--strata-status-warning`, `>= 98%` `--strata-status-danger`) | GPU `transform: scaleX()` from `transform-origin: left` |
| **Status / Vault Badge** | `20px` height | `4px` | `0 6px` padding; semantic tint bg + matching `--strata-status-*` ink | `11px` `500` mono (`CRYPT`, `PINNED`, `STREAM`, `CONFLICT`) |
| **Modal / Dialog** | `460px` confirm, `560px` palette, `680px` conflict diff | `8px` | fill `--strata-bg-elevated`, `1px solid var(--strata-border-hairline)`, `--strata-shadow-elevated` | Backdrop `rgba(9, 10, 12, 0.56)` |

---

## 5. Layout Principles

- **Spacing Base Unit:** `4px` grid (`4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`).
- **Desktop Window Dimensions:** Default `1320px x 840px`; enforced minimum `1024px x 680px` (enforced in `strata_ui`).
- **Edge-to-Edge Shell:** `0px` outer window padding; persistent `1px` hairlines separate fixed and resizable panes.
- **Pane Defaults:** Top Header `48px`, Left Sidebar `260px` (`220px–340px` resizable), Main Explorer flexible (`min 520px`), Right Inspector Drawer `320px` (`280px–420px` resizable; sheet overlay below `1180px`), Bottom Transfer Drawer `36px` collapsed / `220px` expanded (`140px–360px` resizable).
- **System Tray Popover:** Compact `320px x 380px` quick-status surface displaying active remote health, current speed, pause/resume toggle, and "Open Strata" action.
- **Border Radius Scale:** `--strata-radius-xs: 4px` (badges, tree selection, switch thumb), `--strata-radius-control: 6px` (buttons, inputs, segmented switch), `--strata-radius-panel: 8px` (modals, popovers, drawers), `--strata-radius-full: 999px` (meter bars, LED status dots).

---

## 6. Depth & Elevation

Strata favors flat `1px` hairline stratification over diffuse shadows inside the persistent workspace shell. Shadows are reserved exclusively for floating overlays (`Modal`, `Popover`, `Toast`, `Tray`).

| Layer | `z-index` | Purpose | Surface & Hairline | Shadow |
| :--- | :--- | :--- | :--- | :--- |
| `base` | `0` | Window canvas, folder tree rows, meter tracks | `--strata-bg-canvas` / `--strata-bg-surface` | `none` |
| `sticky` | `10` | Explorer column headers, sticky section titles | `--strata-bg-surface` + `border-bottom: 1px solid var(--strata-border-hairline)` | `none` |
| `navigation` | `20` | Top header (`48px`), left sidebar (`260px`) | `--strata-bg-surface` + `1px` hairline divider | `none` |
| `drawer` | `30` | Overlay `InspectorDrawer` (`< 1180px`), expanded `TransferHub` | `--strata-bg-surface` + `1px` hairline divider | `--strata-shadow-elevated` (overlay mode only) |
| `modal` | `40` | `CommandPalette`, `ConflictModal`, `OnboardingWizard`, Tier-2 confirmations | `--strata-bg-elevated` + `1px` hairline | `--strata-shadow-elevated` |
| `popover` | `50` | Context menus, dropdown selects, filter menus | `--strata-bg-elevated` + `1px` hairline | `--strata-shadow-elevated` |
| `toast` | `60` | Transient status & undo toasts (`4000ms` auto-dismiss) | `--strata-bg-elevated` + `1px solid var(--strata-border-strong)` | `--strata-shadow-elevated` |
| `tooltip` | `70` | Truncated path & keyboard shortcut hints | `--strata-bg-elevated` + `1px solid var(--strata-border-strong)` | `none` |

*(Synchronized 1:1 with `z_index_scale` in `UX.md`.)*

---

## 6.5. Motion System

Anchored to **Craft Dial `MOTION 2`**: crisp, damped utility transitions with zero bounce, zero idle looping animations (except subtle `opacity` pulse during active sync if reduced motion is off), and GPU-composited properties only (`transform`, `opacity`).

| Token | Value | Use Case |
| :--- | :--- | :--- |
| `--strata-dur-instant` | `80ms` | Hover fills, button press feedback (`scale(0.98)`), checkbox ticks |
| `--strata-dur-fast` | `140ms` | Segmented switch thumb slide, dropdown/popover enter/exit, focus ring fade |
| `--strata-dur-base` | `200ms` | `InspectorDrawer` slide, `TransferHub` expand/collapse, modal fade+scale (`0.98 -> 1`) |
| `--strata-dur-slow` | `320ms` | VFS cache meter `scaleX` interpolation on quota updates |
| `--strata-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Default decelerating entrance/transition curve |

**Reduced Motion Contract:**
- Both `@media (prefers-reduced-motion: reduce)` and manual `[data-motion="reduced"]` collapse all durations to `0.01ms`, disable transform transitions, and replace shimmer skeletons with static `--strata-bg-recessed` plates.

---

## 7. Content & Voice

- **Tone:** Terse, deterministic, technical desktop copy written in sentence case. Zero marketing superlatives, zero emojis in production chrome, zero em-dashes.
- **CTA Formula:** Verb-first, 2–3 words (`Mount Drive`, `Pin Offline`, `Unlock Vault`, `Add Remote`, `Purge Cache`, `Keep Local`).
- **Empty & Error Copy Formula:** State fact + exact corrective action (`"No cloud remotes connected. Add a provider to mount or mirror files."`, `"FUSE3 driver missing. Install fuse3 and click Retry."`).
- **Null / Unknown Telemetry:** Display a single ASCII hyphen `-` (never `null`, `undefined`, or `N/A`).
- **Units & Formatting:** Binary IEC units (`MiB`, `GiB`, `TiB`) for disk/cache quotas and transfer speeds (`MiB/s`) with `1` decimal place in monospace `tabular-nums`.

---

## 8. Do's and Don'ts

### Do

- Reference semantic `--strata-*` CSS custom properties for every surface, text, border, accent, and status style.
- Use `font-variant-numeric: tabular-nums` and `JetBrains Mono Variable` on all sizes, speeds, paths, and quota readouts.
- Preserve `>= 4.5:1` contrast for all body/muted text and `>= 3.0:1` for strong borders, indicators, and focus rings in both light and dark modes.
- Bundle `@fontsource-variable/inter` and `@fontsource-variable/jetbrains-mono` locally with zero external network calls.
- Provide `aria-label` on icon-only controls and honor `prefers-reduced-motion: reduce`.

### Don't

- Never hardcode raw hex color literals inside `packages/strata_ui/` layout code outside `packages/strata_core/src/tokens.blood`.
- Never scatter raw `#hex`, `rgb()`, `hsl()`, or `oklch()` literals outside `src/styles/tokens.css` (enforced by Phase C `verify-theme-tokens.mjs`).
- Never use `<Sparkles />`, magic-wand icons, glowing neon borders, or purple/cyan gradient hero backdrops.
- Never animate `width`, `height`, `top`, `left`, or `box-shadow` on telemetry bars or split panels; use `transform: scaleX()` / `translateX()` and `opacity`.
- Never load Google Fonts, CDN scripts, or unverified external images inside the desktop webview.

---

## 9. Accessibility Contract

- **Contrast Floor (WCAG 2.1 AA):** Normal text `>= 4.5:1`, large text (`>= 18px` bold / `>= 24px`) and UI boundaries/indicators `>= 3.0:1` verified in both `[data-mode="light"]` and `[data-mode="dark"]`.
- **Keyboard Focus Visibility:** `:focus-visible` renders a `2px solid var(--strata-focus-ring)` outline with `2px` offset; never remove outlines globally without replacement.
- **ARIA Semantics:**
  - `FolderTree`: WAI-ARIA `role="tree"`, `role="treeitem"`, `aria-expanded`, `aria-selected`, `aria-checked` (`true`/`false`/`mixed`).
  - `ModeSwitcher`: `role="radiogroup"` with `role="radio"` and `aria-checked`.
  - Modals/Palettes: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, focus trap, and focus restoration to triggering element on `Esc`.
  - Live transfer status: polite `aria-live="polite"` region throttled to meaningful state transitions (started, paused, completed, conflicted).
- **Non-Color State Signifiers:** Every sync status combines color with a distinct icon shape and text label/tooltip (`Synced`, `Streaming`, `Pinned`, `Syncing`, `Conflict`, `Error`).

---

## 10. Responsive Behavior

| Window Width | Layout Behavior | Control Sizing |
| :--- | :--- | :--- |
| `>= 1180px` (`desktop_min`) | Full 3-column split cockpit (`Sidebar 260px` + `Explorer flex >= 520px` + `Inspector 320px`) | `32px` standard buttons, `28px` tree rows |
| `1024px–1179px` | `InspectorDrawer` collapses automatically into slide-over sheet (`z-index: 30`) toggled from header; `Sidebar 260px` + `Explorer >= 764px` | `32px` buttons, `28px` tree rows |
| `<= 1023px` (narrow fallback / split screen) | `Sidebar` collapses into drawer (`z-index: 30`), single-column Explorer stays usable without horizontal scroll | `32px` fine pointer / `44x44px` coarse pointer |
| `2560px+` (4K / Ultrawide) | Edge-to-edge flexible Explorer with `tabular-nums` right-aligned metadata columns (`max-w` constrained on `SystemSettings` forms to `720px`) | Standard `1x` desktop scale |

**Coarse Pointer Adaptation (`@media (pointer: coarse)`):** Expand interactive buttons, tree rows, and checkboxes to minimum `44x44px` touch target areas with `>= 8px` adjacent gap.

---

## 11. State Matrix

| State | Visual Token / Treatment |
| :--- | :--- |
| **Default** | Surface `--strata-bg-surface`, text `--strata-text-default`, border `--strata-border-hairline` (controls `--strata-border-strong`) |
| **Hover** | Surface shifts to `--strata-bg-hover` (`80ms`); primary CTA shifts to `--strata-accent-hover` |
| **Active / Pressed** | `transform: scale(0.98)` (`80ms`); selected tree rows keep `--strata-accent-subtle` + `2px` `--strata-accent-indicator` left rail |
| **Focus (`:focus-visible`)** | `2px solid var(--strata-focus-ring)` with `2px` outline offset |
| **Disabled** | `opacity: 0.45`, `cursor: not-allowed`, hover suppressed, explanatory tooltip on prerequisites |
| **Loading (Skeleton)** | Static `--strata-bg-recessed` geometry bars matching target row height (`28px`); subtle `opacity` pulse only when motion is enabled |
| **Empty** | Centered `20px` outline icon (`--strata-text-muted`), 1-sentence reason, single primary CTA button (`32px`) |
| **Conflict / Error** | Left `3px` rail or border `--strata-status-danger`, soft danger wash, persistent inline error text + `Retry` / `Resolve Conflict` button |

---

## 12. Iconography

- **Library:** Crisp vector icons derived from `assets/brand/` and unified stroke primitives in `strata_ui` (`pkg/ui`).
- **Stroke & Optical Grid:** `strokeWidth={1.5}` uniformly across all icons; `14px` inside dense tree chevrons/badges, `16px` standard toolbar/row icons, `20px` empty-state and modal header glyphs.
- **Accessibility:** Decorative icons paired with text labels receive `aria-hidden="true"`. Icon-only controls require an explicit `aria-label` describing the verb action.
- **Brand Glyph:** Geometric stacked-strata mark (3 crisp horizontal/isometric beveled planes, `#B45309`/`#F59E0B` accent seam) sourced via `higgsfield-desktop-assets` / `assets/manifest.json`.

---

## 13. Agent Prompt Guide

Follow the **3-Stage UI Gate** when building or refactoring `packages/strata_ui/` components:

1. **Stage 1 -- Local Inventory:** Check existing `src/components/`, `src/styles/tokens.css`, and `coss ui` primitives before authoring new wrappers.
2. **Stage 2 -- Scoped Pattern Lookup:** Use native `pkg/ui` virtualized rows for `FolderTree`, native split handles for panes, and unified `pkg/ui` controls for dialogs, menus, and segmented switches (`<= 1` signature interaction per section).
3. **Stage 3 -- Strict Theme Normalization:** Map every color, font, radius, z-index, and motion value strictly to `strata_core.tokens` (`Palette.dark()` / `Palette.light()`) and `pkg/ui.tokens`; zero raw `#hex` literals in UI layout code.

### Quick Token Cheat-Sheet

- Dark canvas `#0C0D0F` | surface `#141619` | elevated `#1B1E23` | hairline `#252932` | accent `#F59E0B` (ink `#0C0D0F`)
- Light canvas `#FAFAFA` | surface `#FFFFFF` | elevated `#FFFFFF` | hairline `#E2E4E9` | accent `#B45309` (ink `#FFFFFF`)
- Radii: `4px` badge / `6px` control / `8px` panel | Row height: `28px` | Header: `48px` | Sidebar: `260px` | Inspector: `320px`

### Pre-Merge Verification Checklist

- [ ] `./ssn verify-all` and `./ssn ui-verify` exit `0`.
- [ ] `verify-theme-tokens.mjs` (added in Phase C) passes with `0` raw hex/palette leaks.
- [ ] `ssn-visual-audit` confirms WCAG AA contrast in both `[data-mode="dark"]` and `[data-mode="light"]` at `1320x840` and `1024x680`.

---

## 14. Pattern Compositions

1. **3-Column Resizable Explorer Cockpit:** `48px` Header (`ModeSwitcher`, global search trigger `Ctrl+K`, theme toggle) -> Left `260px` `Sidebar` (remotes, storage usage meters, engine status pill) + Flexible virtualized `FolderTree` + Right `320px` `InspectorDrawer` (mirror direction, `.strataignore`, VFS profile, `SVLT1` vault toggle).
2. **Bottom Live Transfer Drawer:** Collapsed `36px` status strip (`Active count`, live speed `tabular-nums`, mini `scaleX` progress bar, pause/resume toggle); expands smoothly (`200ms`) to `220px` tabbed console (`Transfers`, `Activity Log`, `Conflicts`).
3. **Side-by-Side Conflict Diff Modal (`680px`):** Two equal columns (`Local Version` vs. `Cloud Version`) showing size, modified timestamp (`tabular-nums`), SHA hash prefix, and 3 explicit resolution buttons (`Keep Local`, `Keep Cloud`, `Keep Both`).
4. **1-Click `SVLT1` Vault Wizard (`520px`):** Focused 2-step flow: Step 1 selects backing remote folder; Step 2 enters vault passphrase (wrapped in `std.crypto.Secret` and wiped via `std.mem.volatile_zero` on close/submit) and displays recovery warning.
5. **System Tray Popover (`320x380px`):** Live daemon indicator, per-remote quick status rows (`<= 4` visible before scroll), `Pause All` toggle, and `Open Strata` primary button.

---

## 15. Platform Adaptations

| Aspect | Linux (`Wayland` / `X11`) | Windows 10/11 (`WebView2`) |
| :--- | :--- | :--- |
| **Virtual Mount Display** | `~/Cloud/<Remote>` FUSE3 path badge (`fusermount3` health indicator) | Drive-letter selector (`Z:\`, `X:\`, `Y:\`) or NTFS folder mount via `WinFsp` |
| **Keyring Security Badge** | `SecretService` (`org.freedesktop.secrets`) | `Credential Manager / DPAPI` |
| **Primary Shortcuts** | `Ctrl+K` Command Palette, `Ctrl+1..3` Mode Switch, `Ctrl+Q` Quit | `Ctrl+K` Command Palette, `Ctrl+1..3` Mode Switch, `Ctrl+Q` Quit |
| **Window Controls** | Native CSD/SSD per desktop environment | Native Windows 11 rounded caption/border |
| **Tray Behavior** | AppIndicator / StatusNotifierItem | Windows Notification Area icon + tray flyout |

---

## 16. Internationalization Notes

- **Horizontal Headroom:** Design buttons, segmented switches, inspector labels, and tab headers for `+35%` string expansion (German, French, Spanish) without wrapping or truncating primary verbs.
- **Numeric & Date Formatting:** Use `Intl.NumberFormat` and `Intl.DateTimeFormat` with explicit `tabular-nums` column widths so decimal separators (`,` vs. `.`) never jitter during live transfers.
- **Path Safety:** Preserve literal UTF-8 filenames and support both POSIX `/` and Windows `\` separators without altering path casing inside tooltips or inspector readouts.

---

## 17. Design Tokens Dictionary

Canonical design token dictionary mirroring `packages/strata_core/src/tokens.blood` (`Palette.dark()` and `Palette.light()`):

```css
:root,
[data-mode="light"] {
  color-scheme: light;
  --strata-font-sans: "Inter Variable", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --strata-font-mono: "JetBrains Mono Variable", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  --strata-bg-canvas: #fafafa;
  --strata-bg-surface: #ffffff;
  --strata-bg-elevated: #ffffff;
  --strata-bg-recessed: #f3f4f6;
  --strata-bg-hover: #eceef2;
  --strata-border-hairline: #e2e4e9;
  --strata-border-strong: #717680;
  --strata-text-strong: #111315;
  --strata-text-default: #272a30;
  --strata-text-muted: #525866;

  --strata-accent-primary: #b45309;
  --strata-accent-hover: #92400e;
  --strata-accent-indicator: #d97706;
  --strata-accent-text: #92400e;
  --strata-accent-subtle: #fef3c7;
  --strata-focus-ring: #b45309;
  --strata-on-accent: #ffffff;

  --strata-status-success: #047857;
  --strata-status-success-bg: #ecfdf5;
  --strata-status-warning: #b45309;
  --strata-status-warning-bg: #fffbeb;
  --strata-status-danger: #b91c1c;
  --strata-status-danger-bg: #fef2f2;
  --strata-status-info: #0369a1;
  --strata-status-info-bg: #f0f9ff;

  --strata-shadow-elevated: 0 12px 32px rgba(17, 19, 21, 0.12), 0 2px 6px rgba(17, 19, 21, 0.06);
  --strata-backdrop: rgba(9, 10, 12, 0.48);

  --strata-radius-xs: 4px;
  --strata-radius-control: 6px;
  --strata-radius-panel: 8px;
  --strata-radius-full: 999px;

  --strata-dur-instant: 80ms;
  --strata-dur-fast: 140ms;
  --strata-dur-base: 200ms;
  --strata-dur-slow: 320ms;
  --strata-ease-out: cubic-bezier(0.22, 1, 0.36, 1);

  --strata-z-base: 0;
  --strata-z-sticky: 10;
  --strata-z-navigation: 20;
  --strata-z-drawer: 30;
  --strata-z-modal: 40;
  --strata-z-popover: 50;
  --strata-z-toast: 60;
  --strata-z-tooltip: 70;
}

[data-mode="dark"] {
  color-scheme: dark;
  --strata-bg-canvas: #0c0d0f;
  --strata-bg-surface: #141619;
  --strata-bg-elevated: #1b1e23;
  --strata-bg-recessed: #090a0c;
  --strata-bg-hover: #1f2329;
  --strata-border-hairline: #252932;
  --strata-border-strong: #6b7280;
  --strata-text-strong: #f3f4f6;
  --strata-text-default: #d1d5db;
  --strata-text-muted: #9ca3af;

  --strata-accent-primary: #f59e0b;
  --strata-accent-hover: #fbbf24;
  --strata-accent-indicator: #f59e0b;
  --strata-accent-text: #fbbf24;
  --strata-accent-subtle: rgba(245, 158, 11, 0.14);
  --strata-focus-ring: #f59e0b;
  --strata-on-accent: #0c0d0f;

  --strata-status-success: #34d399;
  --strata-status-success-bg: rgba(52, 211, 153, 0.14);
  --strata-status-warning: #fbbf24;
  --strata-status-warning-bg: rgba(251, 191, 36, 0.14);
  --strata-status-danger: #f87171;
  --strata-status-danger-bg: rgba(248, 113, 113, 0.14);
  --strata-status-info: #38bdf8;
  --strata-status-info-bg: rgba(56, 189, 248, 0.14);

  --strata-shadow-elevated: 0 16px 40px rgba(0, 0, 0, 0.55), 0 0 0 1px #252932;
  --strata-backdrop: rgba(0, 0, 0, 0.64);
}

@media (prefers-reduced-motion: reduce) {
  :root,
  [data-mode="light"],
  [data-mode="dark"] {
    --strata-dur-instant: 0.01ms;
    --strata-dur-fast: 0.01ms;
    --strata-dur-base: 0.01ms;
    --strata-dur-slow: 0.01ms;
  }
}

[data-motion="reduced"] {
  --strata-dur-instant: 0.01ms;
  --strata-dur-fast: 0.01ms;
  --strata-dur-base: 0.01ms;
  --strata-dur-slow: 0.01ms;
}

@theme inline {
  --font-sans: var(--strata-font-sans);
  --font-mono: var(--strata-font-mono);

  --color-canvas: var(--strata-bg-canvas);
  --color-surface: var(--strata-bg-surface);
  --color-elevated: var(--strata-bg-elevated);
  --color-recessed: var(--strata-bg-recessed);
  --color-hover: var(--strata-bg-hover);
  --color-hairline: var(--strata-border-hairline);
  --color-border-strong: var(--strata-border-strong);

  --color-ink-strong: var(--strata-text-strong);
  --color-ink-default: var(--strata-text-default);
  --color-ink-muted: var(--strata-text-muted);

  --color-accent: var(--strata-accent-primary);
  --color-accent-hover: var(--strata-accent-hover);
  --color-accent-indicator: var(--strata-accent-indicator);
  --color-accent-text: var(--strata-accent-text);
  --color-accent-subtle: var(--strata-accent-subtle);
  --color-on-accent: var(--strata-on-accent);
  --color-focus-ring: var(--strata-focus-ring);

  --color-success: var(--strata-status-success);
  --color-success-bg: var(--strata-status-success-bg);
  --color-warning: var(--strata-status-warning);
  --color-warning-bg: var(--strata-status-warning-bg);
  --color-danger: var(--strata-status-danger);
  --color-danger-bg: var(--strata-status-danger-bg);
  --color-info: var(--strata-status-info);
  --color-info-bg: var(--strata-status-info-bg);

  --radius-xs: var(--strata-radius-xs);
  --radius-control: var(--strata-radius-control);
  --radius-panel: var(--strata-radius-panel);
}
```
