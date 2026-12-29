# 05 - Verified Engineering Patterns (Strata Pure Blood v0.0.26)

Proven patterns implemented in this repository. Reuse these instead of inventing ad-hoc alternatives.

## 1. Capability Least Privilege (`package.blood`)

- **Source:** [`../workspace.blood`](../workspace.blood), [`../packages/strata_core/package.blood`](../packages/strata_core/package.blood)
- **Rule:** Keep pure domain logic (`strata_core`) at `caps: []` and `test_caps: []`. Declare exact `caps:` on every `Dep` edge and limit `allow_ffi: true` strictly to packages needing native OS shims or GPU rendering.

## 2. Swappable Crypto Seam (`service VaultCrypto`)

- **Source:** [`../packages/strata_vault/src/kdf_aead.blood`](../packages/strata_vault/src/kdf_aead.blood)
- **Rule:** Never invoke `std.crypto` primitives directly outside `strata_vault/src/kdf_aead.blood`. Route Argon2id, AEAD, and HMAC calls through `service VaultCrypto` (`default VaultCrypto.PureBlood`), wrap key material in `std.crypto.Secret`, and call `std.mem.volatile_zero` on stack buffers before return or error.

## 3. Sealed Config & OS Keyring (`SVCFG1` + `service Keyring`)

- **Sources:** [`../packages/strata_vault/src/sealed_config.blood`](../packages/strata_vault/src/sealed_config.blood), [`../packages/strata_vault/src/keyring.blood`](../packages/strata_vault/src/keyring.blood)
- **Rule:** Encrypt persistent configuration envelopes with `SVCFG1` bound via AAD to the keyring slot name. Store the 256-bit master key solely inside `service Keyring` (`network.solidstate.strata`) backed by C23 shims (`keyring_linux.c` / `keyring_win.c`). Zero plaintext fallback.

## 4. Centralized Secret Redaction (`redact_secrets`)

- **Sources:** [`../packages/strata_core/src/redact.blood`](../packages/strata_core/src/redact.blood), [`../packages/strata_core/src/error.blood`](../packages/strata_core/src/error.blood)
- **Rule:** Construct every user-visible error via `StrataError.new` and pass messages/remediation strings through idempotent `redact_secrets` before exposing them to logs, CLI output, or `strata_ui`.

## 5. Single-Source Dual-Theme Tokens (`strata_core.tokens`)

- **Sources:** [`../packages/strata_core/src/tokens.blood`](../packages/strata_core/src/tokens.blood), [`../DESIGN.md`](../DESIGN.md)
- **Rule:** Read all colors, luminance calculations, and WCAG 2.1 AA checks from `Palette.dark()`, `Palette.light()`, `meets_aa_text`, and `meets_aa_ui`. Never hardcode raw hex values in layout widgets.

## 6. Pure-Blood Governance & Validation (`ssn_common`)

- **Sources:** [`../packages/ssn_common/src/hygiene.blood`](../packages/ssn_common/src/hygiene.blood), [`../packages/ssn_common/src/ux_validator.blood`](../packages/ssn_common/src/ux_validator.blood), [`../packages/ssn_common/src/dev_profile.blood`](../packages/ssn_common/src/dev_profile.blood)
- **Rule:** Keep mechanical hygiene checks (secret scan, bidi/Unicode safety, personal paths, em-dash checks, `UX.md` 12-section validation, `AGENTS.md` dev profile parsing) in deterministic Pure Blood library code tested by `pkg/verify`.
