---
name: strata-tauri-multi-os
description: Multi-OS Tauri v2 and Rust Edition 2024 engineering runbook for Strata on Linux (Wayland/X11, WebKitGTK, FUSE3) and Windows 10/11 (WebView2, WinFsp, CREATE_NO_WINDOW). Use when authoring or reviewing src-tauri/ Rust modules, IPC commands, capabilities, tray lifecycle, or OS-specific mount/vault traits.
---

# Strata Tauri v2 Multi-OS Engineering Runbook

Use this skill whenever editing `src-tauri/**`, Tauri capabilities, desktop window lifecycle, or Rust-to-React IPC contracts in `SolidStateNetwork/Strata`.

## 1. Supported Platforms & Runtime Targets

| Concern | Linux (`target_os = "linux"`) | Windows 10/11 (`target_os = "windows"`) |
| :--- | :--- | :--- |
| **Webview Engine** | `WebKitGTK 4.1` (`Wayland` / `X11`) | `WebView2` (Evergreen runtime) |
| **Virtual Mount Driver** | `FUSE3` (`fusermount3`) under `~/Cloud/<Remote>` | `WinFsp` drive letters (`Z:`) or NTFS folder mount |
| **RC Daemon Transport** | Unix domain socket `$XDG_RUNTIME_DIR/strata/rc.sock` | Authenticated `127.0.0.1:<port>` loopback |
| **Credential Vault** | `org.freedesktop.secrets` (`SecretService`) | Windows Credential Manager (`CredWriteW` / DPAPI) |
| **Background Subprocesses** | Standard spawn (`Stdio::piped()` / `null()`) | `creation_flags(CREATE_NO_WINDOW)` (`0x0800_0000`) on every `Command` |
| **Paths** | `std::path::PathBuf` (never string concat `/`) | `std::path::PathBuf` (never string concat `\\`) |

## 2. Trait-Isolated OS Backends

Keep `#[cfg(target_os = "linux")]` and `#[cfg(target_os = "windows")]` strictly inside platform adapter modules—never scatter platform branches through sync, policy, or IPC business logic:

- **`MountDriver`**: `preflight_check()`, `mount(spec)`, `unmount(target)`, `is_mounted(target)`.
  - Linux adapter shells out to `fusermount3` / checks `/dev/fuse`.
  - Windows adapter probes `WinFsp` registry/driver availability and free drive letters.
- **`CredentialVault`**: `get_secret(key)`, `set_secret(key, value)`, `delete_secret(key)`.
  - Wrap values in `zeroize::Zeroizing<String>` so master config keys clear on drop.
- **`RcdTransport`**: `endpoint()`, `send_json_rpc(method, params)`, `shutdown()`.
  - Linux binds a Unix socket inside a `0700` directory with `0600` socket mode.
  - Windows binds an ephemeral loopback port authenticated with `RCLONE_RC_USER` / `RCLONE_RC_PASS`.

Every `std::process::Command` spawned on Windows **must** route through the shared `background_command()` helper that applies `CREATE_NO_WINDOW = 0x0800_0000` so background `rclone` or helper processes never flash console windows.

## 3. Typed IPC Contract & Event Throttling

- Return `Result<T, StrataError>` from every `#[tauri::command]`. Never call `.unwrap()` or `.expect()` on runtime IO, network, JSON, or filesystem results.
- Define `StrataError` as a `#[derive(Debug, Clone, Serialize, Deserialize)]` struct or tagged enum containing:
  - `code`: stable machine-readable identifier (e.g., `FUSE_MISSING`, `VAULT_LOCKED`, `RCD_UNREACHABLE`, `CONFLICT_DETECTED`).
  - `message`: concise user-safe message with all secrets redacted.
  - `recoverable`: boolean indicating whether retry/remediation is actionable.
  - `remediation`: short actionable next step (e.g., `"Install fuse3 or run strata doctor"`).
- **Telemetry Batching:** Batch and throttle high-frequency `rclone` progress/transfer events inside Rust (`>= 100ms` window) before calling `app.emit(...)` so the React 19 UI never enters re-render storms during large directory syncs.
- Validate all path inputs from IPC before touching the filesystem (reject traversal segments, null bytes, and unapproved roots).

## 4. Official Tauri v2 Plugins & Capability Scoping

Use official Tauri v2 plugins with minimal OS-scoped permissions in `src-tauri/capabilities/*.json`:

| Plugin | Purpose | Guardrail |
| :--- | :--- | :--- |
| `tauri-plugin-single-instance` | Focus existing window on relaunch | Register first in `tauri::Builder` |
| `tauri-plugin-autostart` | Launch Strata minimized at login | User toggleable; disabled in dev |
| `tauri-plugin-dialog` | Native folder picker for mirror targets | Restrict to explicit user clicks |
| `tauri-plugin-notification` | Conflict and sync completion alerts | Rate-limit burst notifications |
| `tauri-plugin-window-state` | Persist geometry across restarts | Clamp to visible monitor bounds |
| `tauri-plugin-updater` | Signed release updates | Enforce signature verification |

- Maintain strict `app.security.csp` in `src-tauri/tauri.conf.json` keeping `connect-src 'self' ipc: http://ipc.localhost` (never load remote scripts or fonts).
- Scope every capability file explicitly to `"platforms": ["linux", "windows"]`.

## 5. Window Close vs. Application Quit Lifecycle

- **Close button (`CloseRequested`):** Hide the main window to the system tray (`prevent_close()` + `window.hide()`) when background sync or mounts are active and tray mode is enabled.
- **Explicit Quit (`Tray -> Quit` / `SIGINT` / `SIGTERM`):**
  1. Pause watcher queue and flush in-flight debounced metadata.
  2. Gracefully unmount active FUSE3/WinFsp drives (`unmount/unmountAll`).
  3. Stop `rclone rcd` via `core/quit` (timeout fallback to child kill).
  4. Zeroize in-memory vault keys and exit cleanly.

## 6. Property-Based Testing & Verification Gates

- Write `proptest` suites for path normalization, `.strataignore` glob matching, conflict naming, and IPC input sanitization across POSIX and Windows path shapes (`C:\Users\<user>\Docs`, `~/Cloud/Work`).
- Run on every `src-tauri/**` change:
  ```bash
  cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
  cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
  cargo test --manifest-path src-tauri/Cargo.toml
  ```
- Both `ubuntu-24.04` and `windows-latest` CI jobs must exit `0` with zero warnings.
