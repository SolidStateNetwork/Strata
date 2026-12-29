---
name: strata-vault-security
description: "Zero-knowledge vault, SVLT1 chunked AEAD, SVCFG1 sealed config, OS Keyring C23 shims, OAuth PKCE, secret redaction, and VaultCrypto encapsulation runbook for Strata."
license: MIT
---

# Strata Vault & Zero-Knowledge Security Runbook

Use this skill when implementing, modifying, or auditing `packages/strata_vault`, `packages/strata_core/src/redact.blood`, `packages/strata_providers/src/oauth_pkce.blood`, credential handling, or `SECURITY.md`.

## 1. Upstream Pre-Alpha Crypto Notice (Mandatory)

- Blood `v0.0.26` explicitly describes `std.crypto`, `pkg/crypto`, and `pkg/tls` as **pre-alpha and unaudited**.
- Never expose `std.crypto` primitives directly outside `packages/strata_vault/src/kdf_aead.blood`.
- Route all key derivation, AEAD sealing/opening, and HMAC operations through **`service VaultCrypto`** (`default VaultCrypto.PureBlood`) so an audited native/external provider can be swapped in without altering callers or container formats.
- Document this notice prominently in `SECURITY.md` and `architecture/04-security-and-zero-knowledge.md`.

## 2. `SVLT1` Container & `SVCFG1` Sealed Configuration

- **`SVLT1` (`kdf_aead.blood`):**
  - 40-byte encoded header (`VaultHeader`), Argon2id key derivation (`KdfParams.interactive()`: 16 MiB, 2 iterations, 1 lane; `fast_test()` strictly for deterministic unit tests).
  - Domain-separated per-chunk nonces via `derive_chunk_nonce(base_nonce, idx)`.
  - Per-chunk AAD binding header digest, chunk index, and `is_final` flag via `chunk_aad(hdr_digest, idx, is_final)` to prevent chunk reordering, truncation, and cross-file splicing.
- **`SVCFG1` (`sealed_config.blood`):**
  - 8-byte magic `"SVCFG1\x00\x01"` + 12-byte random nonce (20-byte header).
  - Bound to keyring slot name via AAD (`config_aad(header, slot)`).
  - Master key generated via `std.sys.Random.bytes(32)` and stored exclusively in `service Keyring` (`network.solidstate.strata` namespace).
- **Filename encryption (`filename_crypt.blood`):** Encrypts and decrypts individual path segments via `VaultCrypto` without leaking directory structure.

## 3. Memory Hygiene & Zeroization

- Wrap intermediate key material in `std.crypto.Secret` (`Secret.new(move raw)` -> `Secret.with_bytes` -> `Secret.wipe(move secret)`).
- Clear raw fixed arrays on every exit and error branch with `std.mem.volatile_zero(mut buf)`.
- Call `bytes.zeroize()` on heap buffers retrieved from `Keyring` or `Random` immediately after copying or on length mismatch.
- Never store passphrases, OAuth access/refresh tokens, S3 secret keys, or raw master keys in UI state, `pkg/bsqlite` plaintext tables, logs, or CLI flags.

## 4. OS Keyring Shims & Redaction

- Platform secret stores are isolated inside:
  - Linux: `packages/strata_vault/c/keyring_linux.c` (runtime `dlopen` of `libsecret`, zero plaintext fallback).
  - Windows: `packages/strata_vault/c/keyring_win.c` (Credential Manager via `advapi32` and DPAPI via `crypt32`).
- Route every error string, HTTP failure description, and diagnostic message through `strata_core.redact_secrets`.
- Verify `redact_secrets` remains idempotent and covers bearer tokens, Basic Auth headers, query parameters, URL userinfo, and secret keys.

## 5. Verification Checklist

- Confirm `packages/strata_vault/src/vault_tests.blood` covers bad magic, wrong passphrase, modified ciphertext, reordered/truncated chunks, filename round-trip, and `SVCFG1` slot mismatch.
- Run `./ssn check`, `./ssn lint`, `./ssn test`, and `./ssn audit-deps-ci --strict`.
