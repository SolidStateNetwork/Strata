---
name: ssn-design
description: "Author, extract, and validate 17-section DESIGN.md v2 visual system specifications with L1-L4 color tiers, typography scales, spacing/radius/elevation tokens, and integrated SSN Craft quality rules."
license: MIT
---

# SSN Design (`DESIGN.md` v2)

Create and maintain a measurable, framework-agnostic visual system specification in `DESIGN.md` using the SolidStateNetwork 17-section v2 contract. In Strata, `DESIGN.md` maps directly to `packages/strata_core/src/tokens.blood` and `pkg/ui.tokens` for native GPU rendering. Pair this skill with `ssn-ux` for structural routes and view states, `ssn-motion` for damped spring tokens, and `ssn-visual-audit` for token/contrast checks.

## When to Use

- Defining or updating visual tokens in `DESIGN.md` before changing `packages/strata_core/src/tokens.blood` or `packages/strata_ui/`.
- Auditing existing `Palette.dark()` and `Palette.light()` definitions against WCAG 2.1 AA contrast ratios.
- Verifying L1-L4 surface/ink hierarchy and polarity parity.

## Workflow

1. **Read Context First:** Inspect `DESIGN.md`, `UX.md`, and `packages/strata_core/src/tokens.blood`.
2. **Draft All 17 Sections:** Follow [references/design-v2-sections.md](./references/design-v2-sections.md) (`Format: v2`, `## 0.` through `## 17.`, including `## 2.5.` Dark Mode System and `## 6.5.` Motion System).
3. **Define Neutral L1-L4 Tiers Before Accents:** Specify `#0C0D0F` / `#141619` Obsidian Dark and `#FAFAFA` / `#FFFFFF` Paper Light surfaces before Amber (`#F59E0B`) and Tempered Copper (`#B45309`) accents.
4. **Lock Contrast Math:** Every body text pair passes `meets_aa_text` (`>= 4.5:1`); every UI control and focus border passes `meets_aa_ui` (`>= 3.0:1`).
5. **Verify Parity:** Run `./ssn ui-verify` and `./ssn verify` after editing `DESIGN.md` or `tokens.blood`.

## SSN Craft Rules

- **Clarity Over Ornament:** Favor clean hairline borders, tonal L1-L4 luminance steps, and tabular numbers over drop-shadow bloat or neon glows.
- **Zero External CDNs:** Use bundled local fonts and local assets inside `assets/` only.
- **Keyboard & Focus Visibility:** Every interactive control needs a visible high-contrast focus ring.
- **Accessible Sizing:** Respect minimum pointer/touch ergonomics and readable line lengths across desktop window sizes.
- **Concise Comments:** Explain *why* a contrast pair, radius, or z-layer exists instead of restating values.

## Completion Checklist

- [ ] `DESIGN.md` declares `Format: v2` and preserves `## 0.`, `## 2.5.`, `## 6.5.`, `## 13.`, and `## 17.`.
- [ ] L1-L4 surface, ink, border, accent, and semantic tokens match `packages/strata_core/src/tokens.blood`.
- [ ] Obsidian Dark and Paper Light pairs pass WCAG 2.1 AA contrast checks.
- [ ] `./ssn ui-verify` exits `0`.
