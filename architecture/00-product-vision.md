# 00 - Product Vision & Storage Model

> **Status:** Active (`100% Pure Blood v0.0.26`)  
> **Target Platforms:** Linux (`Wayland`/`X11`, `FUSE3`, `libsecret`) and Windows 10/11 (`D3D12`, `WinFsp`, Credential Manager / DPAPI)  
> **License:** `GPL-3.0-only`

## 1. Mission

**Strata** is a free, open-source desktop cloud sync and virtual drive client engineered in **100% Pure Blood `v0.0.26`**. It unifies lightweight virtual drive streaming, reliable real-time folder mirroring, and client-side zero-knowledge encryption inside a single native GPU cockpit with zero embedded webview and zero external runtime daemons.

## 2. Core Problems Solved

1. **Multi-cloud fragmentation:** Manage AWS S3, Cloudflare R2, Backblaze B2, MinIO, Wasabi, Hetzner Object Storage, WebDAV, Google Drive, OneDrive, and Dropbox from one coherent interface.
2. **Rigid storage trade-offs:** Switch per remote or per folder between zero-disk streaming mounts, selective offline pinning, and full local mirroring.
3. **Weak privacy defaults:** Protect sensitive folders with client-side `SVLT1` chunked AEAD encryption and `SVCFG1` OS-keyring-sealed configuration before bytes leave the machine.
4. **Heavy background overhead:** Render natively through Blood `pkg/ui` (Vulkan via `wgpu-native` on Linux, D3D12 on Windows) instead of bundling Chromium/Electron or split runtimes.

## 3. Three-Layer Storage Architecture

| Mode | Local Disk Cost | Primary Use Case | Backing Subsystem |
| :--- | :--- | :--- | :--- |
| **Stream Mount** | Minimal (bounded VFS cache) | Browse multi-TB archives on demand | `FUSE3` (Linux) / `WinFsp` (Windows) |
| **Hybrid Smart Pinning** | Pinned subfolders only | Mount full cloud while keeping active project folders offline | Stream Mount + pinned local cache index (`pkg/bsqlite`) |
| **Full Offline Mirror** | Full selected tree | True offline access, NAS sync, and backup jobs | `pkg/watch` + `pkg/schedule` + `strata_core.bisync_planner` |

## 4. Non-Goals

- No embedded browser/webview UI runtime.
- No telemetry, usage analytics, or phone-home endpoints.
- No plaintext credential fallback when an OS keyring is unavailable.
- No foreign-language governance or build scripts outside minimal C23 OS-keyring shims (`packages/strata_vault/c/`).

## 5. Related Documents

- [`01-tech-stack-and-monorepo.md`](./01-tech-stack-and-monorepo.md)
- [`02-rclone-engine-and-vfs-architecture.md`](./02-rclone-engine-and-vfs-architecture.md)
- [`03-sync-and-mirror-modes.md`](./03-sync-and-mirror-modes.md)
- [`04-security-and-zero-knowledge.md`](./04-security-and-zero-knowledge.md)
- [`../DESIGN.md`](../DESIGN.md) and [`../UX.md`](../UX.md)
