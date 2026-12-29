# 01 - Architecture Contract (Strata Pure Blood v0.0.26)

Strata is a **100% Pure Blood `v0.0.26`** desktop cloud sync and virtual drive client targeting **Linux** (`Wayland`/`X11`, Vulkan via `wgpu-native v29.0.1.1`, `FUSE3`, `libsecret`) and **Windows 10/11** (`D3D12`, `WinFsp`, Credential Manager / DPAPI).

## 1. Workspace Package Graph

All 10 workspace members are declared in [`../workspace.blood`](../workspace.blood) and locked in [`../package.lock`](../package.lock).

| Package | Role | Key Dependencies & Caps |
| :--- | :--- | :--- |
| `packages/strata_core` | Pure domain types, `StrataError`, `redact_secrets`, `ignore`, `bisync_planner`, dual-theme `tokens` | `color`, `ui.tokens` (`caps: []`, `test_caps: []`) |
| `packages/strata_vault` | `SVLT1` chunked AEAD, `SVCFG1` sealed config, `filename_crypt`, `service VaultCrypto`, `service Keyring` | `strata_core`, C23 OS-keyring shims (`caps: [.Fs, .Env]`) |
| `packages/strata_providers` | Native cloud backends (`memory_backend`, `s3`, `webdav`, `oauth_clouds`, `oauth_pkce`, `http_helpers`) | `strata_core`, `strata_vault`, `http`, `xml` |
| `packages/strata_engine` | Local index, file watching, scheduling, mount orchestration (`FUSE3` / `WinFsp`) | `strata_core`, `strata_vault`, `strata_providers`, `bsqlite`, `walk`, `watch`, `schedule` |
| `packages/strata_ui` | Native GPU 3-column cockpit (`files`, `activity`, `onboarding`, `settings`), zero webview | `strata_*`, `ui`, `ui.app`, `ui.tokens`, `motion`, `image` |
| `packages/ssn_common` | Shared validators (`hygiene`, `ux_validator`, `dev_profile`, `json_validator`, `parsers`, `paths`, `secrets`) | Stdlib only (`caps: [.Fs, .Env, .Clock]`) |
| `packages/ssn_blueprint` | Governance verifier, `seam-audit`, `eval-routing`, `audit-deps-ci`, `init`, `doctor`, `clean`, `manager` | `ssn_common` |
| `packages/ssn_hooks` | `SessionStart`, `PreToolUse`, and `Stop` lifecycle guardrails | `ssn_common` |
| `packages/ssn_memory_mcp` | Zero-dependency SQLite FTS5 local memory MCP server | `ssn_common`, `mcp`, `mcp.stdio`, `bsqlite` |
| `packages/ssn_ui_audit` | Design token, contrast, offline airgap, `UX.md` verifier, and `canvas` renderer | `ssn_common`, `strata_core`, `http` |

## 2. Compiled Binaries (`.blood-bin/`)

`./ssn build` (via `scripts/bootstrap-blood.sh` or `scripts/bootstrap-blood.ps1`) outputs 5 native executables:

- `.blood-bin/strata` (`strata_ui.main`)
- `.blood-bin/ssn-blueprint` (`ssn_blueprint.main`)
- `.blood-bin/ssn-hooks` (`ssn_hooks.main`)
- `.blood-bin/ssn-memory-mcp` (`ssn_memory_mcp.main`)
- `.blood-bin/ssn-ui-audit` (`ssn_ui_audit.main`)

## 3. Authoritative Specs

- Product & stack: [`../architecture/00-product-vision.md`](../architecture/00-product-vision.md), [`../architecture/01-tech-stack-and-monorepo.md`](../architecture/01-tech-stack-and-monorepo.md)
- Engine & sync modes: [`../architecture/02-rclone-engine-and-vfs-architecture.md`](../architecture/02-rclone-engine-and-vfs-architecture.md), [`../architecture/03-sync-and-mirror-modes.md`](../architecture/03-sync-and-mirror-modes.md)
- Security & vault: [`../architecture/04-security-and-zero-knowledge.md`](../architecture/04-security-and-zero-knowledge.md), [`../SECURITY.md`](../SECURITY.md)
- Visual & UX contracts: [`../DESIGN.md`](../DESIGN.md) (`v2`), [`../UX.md`](../UX.md) (`v1`)
