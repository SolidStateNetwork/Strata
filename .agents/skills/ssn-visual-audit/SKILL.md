---
name: ssn-visual-audit
description: "Pure Blood visual, dual-theme token, WCAG 2.1 AA contrast, layout, and offline asset airgap auditor powered by .blood-bin/ssn-ui-audit."
license: MIT
---

# SSN Visual, Token & WCAG Auditor

Verify dual-theme token parity (`DESIGN.md` v2 <-> `packages/strata_core/src/tokens.blood`), WCAG 2.1 AA contrast ratios, `UX.md` structural completeness, zero raw color leaks in UI code, and offline asset airgap discipline using the Pure Blood `.blood-bin/ssn-ui-audit` binary.

## 1. Run UI Verification

```bash
./ssn ui-verify
```

On Windows runners or direct invocation:

```powershell
.blood-bin\ssn-ui-audit.exe verify
```

## 2. What Gets Audited

- **Dual-theme token parity:** Validates Obsidian Dark (`#0C0D0F` / `#141619` / `#F59E0B`) and Paper Light (`#FAFAFA` / `#FFFFFF` / `#B45309`) tokens against `DESIGN.md` v2.
- **WCAG 2.1 AA contrast math:** Checks text pairs (`>= 4.5:1` via `meets_aa_text`) and interactive UI borders/controls (`>= 3.0:1` via `meets_aa_ui`).
- **Offline airgap guard:** Flags external font CDN links, remote stylesheet references, or unexpected network image URLs.
- **Asset manifest integrity:** Ensures `assets/manifest.json` exists, every referenced asset path resolves on disk, and `totalCreditsSpent` matches the sum of recorded credits.
- **UX contract parity:** Confirms `UX.md` routes (`files`, `activity`, `onboarding`, `settings`) and 4-state coverage (`loading`, `empty`, `error`, `populated`).

## 3. Manual Multi-OS GPU Spot Checks

When changing layout geometry or `pkg/ui` shaders, additionally launch `./ssn run` on Linux (Vulkan via `wgpu-native`) and Windows (D3D12) to inspect font legibility, focus rings, and resize reflow across both polarities.
