---
name: ssn-canvas
description: "Offline loopback review canvas and zero-CDN SVG architecture diagram renderer powered by ./ssn canvas and .blood-bin/ssn-ui-audit."
license: MIT
---

# SSN Offline Review Canvas

Render and inspect architecture diagrams, `DESIGN.md` token previews, `UX.md` structure checks, and PR-delta visuals strictly offline with zero external CDN dependencies using `./ssn canvas` (`.blood-bin/ssn-ui-audit`).

## 1. CLI Workflow

```bash
./ssn canvas
```

## 2. Design & Security Invariants

- **Strict Offline Mode:** Embed all styles and SVG primitives locally; never reference remote fonts, scripts, or analytics URLs.
- **Loopback Only:** Any local preview server binds strictly to `127.0.0.1` on an ephemeral port and shuts down cleanly after review.
- **Brand Token Fidelity:** Derive SVG fills, strokes, and typography tokens directly from `DESIGN.md` (`#0C0D0F` / `#FAFAFA`, `#F59E0B` / `#B45309`).
- **Deterministic Outputs:** Generated SVG diagrams under `assets/readme/` must be clean, valid XML with LF line endings and zero workstation-specific paths.
