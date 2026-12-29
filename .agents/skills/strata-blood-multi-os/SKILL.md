---
name: strata-blood-multi-os
description: "Multi-OS engineering runbook for Strata in Pure Blood v0.0.26 across Linux (Wayland, X11, Vulkan, FUSE3, libsecret) and Windows 10/11 (D3D12, WinFsp, Credential Manager, experimental windows-x64 toolchain)."
license: MIT
---

# Strata Multi-OS Pure Blood Engineering Runbook

Use this skill when building, modifying, or debugging Strata desktop, engine, mount, or provider subsystems across **Linux** (`ubuntu-24.04` / Wayland / X11) and **Windows 10/11** (`windows-x64`).

## 1. Platform Matrix & Native Backends

| Subsystem | Linux (`x86_64` / `arm64`) | Windows 10/11 (`x86_64`, experimental Blood target) |
| :--- | :--- | :--- |
| **GPU UI Renderer** | `pkg/ui` over Vulkan (`wgpu-native v29.0.1.1`) | `pkg/ui` over D3D12 |
| **Virtual Drive Mount** | `FUSE3` (`libfuse3-dev`, `fusermount3`) | `WinFsp` |
| **OS Keyring Shim (C23)** | `packages/strata_vault/c/keyring_linux.c` (`dlopen` `libsecret`) | `packages/strata_vault/c/keyring_win.c` (`advapi32`, `crypt32` / DPAPI) |
| **Local State & FTS5** | `pkg/bsqlite` | `pkg/bsqlite` |
| **Filesystem Watcher** | `pkg/watch` (`inotify`) | `pkg/watch` (`ReadDirectoryChangesW`) |
| **Toolchain Bootstrap** | `./ssn bootstrap` (`clang-23` / `llvm-23` / `lld-23`) | `scripts/bootstrap-blood.ps1` (MSVC + `llvm-21.1.8` + `BLOOD_WIN_DIRECT_LLD=1`) |

## 2. Package Boundaries

- `packages/strata_core`: Pure domain types, `StrataError`, `redact_secrets`, `ignore` glob matching, `bisync_planner`, and dual-theme `tokens` (`caps: []`).
- `packages/strata_vault`: `SVLT1` chunked AEAD vault, `SVCFG1` sealed config, `filename_crypt`, `service VaultCrypto`, `service Keyring`, and minimal C23 keyring shims.
- `packages/strata_providers`: Native adapters (`memory_backend`, `s3` presets, `webdav`, `oauth_clouds`, `oauth_pkce`, `http_helpers`).
- `packages/strata_engine`: Sync engine, `pkg/bsqlite` index, `pkg/watch` debouncer, `pkg/walk` scanner, `pkg/schedule`, and mount orchestration.
- `packages/strata_ui`: Native GPU 3-column desktop cockpit (`files`, `activity`, `onboarding`, `settings`).

## 3. Linux-Specific Invariants

- Install `wgpu-native v29.0.1.1` headers and shared library into `/usr/local/include/webgpu` and `/usr/local/lib`, followed by `sudo ldconfig`. Blood rejects external-package `#include` paths located inside `$HOME/.local/...`.
- Verify Wayland/X11/Vulkan system dev libraries (`libwayland-dev`, `libfreetype-dev`, `libharfbuzz-dev`, `libfontconfig-dev`, `libxkbcommon-dev`, `libxcb1-dev`, `libxcb-randr0-dev`, `libdbus-1-dev`, `mesa-vulkan-drivers`, `libvulkan1`, `libfuse3-dev`, `fuse3`, `libsecret-1-dev`).

## 4. Windows-Specific Invariants

- Blood `v0.0.26` marks `windows-x64` as an **experimental** target. Track Windows CI green/red status closely and document any target limitations in `SECURITY.md` and PR notes.
- Configure `git config --global core.autocrlf false` and `core.eol lf` before checkout on Windows runners.
- Enter `Enter-VsDevShell -Arch amd64 -HostArch amd64` via `vswhere.exe` and export `BLOOD_LLVM_DLL`, `BLOOD_LIBLLVM`, `BLOOD_WIN_DIRECT_LLD=1`, and `BLOOD_CPU=generic` using pinned LLVM `21.1.8`.

## 5. Verification Gates

- Run `./ssn check`, `./ssn lint`, `./ssn test`, `./ssn build`, `./ssn verify`, and `./ssn ui-verify` on Linux.
- On Windows, run `blood.exe check --all-errors`, `blood.exe lint`, `blood.exe test --all-reaching`, `.blood-bin\ssn-blueprint.exe verify`, `.blood-bin\ssn-blueprint.exe seam-audit --strict`, `.blood-bin\ssn-blueprint.exe eval-routing`, `.blood-bin\ssn-blueprint.exe audit-deps-ci --strict`, and `.blood-bin\ssn-ui-audit.exe verify`.
