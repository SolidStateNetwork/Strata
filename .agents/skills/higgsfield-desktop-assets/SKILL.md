---
name: higgsfield-desktop-assets
description: "Credit-guarded Higgsfield MCP and Nano Banana 3 asset pipeline for Strata desktop application icons, tray glyphs, and layered onboarding or empty-state visuals. Use before generating, editing, or upscaling any visual asset."
license: MIT
invocation: user
---

# Higgsfield & Nano Banana 3 Desktop Asset Pipeline

Use this skill before generating, editing, or upscaling any icon, tray glyph, onboarding illustration, or empty-state visual via Higgsfield MCP. Never spend generation credits without completing Steps 1 and 2 first.

## 1. Visual Brand Anchor (Read `DESIGN.md` First)

Keep every generated asset aligned with Strata's **Tactile Precision Utility** palette in `DESIGN.md`:

- **Light canvas:** `#FAFAFA` | **Light surface:** `#FFFFFF`
- **Dark canvas:** `#0C0D0F` | **Dark surface:** `#141619`
- **Light accent (Tempered Copper):** `#B45309` (indicator `#D97706`)
- **Dark accent (Luminous Amber):** `#F59E0B`
- **Motif:** Stratified geometric layers, brushed anodized aluminum/graphite, crisp precision seams. No generic purple/indigo gradients, no neon glows, no sparkle tropes.

## 2. Mandatory 5-Step Credit-Guarded Sequence

### Step 1: 0-Credit Planning & Shotlist First
Before invoking any Higgsfield tool, prepare a shotlist table in chat covering:
- **Slot name** (e.g., `app-icon-master`, `tray-glyph-light`, `onboarding-strata-layers`)
- **Model** (e.g., Nano Banana 3)
- **Aspect ratio** (`1:1` for icons/tray, `16:9` or `4:3` for onboarding)
- **Format & background** (`PNG`/`WEBP` with transparent background for cutouts, or pure `SVG` for simple geometric glyphs)
- **Initial resolution** (`1K` or `2K` only)
- **Estimated credit cost** per item and total

### Step 2: Explicit User Approval Gate (German)
Present the shotlist and exact credit estimate to the user in **German** and wait for explicit approval before calling any paid generation endpoint. Do not batch unapproved variations.

### Step 3: Low-Res Concepts First (`1K` / `2K`)
Generate initial concept candidates strictly at `1K` or `2K`. Request clean alpha transparency (`Background: Transparent`) for layered cutouts and app icon compositions so they sit cleanly on both `#FAFAFA` and `#0C0D0F`.

### Step 4: Single-Object Nano Banana 3 Edits
When refining an approved direction (e.g., tightening shadow depth, nudging copper bevel hue toward `#D97706`, removing stray reflections), apply targeted **Nano Banana 3 single-object edits** against the winning asset instead of regenerating the full scene.

### Step 5: Upscale Winners, Export Native Icons & Update Manifest
1. Only upscale explicitly approved winners to `4K` (or master icon `1024x1024` PNG).
2. Store source masters under `assets/source/`, brand SVGs under `assets/brand/`, onboarding cutouts under `assets/onboarding/`, and README graphics under `assets/readme/`. Reference packaged graphics via Blood's `pkg/image` inside `packages/strata_ui/`.
3. Record **every** generated/edited asset (including failed or superseded concepts that spent credits) in `assets/manifest.json` and update `totalCreditsSpent` to match the exact sum of all `assets[i].credits`. Current baseline: `totalCreditsSpent: 2.5` (5-slot concept pass executed).

## 3. Clean-Room & Size Rules

- Never commit API keys, Higgsfield tokens, or `.env*` files.
- Optimize bundled raster assets to `.webp` / compressed `.png` (`<= 250 KB` for onboarding visuals) so the native binary package stays lean.
- Validate manifest integrity and asset path completeness with `./ssn verify` and `./ssn ui-verify`.
