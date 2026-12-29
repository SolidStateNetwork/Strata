# 04 - Security Architecture & Zero-Knowledge Vault (`SVLT1`)

> **Status:** Active (`100% Pure Blood v0.0.26`)  
> **Primary Modules:** `packages/strata_vault/`, `packages/strata_core/src/redact.blood`, `packages/strata_providers/src/oauth_pkce.blood`

> **Important Upstream Notice (Blood `v0.0.26`):** Blood `v0.0.26` classifies `std.crypto`, `pkg/crypto`, and `pkg/tls` as **pre-alpha and unaudited**. Strata encapsulates all cryptographic primitives behind `service VaultCrypto` (`default VaultCrypto.PureBlood`) in `packages/strata_vault/src/kdf_aead.blood` so an independently audited implementation can be substituted without altering higher-level callers or container formats.

## 1. Zero-Knowledge Vault Format (`SVLT1`)

Implemented in `packages/strata_vault/src/kdf_aead.blood`:

- **40-byte encoded header (`VaultHeader`):** Carries format magic, KDF parameters, salt, and base nonce.
- **Password KDF:** Argon2id via `KdfParams.interactive()` (`16384` KiB, `2` iterations, `1` lane). `KdfParams.fast_test()` is restricted to deterministic unit tests.
- **Per-chunk authenticated encryption:**
  - Unique per-chunk nonces computed via `derive_chunk_nonce(base_nonce, idx)`.
  - Per-chunk Associated Data (`chunk_aad(hdr_digest, idx, is_final)`) binds the header digest, chunk index, and final-chunk flag to reject reordering, truncation, and cross-file splicing.
- **Filename encryption (`filename_crypt.blood`):** Encrypts and decrypts individual path segments via `VaultCrypto` without leaking directory names or hierarchy depth to cloud storage providers.

## 2. Sealed Configuration (`SVCFG1`) & OS Keyring

Implemented in `packages/strata_vault/src/sealed_config.blood` and `packages/strata_vault/src/keyring.blood`:

- **20-byte header:** 8-byte magic `"SVCFG1\x00\x01"` + 12-byte random nonce from `std.sys.Random`.
- **Slot-bound AAD:** `config_aad(header, slot)` binds ciphertext strictly to its keyring slot identifier.
- **256-bit master key storage:** Stored exclusively under `service Keyring` (`KEYRING_NAMESPACE = "network.solidstate.strata"`).
- **Minimal C23 OS-keyring FFI shims:**
  - Linux: `packages/strata_vault/c/keyring_linux.c` (runtime `dlopen` of `libsecret`, zero plaintext fallback).
  - Windows: `packages/strata_vault/c/keyring_win.c` (Credential Manager via `advapi32` and DPAPI via `crypt32`).
- If the OS keyring is unavailable, Strata **fails closed** (`VaultError.KeyringUnavailable`).

## 3. Memory Zeroization & Secret Redaction

- Key derivation and sealing wrap sensitive material in `std.crypto.Secret` (`Secret.new` -> `Secret.with_bytes` -> `Secret.wipe`).
- Fixed stack buffers are cleared on every exit and error path with `std.mem.volatile_zero`.
- Heap secret buffers returned by `Keyring` or `Random` call `bytes.zeroize()` immediately after copying or on validation failure.
- Every user-visible error message, HTTP failure, and remediation hint passes through idempotent `strata_core.redact_secrets`.

## 4. Capability Least Privilege & Supply Chain

- `strata_core` keeps `caps: []` and `test_caps: []`.
- `packages/strata_vault` is the only package declaring C23 keyring FFI symbols (`strata_keyring_probe`, `strata_keyring_set`, `strata_keyring_get`, `strata_keyring_delete`).
- All toolchain downloads are SHA-256 verified via `.blood-version`, Blood packages lock in `package.lock`, and GitHub Actions pin to 40-hex commit SHAs with `persist-credentials: false`.
