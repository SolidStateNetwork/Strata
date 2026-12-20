<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="Strata: Open-source cloud sync and virtual drive client for Linux and Windows" />
</p>

<p align="center">
  <a href="https://github.com/SolidStateNetwork/Strata/actions/workflows/ci.yml"><img src="https://github.com/SolidStateNetwork/Strata/actions/workflows/ci.yml/badge.svg" alt="GitHub Actions CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-34D399?style=flat-square&labelColor=141619" alt="License: GPL-3.0" /></a>
  <img src="https://img.shields.io/badge/Platform-Linux%20%7C%20Windows-38BDF8?style=flat-square&labelColor=141619" alt="Platform: Linux and Windows" />
  <img src="https://img.shields.io/badge/Stack-Tauri%20v2%20%2B%20Rust%20%2B%20React%2019-F59E0B?style=flat-square&labelColor=141619" alt="Stack: Tauri v2, Rust, and React 19" />
  <a href="./UX.md"><img src="https://img.shields.io/badge/UX.md-v1.0%20Validated-34D399?style=flat-square&labelColor=141619" alt="UX.md v1.0 Validated" /></a>
  <a href="./DESIGN.md"><img src="https://img.shields.io/badge/DESIGN.md-v2-F59E0B?style=flat-square&labelColor=141619" alt="DESIGN.md v2" /></a>
</p>

Strata is an open-source desktop client for Linux and Windows that wraps `rclone rcd` inside a lightweight Tauri v2 (Rust + React 19) cockpit. It unifies virtual drive mounts, real-time offline folder mirroring, selective smart pinning, and client-side `rclone crypt` vaults in one native interface.

## Desktop Cockpit Preview

Both color polarities are derived from a single token dictionary in [`DESIGN.md`](./DESIGN.md) and verified automatically at `1320x840` and `1024x680` with `axe`/WCAG contrast checks.

| Obsidian Dark (Default) | Neutral Paper Light |
| :---: | :---: |
| <img src="./assets/readme/cockpit-dark.png" alt="Strata desktop cockpit in Obsidian Dark mode showing the sidebar, selective sync folder tree, policy inspector, and transfer status bar" width="100%" /> | <img src="./assets/readme/cockpit-light.png" alt="Strata desktop cockpit in Neutral Paper Light mode showing the sidebar, selective sync folder tree, policy inspector, and transfer status bar" width="100%" /> |

## Why Strata

Desktop users on Linux and Windows usually have to choose between two imperfect options:

- **rclone (CLI)** supports more than 70 storage backends, client-side encryption (`crypt`), virtual mounts, and bidirectional sync (`bisync`), yet provides no unified desktop interface or built-in real-time filesystem watcher.
- **Insync** offers selective sync trees, arbitrary local folder mapping, and conflict handling, but is proprietary, billed per account, restricted to three cloud providers, and heavier in idle memory.

Strata pairs a small Rust background daemon with the upstream `rclone rcd` JSON-RPC engine so users keep full upstream provider coverage while operating through one keyboard-driven desktop workspace.

## Three Storage Modes

Each connected remote, or individual subfolder inside a remote, runs in one of three storage modes.

<p align="center">
  <img src="./assets/readme/storage-modes.svg" width="100%" alt="Comparison of Strata storage modes: Stream Mount, Hybrid Smart Pinning, and Full Offline Mirror" />
</p>

- **Stream Mount (virtual drive):** Mounts remote storage at `~/Cloud/<Remote>` on Linux (`FUSE3`) or at a drive letter such as `Z:\` on Windows (`WinFsp`). Files stream on demand through configurable VFS caching (`vfs-cache-mode full`) without occupying local disk space up front.
- **Hybrid Smart Pinning:** Mounts the full remote tree as a virtual drive so every file remains browsable, then pins chosen project folders locally for offline work.
- **Full Offline Mirror:** Maps any local folder or drive to a remote path with native filesystem watching (`inotify` on Linux, `ReadDirectoryChangesW` on Windows). Supports two-way sync, upload backup with optional `.strata-archive` soft deletes, and download mirroring.
- **Zero-Knowledge `rclone crypt` Vaults:** Guided setup encrypts file contents and names client-side (XSalsa20) before data leaves the workstation.

## System Architecture

<p align="center">
  <img src="./assets/readme/architecture.svg" width="100%" alt="Four-tier Strata architecture: Desktop Cockpit, Strata Core Daemon in Rust, rclone rcd JSON-RPC engine, and 70+ cloud providers" />
</p>

### OS Native Integration

| Subsystem | Linux (`Wayland` / `X11`) | Windows 10 / 11 |
| :--- | :--- | :--- |
| Virtual Filesystem | `FUSE3` (`fusermount3`, `~/Cloud/<Remote>`) | `WinFsp` (drive letters `Z:\`, `X:\`, or NTFS mount) |
| Credential Vault | `SecretService` (`org.freedesktop.secrets`) | Windows Credential Manager / DPAPI |
| Daemon RPC | Unix domain socket (`0600` permissions) | Authenticated loopback (`CREATE_NO_WINDOW`) |
| File Watcher | `notify` over `inotify` | `notify` over `ReadDirectoryChangesW` |
| WebView Runtime | WebKitGTK 4.1 (`libwebkit2gtk-4.1-dev`) | Microsoft Edge WebView2 |

## Quickstart (Build From Source)

### Prerequisites

- Node.js 22+ and npm
- Rust 1.85+ (`rustup` stable toolchain)
- `rclone` 1.68+
- **Linux system packages:** `libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf`, `libfuse3-dev`, `fuse3`
- **Windows system packages:** Microsoft Edge WebView2 runtime and WinFsp (required for virtual drive mounts)

### Run Locally

```bash
git clone https://github.com/SolidStateNetwork/Strata.git
cd Strata
npm ci
```

Run the web cockpit UI preview in Vite:

```bash
npm run dev
```

Or launch the full Tauri v2 desktop window:

```bash
npm run tauri dev
```

For contributor conventions, branch rules, and test gates, see [`CONTRIBUTING.md`](./CONTRIBUTING.md).

## Comparison Matrix

| Feature | Strata | Insync | rclone (CLI) | Legacy rclone GUIs |
| :--- | :--- | :--- | :--- | :--- |
| License | GPL-3.0-only | Proprietary (per account) | MIT | Open source |
| Supported providers | 70+ via `rclone` | 3 (Google Drive, OneDrive, Dropbox) | 70+ | 70+ |
| Interface | Tauri v2 desktop cockpit | Older Qt desktop UI | Terminal only | Older Qt5 / web UI |
| Virtual drive mount | Yes (`FUSE3` / `WinFsp`) | No | Yes (CLI flags) | Basic |
| Real-time 2-way and 1-way mirror | Yes (`notify` watcher) | Yes | Manual or cron | Manual or cron |
| Hybrid smart pinning | Yes (mount + pinned folders) | No | Manual | No |
| Guided `rclone crypt` setup | Yes (planned in Phase 2) | No | Manual CLI setup | Complex |
| Background memory footprint (target) | 15 to 30 MiB (Rust / Tauri v2) | 150 to 300 MiB | ~20 MiB | Varies |

## Roadmap

- [x] **Phase 0:** Repository foundation, multi-OS governance, `DESIGN.md` v2, `UX.md` v1, and Linux/Windows CI matrix.
- [x] **Phase 1:** Core workspace UI (`Tauri v2` + `React 19` + `Tailwind CSS v4` + `coss ui`), dual-theme explorer cockpit, headless folder tree, route code-splitting, and multi-OS vector icon bundle.
- [ ] **Phase 2:** Managed `rclone rcd` daemon bridge in Rust, OS keyring encryption, provider OAuth wizard, and 1-click `rclone crypt` vault setup.
- [ ] **Phase 3:** Virtual drive stream mounts (`FUSE3` on Linux, `WinFsp` on Windows) with live VFS cache telemetry and purge controls.
- [ ] **Phase 4:** Real-time mirroring (`notify` watcher), debounced incremental sync, per-folder hybrid smart pinning, `.strataignore` filtering, and side-by-side conflict resolution.
- [ ] **Phase 5:** System tray flyout, native notifications, file manager badges, and packaged installers (`.deb`, `.rpm`, `AppImage`, `.msi`, `NSIS .exe`).

## Documentation Map

- **Architecture specifications:**
  - [`architecture/00-product-vision.md`](./architecture/00-product-vision.md) (product scope and three-layer storage model)
  - [`architecture/01-tech-stack-and-monorepo.md`](./architecture/01-tech-stack-and-monorepo.md) (Tauri v2, Rust, React 19, and IPC contract)
  - [`architecture/02-rclone-engine-and-vfs-architecture.md`](./architecture/02-rclone-engine-and-vfs-architecture.md) (`rclone rcd`, VFS caching, FUSE3, and WinFsp)
  - [`architecture/03-sync-and-mirror-modes.md`](./architecture/03-sync-and-mirror-modes.md) (Stream, Mirror, Hybrid Pinning, and file watcher)
  - [`architecture/04-security-and-zero-knowledge.md`](./architecture/04-security-and-zero-knowledge.md) (OS keyring storage and `rclone crypt`)
- **Design and UX specifications:** [`DESIGN.md`](./DESIGN.md) and [`UX.md`](./UX.md)
- **Visual asset shotlist (2.5 credits spent):** [`assets/HIGGSFIELD_SHOTLIST.md`](./assets/HIGGSFIELD_SHOTLIST.md)
- **Contributing and security:** [`CONTRIBUTING.md`](./CONTRIBUTING.md) and [`SECURITY.md`](./SECURITY.md)

## License

Strata is free and open-source software licensed under the [GNU General Public License v3.0 only (`GPL-3.0-only`)](./LICENSE).

Copyright (c) 2026 SolidStateNetwork and Strata Contributors.
