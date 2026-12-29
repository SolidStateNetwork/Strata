# 03 - Roadmap Pointer (Strata Pure Blood v0.0.26)

Authoritative milestone tracking and subsystem readiness live in:

- [`../memory/PROJECT_STATE.md`](../memory/PROJECT_STATE.md) - Real-time subsystem status matrix (`READY` / `PLANNED`)
- [`../memory/MILESTONES.md`](../memory/MILESTONES.md) - End-to-end engineering checklist (`v0.1` -> `v1.0`)

## Completed Phases

- **Phase 0 (Foundation, Governance & Pure Blood Re-Platforming, incl. `M0.9`):** Public `GPL-3.0-only` repository, architecture specs (`00`-`04`), `DESIGN.md` v2, `UX.md` v1, multi-OS CI matrix, read-only `strata-devops-manager`, Blueprint governance, and complete migration to **100% Pure Blood `v0.0.26`** (10 workspace packages, 5 compiled `.blood-bin/*` executables, 14 MIT skills, 11 `ssn-*` subagents, `.blood-version` + `package.lock`, and 40-hex SHA-pinned `blood-linux` / `blood-windows` CI).
- **Phase 1 (Visual Foundation & Assets, `M1.1`-`M1.6`):** Dual-theme Obsidian Dark / Paper Light tokens (`Palette.dark()` / `Palette.light()`), 4 canonical `UX.md` routes (`files`, `activity`, `onboarding`, `settings`), multi-OS icon SVGs, 5-slot Higgsfield concept pass (`2.5 / 52` credits), and flagship `README.md`.
- **Phase 2 Core (`M2.2` Vault & Native Backends Foundation):** `SVLT1` chunked AEAD vault, `SVCFG1` sealed configuration, `filename_crypt`, `service VaultCrypto` encapsulation, OS Keyring C23 shims (`libsecret` / `advapi32`+`crypt32`), `strata_core` redaction/ignore/bisync planner, and 5 native cloud protocol adapters (`memory_backend`, `s3`, `webdav`, `oauth_clouds`, `oauth_pkce`).

## Active Next Milestones

- **Next (`M2.3` / `M2.4`):** Wire full interactive OAuth PKCE onboarding flow and 1-click Zero-Knowledge Vault wizard into `strata_ui` (`pkg/ui`).
- **Phase 3 (`M3.1`-`M3.3`):** Virtual Drive Stream Mounts (`FUSE3` on Linux, `WinFsp` on Windows) and VFS cache controls.
- **Phase 4 (`M4.1`-`M4.4`):** `pkg/watch` real-time mirroring, 3 mirror directions, Hybrid Smart Pinning, and side-by-side Conflict Resolution Manager.
- **Phase 5 (`M5.1`-`M5.3`):** System tray, file manager integration, and multi-OS release packaging.

Update `memory/MILESTONES.md` and `memory/PROJECT_STATE.md` directly when completing work; keep this file a concise pointer.
