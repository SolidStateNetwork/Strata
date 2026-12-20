# Higgsfield & Nano Banana 3 Production Shotlist

> **Status:** `PENDING APPROVAL` (0 credits spent)
> **Total Credits Spent To Date:** `0` (`assets/manifest.json` -> `totalCreditsSpent: 0`)
> **Governance:** Follow `.agents/skills/higgsfield-desktop-assets/SKILL.md` strictly. Do not invoke any paid generation endpoint before explicit written approval from the project lead.

## 1. Visual Brand Anchor (`DESIGN.md` v2)

All concept renders must match Strata's **Tactile Precision Utility** visual system:

- **Dark canvas / surface:** `#0C0D0F` / `#141619`
- **Light canvas / surface:** `#FAFAFA` / `#FFFFFF`
- **Dark accent (Luminous Strata Amber):** `#F59E0B`
- **Light accent (Tempered Strata Copper):** `#B45309` (indicator `#D97706`)
- **Material language:** Matte anodized aluminum, brushed dark graphite, chamfered precision edges, crisp geometric stratification.
- **Negative-prompt anchors:** `no purple neon, no indigo gradients, no violet glow, no sparkle icons, no magic wand tropes, no stock glass orbs, no blurry lens flares, no cluttered background textures, no text or watermarks`.

## 2. Five-Slot Approval Shotlist (Initial Low-Res Concept Pass)

| Slot | Model | Aspect Ratio | Format & Background | Initial Resolution | Target File Path | Est. Credits |
| :--- | :--- | :--- | :--- | :--- | :--- | ---: |
| `app-icon-tactile-master` | Nano Banana 3 | `1:1` | `PNG`, `Background: Transparent` | `1K` (upscale winner to `1024x1024` / `2K`) | `assets/source/app-icon-tactile-master.png` | `12` |
| `mode-stream-drive` | Nano Banana 3 | `4:3` | `PNG` -> `WEBP`, `Background: Transparent` | `1K` | `assets/onboarding/mode-stream-drive.webp` | `10` |
| `mode-hybrid-pin` | Nano Banana 3 | `4:3` | `PNG` -> `WEBP`, `Background: Transparent` | `1K` | `assets/onboarding/mode-hybrid-pin.webp` | `10` |
| `mode-mirror-local` | Nano Banana 3 | `4:3` | `PNG` -> `WEBP`, `Background: Transparent` | `1K` | `assets/onboarding/mode-mirror-local.webp` | `10` |
| `vault-crypt-shield` | Nano Banana 3 | `1:1` | `PNG` -> `WEBP`, `Background: Transparent` | `1K` | `assets/onboarding/vault-crypt-shield.webp` | `10` |
| **Concept Pass Total** | | | | | | **`52`** |

Optional refinement budget (not spent unless requested after concept review):
- Single-object Nano Banana 3 edits: `~4` credits per targeted edit (`0`–`16` credits buffer).
- Final winner upscale (`2K`/`4K` PNG before Tauri icon export / WebP compression): `~8` credits per selected asset.

## 3. Exact Nano Banana 3 Prompts

### 3.1 `app-icon-tactile-master` (`1:1`, Transparent PNG)
- **Prompt:** `Minimalist isometric desktop application icon showing three stacked precision-milled horizontal strata slabs floating with crisp separation: top slab brushed dark graphite aluminum (#272B33) with a thin pale highlight edge, middle slab machined anodized amber copper (#F59E0B to #D97706) with a subtle warm bevel reflection, bottom slab solid matte obsidian slate (#1B1E23) with a tiny copper alignment tick. Industrial product photography lighting, clean soft contact shadow, centered composition, sharp geometric chamfered edges, Background: Transparent. Negative: no purple neon, no indigo gradients, no sparkle icons, no stock glass orbs, no text, no watermark.`

### 3.2 `mode-stream-drive` (`4:3`, Transparent PNG -> WebP)
- **Prompt:** `Minimalist technical isometric illustration of a featherlight virtual cloud drive module made of matte obsidian slate (#141619) and brushed silver-graphite aluminum plates suspended cleanly above an ultra-thin recessed amber copper data seam (#D97706). Represents on-demand zero-disk streaming storage. Clean studio lighting, crisp architectural geometry, zero text labels, Background: Transparent. Negative: no purple neon, no indigo gradients, no cartoon clouds, no sparkle icons, no glass orbs, no watermark.`

### 3.3 `mode-hybrid-pin` (`4:3`, Transparent PNG -> WebP)
- **Prompt:** `Minimalist technical isometric illustration of three stacked translucent-graphite architectural strata plates where the central layer is physically locked downward by a precision machined copper pin (#B45309 to #F59E0B). Represents hybrid smart pinning of selected cloud folders for offline access. Crisp industrial design render, matte textures, sharp shadows, zero text, Background: Transparent. Negative: no purple neon, no indigo gradients, no pushpin emoji style, no sparkle icons, no glass orbs, no watermark.`

### 3.4 `mode-mirror-local` (`4:3`, Transparent PNG -> WebP)
- **Prompt:** `Minimalist technical isometric illustration of two matching precision-machined matte graphite SSD storage blocks (#1B1E23) connected in balanced parallel alignment by a slim anodized amber copper bridge (#F59E0B). Represents real-time bi-directional offline folder mirroring. Clean neutral studio lighting, crisp bevels, zero text, Background: Transparent. Negative: no purple neon, no indigo gradients, no glowing arrows, no sparkle icons, no glass orbs, no watermark.`

### 3.5 `vault-crypt-shield` (`1:1`, Transparent PNG -> WebP)
- **Prompt:** `Minimalist industrial isometric emblem of an anodized dark obsidian (#0C0D0F to #141619) modular security vault enclosure sealed by a recessed machined copper locking seam (#B45309 to #F59E0B) with subtle brushed aluminum edges. Represents zero-knowledge client-side encrypted storage. Centered composition, crisp tactile lighting, zero text or numbers, Background: Transparent. Negative: no purple neon, no indigo gradients, no glowing Matrix code, no sparkle icons, no stock glass orbs, no watermark.`

## 4. Approved Execution Sequence (Run Only After Explicit Sign-Off)

1. Generate the 5 initial `1K` concept assets with transparent backgrounds via Higgsfield MCP or `@higgsfield/cli`.
2. Inspect each candidate on both `#FAFAFA` (Paper Light) and `#0C0D0F` (Obsidian Dark) canvases.
3. Apply single-object Nano Banana 3 edits on winning candidates instead of regenerating full scenes.
4. Upscale approved winners only; optimize onboarding/vault images to WebP (`<= 250 KB` each).
5. Replace deterministic icon source only if the rendered raster master outperforms `assets/brand/strata-icon.svg`:
   ```bash
   npx tauri icon assets/source/app-icon-tactile-master.png
   rm -rf src-tauri/icons/ios src-tauri/icons/android
   ```
6. Record every generation, edit, and upscale (including discarded attempts) in `assets/manifest.json` and update `totalCreditsSpent` to match the exact sum.
7. Run `npm run verify:lexicon` to verify `totalCreditsSpent` parity and clean-room rules.
