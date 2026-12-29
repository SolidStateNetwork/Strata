---
name: ssn-security
description: "Security audit and hardening for secure defaults, diff-focused vulnerability review, auth and input validation, cryptography hygiene, capability least privilege, property-based testing, and SHA-pinned GitHub Actions."
license: MIT
---

# SSN Security Audit and Hardening

Use this skill when modifying authentication, authorization, cryptography, `package.blood` capability grants, FFI shims, file I/O, untrusted input parsing, lockfiles, or GitHub Actions workflows. For Strata-specific vault and keyring details, pair with `.agents/skills/strata-vault-security/SKILL.md`.

## 1. Secure Defaults and Input Boundaries

- Fail closed on malformed, missing, oversized, or ambiguous input.
- Avoid shell interpolation of untrusted data; validate argv boundaries strictly.
- Validate relative paths with `strata_core.validate_relative_path`: reject traversal (`..`), drive prefixes, null bytes, and symbolic links on sensitive targets.
- Use parameterized queries exclusively for `pkg/bsqlite`; never concatenate untrusted strings into SQL text.
- Keep secrets strictly in OS keyring (`service Keyring`) or environment variables. Never print, commit, or embed credentials in logs, CLI arguments, or tests.

## 2. Diff-Focused Security Audit

Prioritize the attack surface touched by the current diff:

1. Entrypoints: CLI flags, `strata_ui` handlers, `ssn-memory-mcp` JSON-RPC tools, `ssn-hooks` validators, HTTP/WebDAV/S3 parsers, and `SVLT1`/`SVCFG1` decoders.
2. Trust boundaries: user input, repository files, remote cloud metadata, XML/JSON responses, and CI event payloads.
3. Privilege transitions: `caps:` expansions in `package.blood`, `Grant` rules in `workspace.blood`, `allow_ffi: true`, `allow_callbacks`, file writes, and credential persistence.
4. Cryptography: isolate pre-alpha Blood `std.crypto` primitives strictly behind `service VaultCrypto`, wrap keys in `std.crypto.Secret`, and wipe stack arrays with `std.mem.volatile_zero`.

## 3. Property-Based & Adversarial Testing for Security Invariants

For parsers, validators, path normalizers, and vault codecs, test invariants across edge cases via `pkg/verify`:

- Empty strings, max-length payloads, control characters, bidi overrides, zero-width scalars, null bytes, and duplicate keys.
- Case variants, trailing slashes, encoded separators, and relative parent escapes.
- Idempotence and round-trip stability on `redact_secrets` and path canonicalization.

## 4. False-Positive Filtering

Before reporting a security issue, verify reachability and exploitability:

- Trace whether untrusted input actually reaches the sink without prior validation.
- Distinguish test fixtures and documentation examples from executable paths.
- Keep blocking findings when disproof is uncertain; state exact exploit preconditions and concrete remediation.

## 5. Supply-Chain and CI Action Hardening

Run the Pure Blood static dependency and GitHub Actions auditor:

```bash
./ssn audit-deps-ci --strict
```

Key checks performed:

- Foreign-language files or manifests (`.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`, `pyproject.toml`, `go.mod`).
- `package.lock` integrity and pinned toolchain SHA-256 digests in `.blood-version`.
- `pull_request_target` or `workflow_run` jobs checking out untrusted pull request head refs.
- GitHub Actions `uses:` references not pinned to a 40-hex commit SHA.
- Checkout steps missing `persist-credentials: false`.
