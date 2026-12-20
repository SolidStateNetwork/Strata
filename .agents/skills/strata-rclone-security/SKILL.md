---
name: strata-rclone-security
description: Zero-knowledge and OS Keyring security runbook for rclone rcd, rclone crypt, OAuth PKCE flows, and secret redaction in Strata. Use when implementing or auditing daemon startup, credential storage, encryption wizards, diagnostics, or log output.
---

# Strata Rclone & Zero-Knowledge Security Runbook

Use this skill whenever implementing or reviewing `src-tauri/src/security/**`, `src-tauri/src/engine/**`, `rclone rcd` startup, `rclone crypt` vaults, OAuth onboarding, or error/log serialization.

## 1. Zero-CLI-Secret Invariant

Operating system process tables (`/proc/<pid>/cmdline`, Task Manager, `ps aux`, Sysmon) expose every command-line argument to local tooling and crash dumps.

- **Never** pass `RCLONE_CONFIG_PASS`, OAuth access/refresh tokens, S3 secret keys, WebDAV passwords, `crypt` passphrases, or RC passwords via CLI flags (`--rc-pass`, `--password-command` plaintext echo, etc.).
- **Always** inject secrets via child process environment variables (`Command::env(...)`) or authenticated RC JSON-RPC request bodies over a hardened local transport (or encrypted stdin pipes where supported).
- Never persist plaintext `rclone.conf` files to disk or log spawned command environments.

## 2. `rclone rcd` Local Transport Hardening

`rclone rcd` grants privileged filesystem access; treat it as a high-value local boundary.

- **Forbidden Flag:** Never launch `rclone rcd` with `--rc-no-auth`.
- **Linux (Unix Domain Socket):**
  - Create runtime directory `$XDG_RUNTIME_DIR/strata/` with permissions `0700` (verify ownership matches current UID; reject symlink targets).
  - Bind socket at `$XDG_RUNTIME_DIR/strata/rc.sock` and enforce mode `0600`.
  - Remove stale sockets safely before rebinding after verifying no live Strata PID owns them.
- **Windows (Authenticated Loopback):**
  - Bind strictly to `127.0.0.1:0` or an ephemeral port selected at runtime (never `0.0.0.0`).
  - Generate ephemeral 256-bit CSPRNG credentials on every daemon launch using a cryptographic RNG (`OsRng` / `getrandom`).
  - Supply credentials via `RCLONE_RC_USER` and `RCLONE_RC_PASS` environment variables only.
  - Validate `Host` / socket binding boundaries to prevent SSRF or cross-process localhost hijacking.

## 3. OS Keyring Sealing

Store the 256-bit AES master configuration key (`RCLONE_CONFIG_PASS`) exclusively in the native OS credential vault:

- **Linux:** `org.freedesktop.secrets` via `SecretService` (GNOME Keyring, KDE KWallet, KeePassXC).
- **Windows:** Windows Credential Manager (`CredWriteW` / DPAPI-protected).
- Use a dedicated service namespace (`network.solidstate.strata`) and explicit key identifiers (no dynamic shell evaluation).
- Surface a typed `StrataError` (`KEYRING_UNAVAILABLE`) with clear remediation if no SecretService daemon is unlocked on Linux; never silently downgrade to plaintext disk storage.

## 4. `rclone crypt` Memory Zeroization

Zero-knowledge vaults wrap target folders with `NaCl SecretBox` (`XSalsa20/Poly1305`) for file content and `EME` (AES) for file/directory names.

- Wrap passphrases and salts in `zeroize::Zeroizing<String>` (or `Zeroizing<Vec<u8>>`) on the Rust backend immediately after deserialization.
- In the React frontend, wipe passphrase/salt fields from component state immediately on modal submit, cancel, or unmount—never persist them in Zustand global store, `localStorage`, `sessionStorage`, or URL query params.
- Never log obscured (`rclone obscure`) or raw crypt keys; `rclone`'s obscuring is reversible obfuscation, not encryption.

## 5. OAuth PKCE Loopback Validation

When adding cloud remotes (Google Drive, OneDrive, Dropbox):

- Use Authorization Code Flow with **PKCE (`S256`)** and a cryptographically random `state` parameter.
- Bind the temporary callback listener strictly to `127.0.0.1:<ephemeral-port>` with a short idle timeout (`<= 120s`) and shut it down immediately after receiving the first matching callback.
- Reject mismatched `state` values, display a minimal self-contained local confirmation page (no external scripts/CDNs), and seal resulting tokens immediately inside the encrypted `rclone.conf`.

## 6. Mandatory Secret & Token Redaction

Apply a single centralized redactor across logs, telemetry streams, panic hooks, exported diagnostics, and `StrataError.message` payloads:

- Scrub fields matching `password`, `passphrase`, `salt`, `token`, `refresh_token`, `access_token`, `secret`, `authorization`, `cookie`, `rc_pass`, `RCLONE_CONFIG_PASS`.
- Mask redacted values consistently as `<REDACTED>`.
- Use synthetic placeholder fixtures only (`vault@example.org`, `/home/<user>/Cloud`, `C:\Users\<user>\Cloud`, `<REDACTED>`) in tests, docs, and examples.

## 7. Security Audit Checklist

Before merging changes touching engine startup, credentials, or vault UX:

- [ ] No secret passed on CLI argv or written to plaintext disk.
- [ ] No `--rc-no-auth` or `0.0.0.0` RC bind anywhere in the repo.
- [ ] Linux socket dir `0700`, socket `0600`, no symlink following.
- [ ] Passphrases wrapped in `Zeroizing` and cleared from React state on modal close.
- [ ] Redaction unit tests cover nested JSON errors and raw stderr lines.
