# 04 - Architecture Decision Index (Strata Pure Blood v0.0.26)

Full chronological rationale and engineering logs live in [`../memory/BLACKBOX.md`](../memory/BLACKBOX.md).

## Decision Ledger

| ADR ID | Decision | Status | Source |
| :--- | :--- | :--- | :--- |
| **`ADR-001`** | Initial desktop shell foundation (historical Tauri v2 choice, superseded by `ADR-007`). | Superseded | [`../memory/BLACKBOX.md`](../memory/BLACKBOX.md) |
| **`ADR-002`** | Initial decoupled JSON-RPC daemon architecture (historical external CLI bridge, superseded by `ADR-007`). | Superseded | [`../memory/BLACKBOX.md`](../memory/BLACKBOX.md) |
| **`ADR-003`** | **Three-Mode Storage Architecture** (`Stream Mount`, `Hybrid Smart Pinning`, `Full Offline Mirror`). | Accepted | [`../memory/BLACKBOX.md`](../memory/BLACKBOX.md) |
| **`ADR-004`** | **Real-Time Filesystem Watching + Smart Debouncer** (implemented via Blood `pkg/watch` + `pkg/schedule`). | Accepted | [`../memory/BLACKBOX.md`](../memory/BLACKBOX.md) |
| **`ADR-005`** | **OS Keyring Encryption & `GPL-3.0-only` Product Licensing** (`libsecret` / Credential Manager). | Accepted | [`../memory/BLACKBOX.md`](../memory/BLACKBOX.md) |
| **`ADR-006`** | **Zero-Dependency SolidStateNetwork Blueprint v3 Governance** (MIT `.agents/` layer, SQLite FTS5 memory MCP, active hooks, 11 `ssn-*` subagents, 40-hex SHA-pinned CI; re-implemented in Pure Blood under `ADR-007`). | Accepted | `[BB-014]` in [`../memory/BLACKBOX.md`](../memory/BLACKBOX.md) |
| **`ADR-007`** | **100% Pure Blood `v0.0.26` Re-Platforming** (native `pkg/ui` Vulkan/D3D12 desktop cockpit, `SVLT1`/`SVCFG1` Vault behind `service VaultCrypto`, 5 native cloud backends, `pkg/bsqlite`, `pkg/watch`, FUSE3/WinFsp, and Pure-Blood SSN governance binaries with zero foreign-language scripts). | Accepted | `[BB-015]` in [`../memory/BLACKBOX.md`](../memory/BLACKBOX.md) |

## ADR-007 Summary

- **Context:** Multi-runtime stacks introduced heavy build/runtime complexity, webview memory overhead, external daemon coupling, and split governance scripts.
- **Decision:** Re-platform the entire Strata application and SolidStateNetwork tooling onto a single **Pure Blood `v0.0.26`** workspace (10 packages, 5 compiled binaries, minimal C23 OS-keyring shims only), while isolating pre-alpha Blood `std.crypto` behind `service VaultCrypto` and flagging experimental `windows-x64` target status transparently.
- **Consequences:** Single-language toolchain, zero webview, zero foreign-language runtime scripts, capability-scoped `package.blood` manifests, and deterministic multi-OS CI pinned by SHA-256 digests and 40-hex Action SHAs.
