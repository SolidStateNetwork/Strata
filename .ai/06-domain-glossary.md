---
role: architect
version: "1.0"
status: active
---

# Domain Glossary & Architectural Seam Contract

## 1. Bounded Contexts & Ownership

| Context | Root Path | Public Entrypoints | Owned State & Invariants |
| :--- | :--- | :--- | :--- |
| `core` | `packages/strata_core/` | `src/lib.blood`, `src/types.blood`, `src/error.blood`, `src/tokens.blood` | Pure domain types, `StrataError`, `redact_secrets`, `ignore`, `bisync_planner`, WCAG tokens (`caps: []`) |
| `vault` | `packages/strata_vault/` | `src/lib.blood`, `src/kdf_aead.blood`, `src/sealed_config.blood`, `src/keyring.blood` | `SVLT1` chunked AEAD, `SVCFG1` sealed config, `filename_crypt`, `VaultCrypto`, OS Keyring C23 shims |
| `providers` | `packages/strata_providers/` | `src/lib.blood`, `src/backend.blood`, `src/s3.blood`, `src/webdav.blood`, `src/oauth_clouds.blood` | Native cloud backends (`memory`, S3 presets, WebDAV, Google Drive, OneDrive, Dropbox, OAuth PKCE) |
| `engine` | `packages/strata_engine/` | `src/lib.blood` | Local `pkg/bsqlite` metadata index, `pkg/watch` events, `pkg/schedule` debouncer, FUSE3 & WinFsp mounts |
| `ui` | `packages/strata_ui/` | `src/main.blood` | Native GPU 3-column cockpit (`pkg/ui` Vulkan / D3D12), 4 `UX.md` routes, 4-state views |
| `ssn-tools` | `packages/ssn_*/` | `ssn_blueprint`, `ssn_hooks`, `ssn_memory_mcp`, `ssn_ui_audit`, `ssn_common` | Governance verification, hooks, SQLite FTS5 MCP memory, token/UX/airgap audit, manager report |

## 2. Canonical Domain Terms & Avoided Synonyms

| Canonical Term | Precise Domain Definition | Avoid (Disallowed Synonyms) |
| :--- | :--- | :--- |
| **Stream Mount** | On-demand virtual drive backed by `FUSE3` (Linux) or `WinFsp` (Windows) with VFS caching and minimal local disk usage. | cloud link, shortcut drive, web folder |
| **Hybrid Smart Pinning** | Stream Mount with selected subfolders pinned locally for guaranteed offline access. | selective cache hack, mixed sync |
| **Full Offline Mirror** | Bidirectional or one-way local directory sync driven by `pkg/watch` and `strata_core.bisync_planner`. | full backup copy, clone job |
| **Zero-Knowledge Vault (`SVLT1`)** | Client-side chunked AEAD container with Argon2id key derivation and encrypted path segments (`filename_crypt`). | password folder, zip vault |
| **Sealed Config (`SVCFG1`)** | Encrypted configuration envelope bound via AAD to its `service Keyring` slot name. | plaintext config, dotenv file |
| **`VaultCrypto` Service** | Swappable Pure Blood `service` boundary isolating pre-alpha `std.crypto` primitives. | global crypto helper |
| **Remote** | A configured native cloud backend instance (`s3`, `webdav`, Google Drive, OneDrive, Dropbox, or `memory`). | cloud bucket app, account slot |
| **Conflict** | Concurrent local and remote edit requiring explicit user resolution (`Keep Local`, `Keep Cloud`, `Keep Both`). | merge error, duplicate glitch |

## 3. Layer & Entrypoint Seam Rules

- **Pure Domain Core:** `packages/strata_core` must remain side-effect-free (`caps: []`, `test_caps: []`).
- **Crypto Encapsulation Seam:** Only `packages/strata_vault/src/kdf_aead.blood` calls `std.crypto` directly; all other modules invoke `service VaultCrypto`.
- **OS Isolation Seam:** Minimal C23 OS-keyring FFI shims stay strictly inside `packages/strata_vault/c/` (`keyring_linux.c`, `keyring_win.c`).
- **UI Data Boundary:** `strata_ui` reads colors strictly from `strata_core.tokens`, formats sizes via `strata_core.format_bytes`, and displays only `redact_secrets`-filtered errors.
- **Zero Foreign Languages:** No `.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`, `pyproject.toml`, or `go.mod` files anywhere in the repo.

## 4. Rejected-Scope & Non-Goals Ledger

| Concept | Decision | Durable Technical or Product Rationale | Prior References |
| :--- | :--- | :--- | :--- |
| **Embedded Webview / Electron** | `out-of-scope` | High idle RAM and dual-runtime complexity violate Strata's native low-footprint desktop target. | `ADR-001`, `ADR-007` |
| **External CLI Daemon Coupling** | `out-of-scope` | Replaced by native Pure Blood cloud protocol backends and `SVLT1` vault modules inside one workspace. | `ADR-002`, `ADR-007` |
| **Foreign-Language Scripts** | `rejected` | All governance, hook, MCP, audit, and app logic runs as compiled Pure Blood binaries under `.blood-bin/`. | `ADR-007` |
| **Plaintext Credential Fallback** | `rejected` | If OS Keyring is unavailable, Strata fails closed rather than storing unencrypted secrets on disk. | `architecture/04` |
| **Direct `main` Pushes** | `rejected` | Bypasses multi-OS CI and review gates; all changes flow through feature branches and PRs. | `AGENTS.md` |
