# 02 - Blackbox & Security Rules (Strata Pure Blood v0.0.26)

Every contributor and AI agent must obey these non-negotiable rules before editing code or governance files.

## 1. Scoped Engineering Rules

- All `.blood` files & manifests: [`../.agents/stacks/blood.md`](../.agents/stacks/blood.md)
- Engine, vault, providers (`packages/strata_*/**`): [`../.agents/rules/blood-multi-os-engine.md`](../.agents/rules/blood-multi-os-engine.md)
- Native GPU UI & auditor (`packages/strata_ui/**`, `packages/ssn_ui_audit/**`): [`../.agents/rules/blood-gpu-ui-craft.md`](../.agents/rules/blood-gpu-ui-craft.md)

## 2. Security & Secret Handling

1. **Pre-Alpha Crypto Encapsulation:** Blood `v0.0.26` marks `std.crypto`, `pkg/crypto`, and `pkg/tls` as pre-alpha and unaudited. Keep all crypto primitives encapsulated behind `service VaultCrypto` inside `packages/strata_vault/src/kdf_aead.blood`.
2. **Zeroized Secret Handling:** Wrap key material in `std.crypto.Secret` (`with_bytes` + `wipe`). Call `std.mem.volatile_zero` on stack arrays and `bytes.zeroize()` on heap secret buffers immediately after use or on error.
3. **OS Keyring Only:** Store master keys exclusively in `service Keyring` (`network.solidstate.strata`) backed by C23 shims (`packages/strata_vault/c/keyring_linux.c` via `dlopen` `libsecret`, `packages/strata_vault/c/keyring_win.c` via `advapi32` / `crypt32`). Zero plaintext fallback.
4. **Centralized Redaction:** Route every error message, HTTP failure, and diagnostic string through `strata_core.redact_secrets`.
5. **Parameterized SQLite:** Use parameterized queries only with `pkg/bsqlite`; never concatenate user or path input into SQL strings.
6. **Clean-Room Zero-Leak Policy:** Never commit OAuth tokens, API keys, `.env*`, private keys, certificates, personal emails, or workstation paths (`/home/<user>/`, `/Users/<user>/`, `C:\Users\<user>\`).

## 3. Repository, Language & Size Budgets

- **Single-Repo Isolation:** Operate strictly inside `CWD`; never touch sibling directories (`../`).
- **Languages & Line Endings:** Chat in German; write 100% of repo files, code, comments, commits, and PR bodies in English with `LF` line endings.
- **Zero Foreign Languages:** Never introduce `.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`, `pyproject.toml`, or `go.mod`.
- **Module Budget:** Every `.blood` file must be `<= 300` lines, using `//` and `///` comments only.
- **Dual Licensing:** Product root (`LICENSE`) is `GPL-3.0-only`; `.agents/**` governance layer is `MIT` (`SolidStateNetwork`).
- **Supply Chain Hygiene:** Pin toolchain digests in `.blood-version`, lock Blood packages in `package.lock`, and pin every GitHub Action to a 40-hex commit SHA with `persist-credentials: false`.

## 4. Delivery & Memory Sync

- Never push directly to `main`, never use `--no-verify`, never force-push, and never combine `git` and `gh` ambiguously.
- Run `./ssn verify-all`, `./ssn ui-verify`, `./ssn seam-audit --strict`, `./ssn eval-routing`, and `./ssn audit-deps-ci --strict` before opening or merging a PR.
- Sync [`../memory/PROJECT_STATE.md`](../memory/PROJECT_STATE.md), [`../memory/MILESTONES.md`](../memory/MILESTONES.md), and prepend `[BB-XXX]` to [`../memory/BLACKBOX.md`](../memory/BLACKBOX.md) on behavior or architecture changes.
