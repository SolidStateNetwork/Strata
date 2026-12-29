---
name: blood-lang
description: "Pure Blood v0.0.26 language guide covering syntax, capabilities, error handling, ownership, module hygiene, package.blood manifests, workspace.blood grants, and ./ssn verification."
license: MIT
---

# Blood `v0.0.26` Language & Workspace Guide

Use this skill when authoring, refactoring, or debugging any `.blood` source file, `package.blood` manifest, or `workspace.blood` configuration in Strata.

## 1. Core Syntax & Semantics

- **Mutable by default:** Bind locals with `let x = 1` and reassign `x = 2`. Do not write Rust-style `let mut`.
- **Ownership & moves:** Pass `move value` when transferring ownership to consuming functions (for example `std.crypto.Secret.new(move raw)` or `Secret.wipe(move secret)`).
- **String interpolation:** Use `"${expr}"` directly for formatting strings.
- **Comments:** Use `//` for inline rationale and `///` for public doc comments. Never use `/* ... */`.
- **Visibility:** Prefix module exports with `pub` and internal helpers with `priv`.
- **Exhaustive ADTs:** Match enums and `Option` values with dotted variants (`.Some(v)`, `.None`, `.Ok(x)`, `.Err(e)`). Check single variants with `value is .Err(e)`.

## 2. Effects, Capabilities & Typed Errors

- Every side-effecting function declares `needs { ... }` and typed failures `fails { ... }`.
- Convert failing calls into values with `try { expr? }`, or propagate with `?`, or raise explicitly with `fail MyError.Variant`.
- Define swappable side-effect boundaries with `pub service MyService default MyService.Impl { ... }`.
- Keep every package's `caps:` and `test_caps:` minimal in `package.blood`:
  - Pure logic (`strata_core`): `caps: []`, `test_caps: []`.
  - Scoped dependencies: declare `Dep { name: "...", caps: [...] }` explicitly.
  - FFI flags (`allow_ffi: true`, `allow_callbacks: [...]`) require explicit justification and stay confined to OS-adapter packages (`strata_vault`, `strata_engine`, `strata_ui`).

## 3. Workspace Layout & Key Bundled Packages

- Root manifests: `workspace.blood`, `package.lock`, `blood-lint.json`, `.blood-version`.
- Toolchain wrappers: `./ssn` (Linux/POSIX) and `ssn.ps1` (Windows PowerShell).
- Key Blood stdlib & bundled packages used in Strata:
  - `std.crypto` (`Secret.new`, `Secret.with_bytes`, `Secret.wipe`, `hkdf_sha256_extract`, `hkdf_sha256_expand_into`)
  - `std.mem.volatile_zero` for clearing raw byte arrays on error or drop
  - `std.text`, `std.bytes`, `std.sys.Stdio`, `std.sys.Random`
  - `pkg/ui`, `pkg/ui.app`, `pkg/ui.tokens`, `pkg/motion`, `pkg/image`
  - `pkg/bsqlite`, `pkg/watch`, `pkg/walk`, `pkg/schedule`
  - `pkg/http`, `pkg/xml`, `pkg/mcp`, `pkg/mcp.stdio`, `pkg/color`, `pkg/verify`

## 4. Build, Lint & Test Loop

```bash
./ssn bootstrap    # Install pinned Blood 0.0.26 + wgpu-native (Linux)
./ssn check        # Typecheck and effect-check workspace (blood check --all-errors)
./ssn lint         # Lint all packages (blood lint)
./ssn test         # Run all reachable tests (blood test --all-reaching)
./ssn build        # Build all 5 binaries into .blood-bin/
./ssn verify-all   # Full check, lint, test, build, verify, and ui-verify
```

## 5. Module Budgets

- Maximum **`300` lines** per `.blood` file.
- Zero foreign-language scripts or build manifests (`.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`, `pyproject.toml`, `go.mod`).
- On Linux, `wgpu-native v29.0.1.1` headers and shared libraries must live under `/usr/local/include/webgpu` and `/usr/local/lib` (with `ldconfig`) because Blood forbids external-package `#include` paths under `$HOME/.local/...`.
