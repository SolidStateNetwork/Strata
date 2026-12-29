# MILESTONES - End-to-End Engineering Roadmap for Strata

This document governs the full development lifecycle of **Strata** from its architectural foundation through the first stable cross-platform release (`v1.0.0`).

---

## Phase 0: Repository Foundation, Architecture Lexicon & Pure Blood Re-Platforming
*Reference: [`architecture/`](../architecture/) & [`AGENTS.md`](../AGENTS.md)*
- [x] **M0.1:** Initialize public open-source repository structure (`README.md`, `LICENSE` `GPL-3.0-only`, `CONTRIBUTING.md`, `SECURITY.md`, `.gitignore`).
- [x] **M0.2:** Author architectural specifications (`00-product-vision.md` through `04-security-and-zero-knowledge.md`) and engineering playbooks.
- [x] **M0.3:** Establish standalone AI governance (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`), automated lexicon verification, and pre-commit secret guardrails (`.githooks/pre-commit`).
- [x] **M0.4:** Clean-slate commit, 100% English repository standardization, and GitHub Actions CI pipeline verification on `SolidStateNetwork/Strata`.
- [x] **M0.5:** Multi-OS AI governance v2, clean-room verification gates, scoped rules, CSP hardening, and Linux/Windows CI matrix.
- [x] **M0.6:** Author `DESIGN.md` v2 ("Tactile Precision Utility"), `UX.md` v1 (strict desktop specification), initialize `assets/manifest.json`, and upgrade CI actions with hardened Linux `apt` install.
- [x] **M0.7:** Add read-only Enterprise DevOps Manager skill/CLI (`strata-devops-manager`) and record project lead approval for the `52`-credit Higgsfield concept pass in `assets/HIGGSFIELD_SHOTLIST.md`.
- [x] **M0.8:** Migrate AI, Governance, MCP, Hook, Subagent, Shield, and Skill layer to zero-dependency SolidStateNetwork Blueprint v3 (`11` subagents, active hooks, local memory MCP, `.ai/` bridge contracts, and 40-hex SHA-pinned CI).
- [x] **M0.9:** **100% Pure Blood `v0.0.26` Re-Platforming (`ADR-007`):** Remove all legacy foreign-language sources and build manifests (`.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`), stand up the 10-package Blood workspace (`workspace.blood`, `package.lock`, `.blood-version`, `./ssn`, `ssn.ps1`, `scripts/bootstrap-blood.{sh,ps1}`), compile 5 native binaries into `.blood-bin/`, install `14` MIT skills (adding `blood-lang`, `strata-blood-multi-os`, `strata-vault-security`), update all docs/rules/hooks/MCP configs, and configure 40-hex SHA-pinned `blood-linux` and `blood-windows` CI jobs.

---

## Phase 1: Core Workspace, Visual System & Assets
*Reference: [`architecture/01-tech-stack-and-monorepo.md`](../architecture/01-tech-stack-and-monorepo.md)*
- [x] **M1.1:** Initialize desktop monorepo workspace (originally Tauri v2, migrated to Pure Blood `v0.0.26` `workspace.blood` in `M0.9`).
- [x] **M1.2:** Design and build 3-column desktop cockpit structure (`Sidebar`, `Main Explorer`, `Inspector Drawer`) with 3-Mode Switch (`Stream Mount` | `Hybrid Smart Pinning` | `Full Offline Mirror`).
- [x] **M1.3:** Design Inspector Drawer and collapsible `Transfer & Activity Hub`.
- [x] **M1.4:** Author dual-theme Obsidian Dark / Paper Light token system (`DESIGN.md` v2, ported into `packages/strata_core/src/tokens.blood`) and 4 canonical `UX.md` v1 routes (`files`, `activity`, `onboarding`, `settings`).
- [x] **M1.5:** Phase D brand assets & flagship README: deterministic `strata-icon.svg` + `strata-tray-monochrome.svg`, approval-ready 5-slot `assets/HIGGSFIELD_SHOTLIST.md`, dual-theme cockpit PNGs, 3 pure README SVGs, and flagship `README.md` with automated README hygiene verification.
- [x] **M1.6:** Execute approved 5-slot Higgsfield Nano Banana 3 concept pass (`app-icon-tactile-master.png` + 4 transparent `.webp` onboarding/vault cutouts `<= 123 KB`, `totalCreditsSpent: 2.5` of `52` authorized credits) and verify dual-polarity alpha transparency across `#FAFAFA` and `#0C0D0F`.

---

## Phase 2: Native Engine, `SVLT1` Vault, OS Keyring & Cloud Backends
*Reference: [`architecture/02-rclone-engine-and-vfs-architecture.md`](../architecture/02-rclone-engine-and-vfs-architecture.md) & [`architecture/04-security-and-zero-knowledge.md`](../architecture/04-security-and-zero-knowledge.md)*
- [x] **M2.1:** Initial engine controller milestone (historical JSON-RPC bridge, superseded in `M0.9` by native Pure Blood `strata_providers` and `strata_engine`).
- [x] **M2.2:** **Pure Blood Vault, `SVCFG1` Sealed Config, OS Keyring & Native Cloud Backends:** Implement `SVLT1` chunked AEAD container (`kdf_aead.blood`), `SVCFG1` slot-bound sealed config (`sealed_config.blood`), `filename_crypt.blood`, `service VaultCrypto` encapsulation for pre-alpha `std.crypto`, `service Keyring` with minimal C23 shims (`keyring_linux.c` via `dlopen` `libsecret`, `keyring_win.c` via `advapi32`/`crypt32`), `strata_core` (`redact_secrets`, `ignore`, `bisync_planner`, `tokens`), and 5 native cloud adapters (`memory_backend`, `s3`, `webdav`, `oauth_clouds`, `oauth_pkce`).
- [ ] **M2.3:** Wire interactive cloud onboarding wizard in `strata_ui` (`pkg/ui`) covering OAuth PKCE (`Google Drive`, `OneDrive`, `Dropbox`), S3 presets, and WebDAV.
- [ ] **M2.4:** Wire 1-click Zero-Knowledge Vault (`SVLT1`) setup and unlock wizard inside `strata_ui` (`pkg/ui`).

---

## Phase 3: Virtual Drive - Lightweight Stream Mode (Linux & Windows)
*Reference: [`architecture/02-rclone-engine-and-vfs-architecture.md`](../architecture/02-rclone-engine-and-vfs-architecture.md)*
- [ ] **M3.1:** Cross-platform mount orchestrator in `strata_engine`:
  - [ ] **Linux:** Mount via `FUSE3` with `fusermount3` preflight check.
  - [ ] **Windows:** Mount via `WinFsp` (drive letter or folder path).
- [ ] **M3.2:** VFS cache profiles (`Full`, `Writes`, `Minimal`), live cache occupancy meter, and 1-click purge action.
- [ ] **M3.3:** Automatic restoration of active mounts on login and graceful unmount on shutdown.

---

## Phase 4: Real-Time Mirroring (Full Offline Mirror) & Hybrid Smart Pinning
*Reference: [`architecture/03-sync-and-mirror-modes.md`](../architecture/03-sync-and-mirror-modes.md)*
- [ ] **M4.1:** Native real-time filesystem watcher (`pkg/watch`) with `.strataignore` filtering and `pkg/schedule` debouncer.
- [ ] **M4.2:** Implement all 3 mirror directions driven by `strata_core.bisync_planner`:
  - [ ] Bi-Directional (`Local <-> Cloud`)
  - [ ] Backup Mirror (`Local -> Cloud`) with optional archive protection
  - [ ] Download Mirror (`Cloud -> Local`)
- [ ] **M4.3:** Hybrid Smart Pinning: pin individual subfolders offline inside a virtual stream mount.
- [ ] **M4.4:** Visual Conflict Resolution Manager (`Keep Local`, `Keep Cloud`, `Keep Both`).

---

## Phase 5: Desktop Integration, System Tray & Cross-Platform Release (`v1.0`)
*Reference: [`playbooks/02-cross-platform-release-sop.md`](../playbooks/02-cross-platform-release-sop.md)*
- [ ] **M5.1:** System tray integration with quick-status popover, pause/resume toggle, and native OS notifications.
- [ ] **M5.2:** File manager integration ("Open in File Manager", context-menu actions for pinning/syncing).
- [ ] **M5.3:** Automated GitHub Actions release pipeline for Linux (`.deb`, `.rpm`, `AppImage`) and Windows (`.msi`, `NSIS .exe`).
