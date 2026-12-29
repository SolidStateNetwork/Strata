<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="Strata: Open-source cloud sync and virtual drive client for Linux and Windows" />
</p>

<p align="center">
  <a href="https://github.com/SolidStateNetwork/Strata/actions/workflows/ci.yml"><img src="https://github.com/SolidStateNetwork/Strata/actions/workflows/ci.yml/badge.svg" alt="GitHub Actions CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-34D399?style=flat-square&labelColor=141619" alt="License: GPL-3.0" /></a>
  <img src="https://img.shields.io/badge/Platform-Linux%20%7C%20Windows-38BDF8?style=flat-square&labelColor=141619" alt="Platform: Linux and Windows" />
  <img src="https://img.shields.io/badge/Stack-Pure%20Blood%20v0.0.26%20%2B%20GPU%20UI-F59E0B?style=flat-square&labelColor=141619" alt="Stack: Pure Blood v0.0.26 and native GPU UI" />
  <a href="./UX.md"><img src="https://img.shields.io/badge/UX.md-v1.0%20Validated-34D399?style=flat-square&labelColor=141619" alt="UX.md v1.0 Validated" /></a>
  <a href="./DESIGN.md"><img src="https://img.shields.io/badge/DESIGN.md-v2-F59E0B?style=flat-square&labelColor=141619" alt="DESIGN.md v2" /></a>
</p>

Strata is an open-source cloud sync and virtual drive desktop client for Linux and Windows written in **100% Pure Blood `v0.0.26`**. It renders a native GPU cockpit (`pkg/ui` over Vulkan on Linux and D3D12 on Windows) with zero embedded webview, native cloud protocol backends, client-side `SVLT1` zero-knowledge vault encryption, and OS-keyring-sealed configuration.

> **Upstream Toolchain Status:** Blood `v0.0.26` marks `std.crypto`, `pkg/crypto`, and `pkg/tls` as **pre-alpha and unaudited** and marks the `windows-x64` target as **experimental**. Strata encapsulates all cryptographic primitives behind `service VaultCrypto` inside `packages/strata_vault/src/kdf_aead.blood`. See [`SECURITY.md`](./SECURITY.md) before storing sensitive production data.

## Desktop Cockpit Preview

Both color polarities derive from a single token specification in [`DESIGN.md`](./DESIGN.md) and map directly into `packages/strata_core/src/tokens.blood` with WCAG 2.1 AA contrast validation.

| Obsidian Dark (Default) | Neutral Paper Light |
| :---: | :---: |
| <img src="./assets/readme/cockpit-dark.png" alt="Strata desktop cockpit in Obsidian Dark mode showing the sidebar, selective sync folder tree, policy inspector, and transfer status bar" width="100%" /> | <img src="./assets/readme/cockpit-light.png" alt="Strata desktop cockpit in Neutral Paper Light mode showing the sidebar, selective sync folder tree, policy inspector, and transfer status bar" width="100%" /> |

## Three Storage Modes

Each connected remote, or individual subfolder inside a remote, operates in one of three storage modes.

<p align="center">
  <img src="./assets/readme/storage-modes.svg" width="100%" alt="Comparison of Strata storage modes: Stream Mount, Hybrid Smart Pinning, and Full Offline Mirror" />
</p>

- **Stream Mount (virtual drive):** Mounts remote storage on Linux (`FUSE3`) or Windows (`WinFsp`). Files stream on demand through a bounded VFS cache without consuming local disk space up front.
- **Hybrid Smart Pinning:** Mounts the full remote tree as a virtual drive while pinning selected project subfolders locally for offline access.
- **Full Offline Mirror:** Synchronizes selected remote folders with real local directories using `pkg/watch`, `pkg/schedule`, and the deterministic `strata_core.bisync_planner` engine (two-way sync, upload backup, and download mirror).
- **Zero-Knowledge `SVLT1` Vaults:** Client-side Argon2id + chunked AEAD content encryption and per-segment filename encryption (`filename_crypt.blood`) sealed behind `service VaultCrypto`.

## System Architecture

<p align="center">
  <img src="./assets/readme/architecture.svg" width="100%" alt="Layered Strata architecture: native GPU UI, sync and VFS engine, native cloud backends, and zero-knowledge vault" />
</p>

### Native Multi-OS Stack

| Subsystem | Linux (`Wayland` / `X11`) | Windows 10 / 11 (experimental target) |
| :--- | :--- | :--- |
| **GPU UI Renderer** | `pkg/ui` over Vulkan (`wgpu-native v29.0.1.1`) | `pkg/ui` over D3D12 |
| **Virtual Filesystem** | `FUSE3` (`libfuse3-dev`, `fusermount3`) | `WinFsp` |
| **Credential Vault (C23 shim)** | `packages/strata_vault/c/keyring_linux.c` (`dlopen` `libsecret`) | `packages/strata_vault/c/keyring_win.c` (`advapi32` / `crypt32`) |
| **Local Metadata & FTS5** | `pkg/bsqlite` | `pkg/bsqlite` |
| **File Watcher** | `pkg/watch` (`inotify`) | `pkg/watch` (`ReadDirectoryChangesW`) |
| **Native Cloud Backends** | `strata_providers` (`s3`, `webdav`, Google Drive, OneDrive, Dropbox, `memory`) | `strata_providers` (`s3`, `webdav`, Google Drive, OneDrive, Dropbox, `memory`) |

## Workspace Packages (10 Members)

- **Strata Application:** `strata_core` (`caps: []`), `strata_vault` (`SVLT1` / `SVCFG1` / `Keyring`), `strata_providers`, `strata_engine`, `strata_ui`
- **SSN Governance & Tooling (MIT):** `ssn_common`, `ssn_blueprint`, `ssn_hooks`, `ssn_memory_mcp`, `ssn_ui_audit`

## Quickstart (Build From Source)

### Prerequisites

- **Linux (`ubuntu-24.04`):** `clang-23`, `libllvm23`, `lld-23`, `libwayland-dev`, `libfreetype-dev`, `libharfbuzz-dev`, `libfontconfig-dev`, `libxkbcommon-dev`, `libxcb1-dev`, `libxcb-randr0-dev`, `libdbus-1-dev`, `mesa-vulkan-drivers`, `libvulkan1`, `libfuse3-dev`, `fuse3`, `libsecret-1-dev`, `fonts-dejavu-core`, `unzip`.
- **Windows 10/11 (`x86_64`):** Visual Studio C++ Build Tools (MSVC), pinned `LLVM 21.1.8` (`.blood-version`), and `WinFsp` for virtual drive mounts.

### Bootstrap, Build, and Run (Linux)

```bash
git clone https://github.com/SolidStateNetwork/Strata.git
cd Strata
./ssn bootstrap
./ssn run
```

Run the full verification suite:

```bash
./ssn verify-all
./ssn seam-audit --strict
./ssn eval-routing
./ssn audit-deps-ci --strict
./ssn manager --verify
```

On Windows PowerShell, run `pwsh -NoProfile -File scripts/bootstrap-blood.ps1` and the `.blood-bin\*.exe` gates listed in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).

## Roadmap

- [x] **Phase 0 (incl. `M0.9`):** Repository foundation, `DESIGN.md` v2, `UX.md` v1, 14 MIT skills, 11 `ssn-*` subagents, and full re-platforming to **100% Pure Blood `v0.0.26`** with SHA-pinned `blood-linux` and `blood-windows` CI.
- [x] **Phase 1:** Dual-theme Obsidian Dark / Paper Light tokens, 4 `UX.md` routes, vector brand icons ([`assets/brand/strata-icon.svg`](./assets/brand/strata-icon.svg), [`assets/brand/strata-tray-monochrome.svg`](./assets/brand/strata-tray-monochrome.svg)), and executed 5-slot Higgsfield concept pass (`totalCreditsSpent: 2.5`).
- [x] **Phase 2 Core (`M2.2`):** `SVLT1` chunked AEAD vault, `SVCFG1` sealed config, `filename_crypt`, `service VaultCrypto`, OS keyring C23 shims, `redact_secrets`, and 5 native cloud protocol adapters.
- [ ] **Phase 2 UI (`M2.3` - `M2.4`):** Interactive OAuth PKCE onboarding wizard and 1-click `SVLT1` vault wizard inside `strata_ui`.
- [ ] **Phase 3:** Virtual drive stream mounts (`FUSE3` / `WinFsp`) and VFS cache controls.
- [ ] **Phase 4:** Real-time mirroring (`pkg/watch`), 3 mirror directions, hybrid smart pinning, and conflict resolution modal.
- [ ] **Phase 5:** System tray integration, file manager badges, and release packaging.

## Documentation Map

- **Architecture specifications:**
  - [`architecture/00-product-vision.md`](./architecture/00-product-vision.md)
  - [`architecture/01-tech-stack-and-monorepo.md`](./architecture/01-tech-stack-and-monorepo.md)
  - [`architecture/02-rclone-engine-and-vfs-architecture.md`](./architecture/02-rclone-engine-and-vfs-architecture.md)
  - [`architecture/03-sync-and-mirror-modes.md`](./architecture/03-sync-and-mirror-modes.md)
  - [`architecture/04-security-and-zero-knowledge.md`](./architecture/04-security-and-zero-knowledge.md)
- **Design and UX specifications:** [`DESIGN.md`](./DESIGN.md) and [`UX.md`](./UX.md)
- **Visual asset shotlist (`totalCreditsSpent: 2.5`):** [`assets/HIGGSFIELD_SHOTLIST.md`](./assets/HIGGSFIELD_SHOTLIST.md)
- **Contributing, playbooks, and security:** [`CONTRIBUTING.md`](./CONTRIBUTING.md), [`SECURITY.md`](./SECURITY.md), [`playbooks/01-feature-development-sop.md`](./playbooks/01-feature-development-sop.md), and [`playbooks/02-cross-platform-release-sop.md`](./playbooks/02-cross-platform-release-sop.md)

## License

Strata is free and open-source software licensed under the [GNU General Public License v3.0 only (`GPL-3.0-only`)](./LICENSE). The `.agents/**` governance layer is licensed under MIT (`SolidStateNetwork`).

Copyright (c) 2026 SolidStateNetwork and Strata Contributors.
