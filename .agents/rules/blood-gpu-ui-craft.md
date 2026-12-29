---
name: blood-gpu-ui-craft
description: "Native Pure Blood pkg/ui GPU desktop UI craft, dual-theme token parity, motion, and accessibility rules for strata_ui and ssn_ui_audit."
paths:
  - "packages/strata_ui/**"
  - "packages/ssn_ui_audit/**"
---

# Blood GPU UI Craft Rules (`packages/strata_ui/**`, `packages/ssn_ui_audit/**`)

Follow these rules when editing the native GPU cockpit (`strata_ui`) or the visual/token auditor (`ssn_ui_audit`). Pair with [`DESIGN.md`](../../DESIGN.md) (`v2`) and [`UX.md`](../../UX.md) (`v1`).

## 1. Native `pkg/ui` Rendering (Zero Webview)

- Render strictly through Blood `pkg/ui`, `pkg/ui.app`, `pkg/ui.tokens`, `pkg/motion`, and `pkg/image` (Vulkan via `wgpu-native` on Linux, D3D12 on Windows).
- Never introduce embedded browsers, HTML/CSS runtimes, external font CDNs, or network fetches for visual assets.
- Use bundled fonts and locally packaged assets under `assets/` only.

## 2. Single Source of Truth for Dual-Theme Tokens

- Read every color, contrast check, and theme polarity value from `strata_core.tokens` (`Palette.dark()`, `Palette.light()`, `Palette.for_polarity`).
- Never hardcode raw hex literals inside layout or widget code outside `packages/strata_core/src/tokens.blood`.
- Maintain strict **Obsidian Dark** (`#0C0D0F` canvas, `#141619` surface, `#F59E0B` amber accent) and **Paper Light** (`#FAFAFA` canvas, `#FFFFFF` surface, `#B45309` tempered copper accent) parity matching `DESIGN.md` v2.
- Enforce WCAG 2.1 AA contrast (`meets_aa_text` >= `4.5:1` for text, `meets_aa_ui` >= `3.0:1` for controls and focus indicators).

## 3. Layout, Density & 4-State Discipline

- Implement the 3-column desktop cockpit from `UX.md` (`Sidebar`, `Main Explorer`, `Inspector Drawer`) plus collapsible `Transfer & Activity Hub`.
- Support all 4 canonical routes: `files`, `activity`, `onboarding`, and `settings`.
- Represent all 4 view states explicitly on every data-backed region: **loading**, **empty**, **error**, and **populated** (never blank screens or silent failures).
- Display byte sizes with IEC binary units (`strata_core.format_bytes`) and ETAs with `strata_core.format_eta`.
- Support keyboard navigation (`Tab`, arrow keys, `Space`, `Enter`, `Escape`, `Ctrl+K`) and visible focus rings on every interactive control.

## 4. Secret Hygiene & Motion Restraint

- Never store or echo passphrases, OAuth tokens, or unredacted provider URLs in UI state, titles, or tooltips. Pass error strings through `strata_core.redact_secrets`.
- Respect `MotionPref` (`system`, `reduced`, `full`) via `pkg/motion` damped springs so users sensitive to motion see instant or opacity-only transitions.

## 5. Verification Before Done

- Keep every `.blood` file `<= 300` lines.
- Run `./ssn check`, `./ssn lint`, `./ssn test`, and `./ssn ui-verify` before opening a pull request.
