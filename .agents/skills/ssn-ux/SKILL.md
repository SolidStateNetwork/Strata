---
name: ssn-ux
description: "Author and validate 12-section UX.md v1 structural UI/UX specifications covering app shells, page archetypes, route graphs, 4-state view matrices, layout primitives, and responsive breakpoint reflow."
license: MIT
---

# SSN UX (`UX.md` v1)

Define application structure, navigation, states, and layout mechanics in `UX.md` before building `strata_ui` views. Visual tokens (colors, typography, radii, elevation) live in `DESIGN.md` (`ssn-design`); motion timing lives in `ssn-motion`.

## When to Use

- Designing or updating desktop routes, shell panes, overlays, or interaction choreography before editing `packages/strata_ui/`.
- Reviewing `strata_ui` to surface missing view states, keyboard shortcuts, or window-resize reflow rules.
- Validating `UX.md` offline with `./ssn verify` (backed by `ssn_common.validate_ux_document`).

## Frontmatter Contract

Start `UX.md` with strict YAML frontmatter (no duplicate keys, no block scalars, quote strings containing `: `):

```yaml
---
spec_version: "1.0"
project: "Strata"
platform_profile: "desktop-app"
archetype: "developer-tool"
token_source: "DESIGN.md"
scroll_owner: "inner-canvas"
---
```

## 12 Required Sections (`## 0.`..`## 11.` or `## 1.`..`## 12.`)

Keep all 12 numbered H2 sections in strictly ascending order with zero duplicates:

1. `## 0. Product & Domain Topology`
2. `## 1. Spatial Architecture & App Shell`
3. `## 2. Scroll, Viewport & Z-Index Contract`
4. `## 3. Core Page Archetypes (Blueprints)`
5. `## 4. Navigation, Route Graph & URL Persistence`
6. `## 5. Overlay & Feedback Decision Matrix`
7. `## 6. Mandatory View States (4-State Matrix)`
8. `## 7. Mutation, Form & Permission Ergonomics`
9. `## 8. Real-Data Stress, Density & Truncation`
10. `## 9. Responsive Reflow & Input Choreography`
11. `## 10. Mandatory Layout Primitives (Code Contract)`
12. `## 11. Project Do's, Don'ts & Agent Prompt Guide`

Inside `## 3.`, `## 4.`, and `## 6.`, write `or` / `&` instead of standalone ` / ` separators so the strict `ux_validator` reports 0 errors and 0 warnings.

## 4-State View Matrix Contract

Keep section `## 6.` structured as a Markdown table covering all four runtime states on every view:

| Route | `loading` | `empty` | `error` | `populated` |
| :--- | :--- | :--- | :--- | :--- |
| `files` | Skeleton rows matching `28px` height | Clear guidance & primary connect action | Redacted inline alert & retry trigger | Tree view with sync badges & pin toggles |
| `activity` | Shimmer transfer rows | Idle status message | Error banner preserving filter bar | Live transfer list & event log |

## Offline Validation

Run the Pure Blood governance validator from the repository root:

```bash
./ssn verify
./ssn ui-verify
```

`ssn_common.validate_ux_document` checks strict YAML frontmatter, all 12 ordered numbered H2 sections, and the `## 6.` 4-state Markdown table covering `loading`, `empty`, `error`, and `populated`.
