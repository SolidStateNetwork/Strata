# 01 - Tech Stack & Workspace Monorepo (Pure Blood v0.0.26)

> **Status:** Active  
> **Toolchain Pin:** [`.blood-version`](../.blood-version) (`Blood 0.0.26`, `wgpu-native v29.0.1.1`, Windows `LLVM 21.1.8`)

## 1. Why 100% Pure Blood `v0.0.26`

- **Single-language workspace:** Application logic, native GPU UI, cloud protocol backends, vault cryptography, governance verifiers, lifecycle hooks, and the local FTS5 memory MCP server all compile from one Blood workspace ([`../workspace.blood`](../workspace.blood)).
- **Explicit capability security:** Every `package.blood` declares least-privilege `caps:` and `test_caps:`. Pure domain code (`strata_core`) has `caps: []`.
- **Native GPU rendering:** `pkg/ui` targets **Vulkan** (`wgpu-native v29.0.1.1`) on Linux and **D3D12** on Windows with zero embedded webview.
- **Minimal native boundary:** Only two small C23 OS-keyring FFI shims exist under `packages/strata_vault/c/` (`keyring_linux.c`, `keyring_win.c`).
- **Pre-alpha transparency:** Blood `v0.0.26` marks `windows-x64` as **experimental** and `std.crypto`/`pkg/crypto`/`pkg/tls` as **pre-alpha and unaudited**. See [`../SECURITY.md`](../SECURITY.md).

## 2. Workspace Layout (10 Packages)

```text
Strata/
├── workspace.blood                 # 10 workspace members + minimal Grant rules
├── package.lock                    # Locked Blood dependencies
├── blood-lint.json                 # Workspace lint configuration
├── .blood-version                  # SHA-256 pinned toolchain digests
├── ssn / ssn.ps1                   # Cross-platform task runners
├── scripts/
│   ├── bootstrap-blood.sh          # Linux/POSIX toolchain + 5-binary builder
│   └── bootstrap-blood.ps1         # Windows MSVC/LLVM toolchain + builder
└── packages/
    ├── strata_core/                # Pure domain types, errors, redaction, ignore, bisync, tokens
    ├── strata_vault/               # SVLT1, SVCFG1, filename_crypt, VaultCrypto, Keyring + C23 shims
    ├── strata_providers/           # Native cloud backends (memory, S3, WebDAV, OAuth clouds, PKCE)
    ├── strata_engine/              # pkg/bsqlite index, pkg/watch, pkg/walk, pkg/schedule, mounts
    ├── strata_ui/                  # Native GPU 3-column desktop cockpit (.blood-bin/strata)
    ├── ssn_common/                 # Shared hygiene, UX, JSON, dev-profile, path, secret validators
    ├── ssn_blueprint/              # verify, seam-audit, eval-routing, audit-deps-ci, init, doctor, clean, manager
    ├── ssn_hooks/                  # SessionStart, PreToolUse, Stop guardrails
    ├── ssn_memory_mcp/             # SQLite FTS5 local memory MCP server (pkg/mcp + pkg/bsqlite)
    └── ssn_ui_audit/               # Token/contrast/airgap verifier and offline canvas renderer
```

## 3. Compiled Artifacts (`.blood-bin/`)

Running `./ssn build` produces 5 native binaries (gitignored):

1. `.blood-bin/strata` (`strata_ui.main`)
2. `.blood-bin/ssn-blueprint` (`ssn_blueprint.main`)
3. `.blood-bin/ssn-hooks` (`ssn_hooks.main`)
4. `.blood-bin/ssn-memory-mcp` (`ssn_memory_mcp.main`)
5. `.blood-bin/ssn-ui-audit` (`ssn_ui_audit.main`)

## 4. Capability Discipline & Grants

- `strata_core`: `caps: []`, `test_caps: []`
- `strata_vault`: `caps: [.Fs, .Env]`, `test_caps: [.Fs, .Env, .Random]`, explicit `ffi` block for C23 keyring shims
- `strata_providers`: `caps: [.Fs, .Net, .Process, .Clock, .Random, .Scheduler, .Env]`
- `strata_engine`: adds `.Stdio`, `.Db` for `pkg/bsqlite` and mount orchestration
- `strata_ui`: adds `ui`, `ui.app`, `ui.tokens`, `motion`, `image`
- Root `workspace.blood` grants are audited on every PR via `./ssn seam-audit --strict`.

## 5. Module Budgets

- Every `.blood` file: `<= 300` lines.
- Comments: `//` and `///` only; `LF` line endings.
- Zero foreign-language files (`.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`, `pyproject.toml`, `go.mod`).
