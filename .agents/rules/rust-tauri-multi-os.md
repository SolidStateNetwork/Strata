# Scoped Rule: Rust & Tauri v2 Multi-OS Engineering (`src-tauri/**`)

Apply every rule below whenever creating or editing Rust code, build scripts, capabilities, or Tauri configuration under `src-tauri/`.

## 1. Cross-Platform Paths & Subprocesses
- **No hardcoded separators:** Build filesystem paths exclusively with `std::path::PathBuf`, `Path::join`, or `tauri::path::BaseDirectory` (never concatenate `/` or `\` literals).
- **Windows silent subprocesses:** Every `std::process::Command` invoking external binaries (`rclone`, driver probes, helper tools) must apply `CREATE_NO_WINDOW` (`0x0800_0000`) via `std::os::windows::process::CommandExt` inside `#[cfg(target_os = "windows")]` so desktop users never see flashing console windows.
- **Platform isolation:** Gate OS-specific imports alongside their `#[cfg(target_os = "...")]` blocks so both `ubuntu-24.04` and `windows-latest` pass `cargo clippy --all-targets -- -D warnings` with zero unused-import warnings. As Phase 2+ grows, encapsulate Linux (`FUSE3`, `SecretService`, Unix socket) and Windows (`WinFsp`, `Credential Manager / DPAPI`, authenticated loopback) behind platform-agnostic traits.

## 2. IPC, Security & Least Privilege
- **Typed IPC errors:** Return `Result<T, StrataError>` (serializable structured error enum) from `#[tauri::command]` handlers. Never call `.unwrap()` or `.expect()` on untrusted IPC inputs, filesystem operations, or subprocess outputs.
- **Zero CLI secret leakage:** Never pass passwords, OAuth tokens, or encryption keys as `rclone` command-line flags (visible in OS process lists). Pass sensitive secrets strictly via memory, stdin, environment variables scoped to the child process, or authenticated local IPC.
- **Strict CSP:** Keep `app.security.csp` in `src-tauri/tauri.conf.json` configured as a restrictive non-empty policy (never `null`).
- **Scoped capabilities:** Every capability file under `src-tauri/capabilities/*.json` must explicitly declare `"platforms": ["linux", "windows"]` and grant only the minimum required Tauri permissions.

## 3. Quality Gates
Before opening or updating a PR touching `src-tauri/**`, verify:
- `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check`
- `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`
- `cargo test --manifest-path src-tauri/Cargo.toml`
