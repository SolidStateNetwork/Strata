# Security Policy

## Upstream Pre-Alpha & Experimental Target Notices (Blood `v0.0.26`)

Before using Strata for sensitive production workloads, review two upstream toolchain disclosures from Blood `v0.0.26`:

1. **Pre-Alpha / Unaudited Cryptography (`std.crypto`, `pkg/crypto`, `pkg/tls`):** Blood `v0.0.26` explicitly describes its built-in cryptography and TLS packages as **pre-alpha and unaudited**. To eliminate tight coupling and allow drop-in replacement with an independently audited cryptographic implementation, Strata encapsulates all vault key derivation, AEAD sealing/opening, and HMAC operations behind **`service VaultCrypto`** (`default VaultCrypto.PureBlood`) inside `packages/strata_vault/src/kdf_aead.blood`.
2. **Experimental Windows Target (`windows-x64`):** Blood `v0.0.26` classifies `windows-x64` as an **experimental** target. Windows builds are continuously exercised via the `blood-windows` CI job, and platform limitations should be evaluated carefully prior to production deployment.

---

## Core Security Architecture

See [`architecture/04-security-and-zero-knowledge.md`](./architecture/04-security-and-zero-knowledge.md) for the full design:

1. **Client-Side Zero-Knowledge Vault (`SVLT1`):** File contents use Argon2id (`KdfParams.interactive()`) and per-chunk authenticated encryption with domain-separated nonces and AAD binding header digest, chunk index, and `is_final`. Path segments are encrypted via `filename_crypt.blood`.
2. **Sealed Configuration (`SVCFG1`) & OS Keyring Only:** Master configuration keys (`256-bit` random via `std.sys.Random`) are stored strictly in `service Keyring` (`network.solidstate.strata`) backed by minimal C23 shims:
   - Linux: `packages/strata_vault/c/keyring_linux.c` (runtime `dlopen` of `libsecret`, **zero plaintext fallback**).
   - Windows: `packages/strata_vault/c/keyring_win.c` (Credential Manager via `advapi32` and DPAPI via `crypt32`).
3. **In-Memory Zeroization:** Sensitive key material is wrapped in `std.crypto.Secret` (`with_bytes` + `wipe`), stack buffers are cleared with `std.mem.volatile_zero`, and heap secret buffers are zeroized immediately after use or on error.
4. **Centralized Secret Redaction:** User-facing errors, HTTP status messages, and remediation hints pass through idempotent `strata_core.redact_secrets`.
5. **Capability Least Privilege & Zero Telemetry:** Every `package.blood` declares minimal `caps:` (`strata_core` uses `caps: []`). Strata collects zero analytics and does not phone home.
6. **Supply Chain Pinning:** Toolchain digests are SHA-256 pinned in `.blood-version`, dependencies lock in `package.lock`, and every GitHub Action in `.github/workflows/ci.yml` is pinned to a 40-hex commit SHA with `persist-credentials: false`.

---

## Reporting a Vulnerability

If you discover a security vulnerability in Strata:

1. **Do NOT open a public GitHub issue** if the defect could put users' credentials or data at risk.
2. Use **GitHub Private Vulnerability Reporting** (`Security` tab -> `Report a vulnerability`) on the [`SolidStateNetwork/Strata`](https://github.com/SolidStateNetwork/Strata/security) repository.
3. Include reproduction steps, affected OS (Linux / Windows), affected package, and potential impact. We acknowledge reports within 48 hours.
