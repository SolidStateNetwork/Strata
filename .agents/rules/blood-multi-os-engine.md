---
name: blood-multi-os-engine
description: "Multi-OS Pure Blood v0.0.26 engineering rules for strata_core, strata_vault, strata_providers, and strata_engine across Linux and Windows."
paths:
  - "packages/strata_*/**"
---

# Blood Multi-OS Engine Rules (`packages/strata_*/**`)

Follow these rules when editing `strata_core`, `strata_vault`, `strata_providers`, or `strata_engine`. Read [`.agents/stacks/blood.md`](../stacks/blood.md) first.

## 1. Cross-Platform Path & Process Safety

- Target **Linux** (`Wayland`/`X11`, `FUSE3`, `libsecret` / SecretService) and **Windows 10/11** (`D3D12`, `WinFsp`, Credential Manager / DPAPI) from a single Pure Blood workspace.
- Never hardcode `/` or `\` path assumptions, drive letters, or workstation-specific directories (`/home/<user>/`, `/Users/<user>/`, `C:\Users\<user>\`).
- Validate every user- or remote-supplied relative path with `strata_core.validate_relative_path`: reject empty segments, traversal (`..`), drive prefixes, null bytes, and symlinks on sensitive targets.
- Keep `packages/strata_vault/c/keyring_linux.c` and `packages/strata_vault/c/keyring_win.c` as the only C23 FFI shims in the workspace; compile cleanly with `-std=c23` and strict warnings.

## 2. Capability & Layer Seams

- **`strata_core`** (`caps: []`): Pure domain types (`RemoteConfig`, `FolderNode`, `StorageMode`, `SyncState`, `ConflictItem`), `StrataError`, `redact_secrets`, `ignore` rules, `bisync_planner`, and `tokens` (`Palette.dark()` / `Palette.light()` + WCAG contrast checks). Never add I/O, networking, or filesystem dependencies here.
- **`strata_vault`** (`caps: [.Fs, .Env]`): `SVLT1` chunked AEAD container, `SVCFG1` sealed configuration envelope, `filename_crypt`, `service VaultCrypto`, and `service Keyring`. Always wipe sensitive buffers with `std.crypto.Secret.wipe` and `std.mem.volatile_zero`.
- **`strata_providers`**: Native cloud protocol adapters (`memory_backend`, `s3` presets for AWS S3 / Cloudflare R2 / Backblaze B2 / MinIO / Wasabi / Hetzner, `webdav`, `oauth_clouds` for Google Drive / OneDrive / Dropbox, and `oauth_pkce`). Always validate URLs, enforce bounded HTTP timeouts, and map HTTP statuses through `map_http_status`.
- **`strata_engine`**: Orchestrates `pkg/bsqlite` metadata storage, `pkg/watch` filesystem observation, `pkg/walk` scanning, `pkg/schedule` debouncing, and VFS/mount coordination across FUSE3 (Linux) and WinFsp (Windows).

## 3. Security & Error Discipline

- Route every user-visible error message and remediation hint through `strata_core.redact_secrets` before exposing it to logs, CLI output, or `strata_ui`.
- Never place OAuth tokens, S3 secret keys, API keys, or vault passphrases on command lines, inside unencrypted files, or inside test fixtures.
- Fail closed on truncated headers, bad magic bytes, auth tag mismatches, unexpected HTTP status codes, and missing keyring backends.
- Parameterize every `pkg/bsqlite` query; never concatenate dynamic paths or user strings into SQL text.

## 4. Verification Before Done

- Keep every `.blood` module `<= 300` lines.
- Run `./ssn check`, `./ssn lint`, and `./ssn test` after changes.
- Exercise both positive and adversarial/boundary cases with `pkg/verify` tests (empty paths, traversal, bad magic, tampered AEAD tags, expired/revoked tokens, and secret redaction idempotence).
