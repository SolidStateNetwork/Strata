# PROJECT_STATE - Real-Time Status Matrix of Strata

> **Single Source of Truth (SSOT) for the current development state of all modules.**  
> Updated immediately after every completed engineering milestone.

---

## 1. Project Profile

| Property | Value |
| :--- | :--- |
| **Project Name** | **Strata** (`SolidStateNetwork/Strata`) |
| **Summary** | Modern Open-Source Cloud Sync & Virtual Drive Desktop Client (`100% Pure Blood v0.0.26`) |
| **Target Platforms** | **Linux** (Wayland / X11, Vulkan, FUSE3) & **Windows 10 / 11** (D3D12, WinFsp, experimental `windows-x64` Blood target) |
| **License** | **GNU General Public License v3.0 only (`GPL-3.0-only`)**; `.agents/**` governance layer is **MIT** |
| **Tech Stack** | **Pure Blood `v0.0.26`** (`pkg/ui` Vulkan/D3D12, `pkg/bsqlite`, `pkg/watch`, `pkg/schedule`, `SVLT1` Vault + minimal C23 OS-keyring shims) |
| **Current Phase** | **Phase 2 Core Ready (`M0.9` Pure Blood Re-Platforming & `M2.2` Vault/Backends -> Next: `M2.3` UI Onboarding & `M3.1` FUSE3/WinFsp Mounts)** |

---

## 2. Subsystem & Module Status Matrix

| Module ID | Component | Path / Scope | Description | Status |
| :--- | :--- | :--- | :--- | :---: |
| **`ARCH-LEXICON`** | **Pure-Blood Governance & Lexicon** | `architecture/`, `memory/`, `.ai/`, `.agents/`, `DESIGN.md`, `UX.md`, `AGENTS.md`, `packages/ssn_*/` | 100% Pure Blood governance binaries (`.blood-bin/ssn-blueprint`, `ssn-hooks`, `ssn-memory-mcp`, `ssn-ui-audit`), `14` MIT skills (incl. `blood-lang`, `strata-blood-multi-os`, `strata-vault-security`, read-only `strata-devops-manager`), `11` `ssn-*` subagents, `.ai/01..06-*.md`, `.blood-version` SHA-256 pins, `package.lock`, and 40-hex SHA-pinned `blood-linux` / `blood-windows` CI | `READY` |
| **`CORE-DOMAIN`** | **Pure Domain Core & Tokens** | `packages/strata_core/` | Zero-cap (`caps: []`) domain types, `StrataError`, idempotent `redact_secrets`, `ignore` & `validate_relative_path`, `bisync_planner`, and WCAG dual-theme `tokens` (`Palette.dark()` / `Palette.light()`) | `READY` |
| **`CORE-SECURITY`** | **`SVLT1` Vault, `SVCFG1` & OS Keyring** | `packages/strata_vault/` | `SVLT1` chunked AEAD with Argon2id, `SVCFG1` slot-bound sealed config, `filename_crypt`, `service VaultCrypto` encapsulating pre-alpha `std.crypto`, `service Keyring`, and minimal C23 shims (`keyring_linux.c` / `keyring_win.c`) with zero plaintext fallback | `READY` |
| **`CORE-PROVIDERS`** | **Native Cloud Protocol Backends** | `packages/strata_providers/` | Native `memory_backend`, `s3` presets (AWS S3, R2, B2, MinIO, Wasabi, Hetzner), `webdav` (`pkg/xml`), `oauth_clouds` (Google Drive, OneDrive, Dropbox), and `oauth_pkce` | `READY` |
| **`UI-SHELL`** | **Native GPU Desktop Cockpit** | `packages/strata_ui/` | Zero-webview `pkg/ui` Vulkan (Linux) / D3D12 (Windows) cockpit (`.blood-bin/strata`) aligned to `DESIGN.md` v2 and `UX.md` v1 | `READY` |
| **`BRAND-ASSETS`** | **Multi-OS Icons, Shotlist & Flagship README** | `assets/brand/`, `assets/source/`, `assets/onboarding/`, `assets/readme/`, `README.md` | Vector brand SVGs (`strata-icon.svg`, `strata-tray-monochrome.svg`), executed 5-slot Higgsfield concept pass (`app-icon-tactile-master.png` + 4 `.webp` cutouts `<= 123 KB`, `totalCreditsSpent: 2.5`), dual-theme cockpit PNGs, 3 pure README SVGs & verified `README.md` | `READY` |
| **`UI-WIZARDS`** | **Interactive OAuth & `SVLT1` Wizards** | `packages/strata_ui/` | Wire interactive OAuth PKCE onboarding flow (`M2.3`) and 1-click `SVLT1` vault wizard (`M2.4`) in `pkg/ui` | `PLANNED (M2)` |
| **`MODE-STREAM`** | **Virtual Drive (Lightweight Mount)** | `packages/strata_engine/` | `FUSE3` (Linux) & `WinFsp` (Windows) virtual drive mounts with `pkg/bsqlite` VFS cache profiles | `PLANNED (M3)` |
| **`MODE-MIRROR`** | **Real-Time Mirror & File Watcher** | `packages/strata_engine/` | `pkg/watch` + `pkg/schedule` debouncer + 3 mirror directions (`2-Way`, `Local->Cloud`, `Cloud->Local`) | `PLANNED (M4)` |
| **`MODE-HYBRID`** | **Hybrid Smart Pinning & Conflicts** | `packages/strata_engine/`, `packages/strata_ui/` | Pin subfolders offline inside a virtual mount + side-by-side conflict resolution modal | `PLANNED (M4)` |
| **`OS-PACKAGING`** | **Cross-Platform Installers & Tray** | `.github/workflows/`, `playbooks/` | System tray, autostart, Linux (`.deb`, `.rpm`, `AppImage`) & Windows (`.msi`, `.exe`) | `PLANNED (M5)` |
