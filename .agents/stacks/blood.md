---
name: blood
description: "Pure Blood v0.0.26 language, workspace, capability, and package hygiene rules for all .blood files and manifests."
paths:
  - "**/*.blood"
  - "**/package.blood"
  - "**/workspace.blood"
  - "**/blood-lint.json"
---

# Blood v0.0.26 Stack Rule

Strata and its SolidStateNetwork governance tooling are written in **100% Pure Blood `v0.0.26`**. Only minimal, platform-scoped C23 OS-keyring shims inside `packages/strata_vault/c/` cross FFI for native secret stores.

## 1. Zero Foreign Languages

- Never add `.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`, `pyproject.toml`, or `go.mod` files anywhere in the repository.
- Use Blood `package.blood` manifests, root `workspace.blood`, `package.lock`, and `./ssn` / `ssn.ps1` launchers exclusively.
- Pin the Blood toolchain, `wgpu-native`, and Windows LLVM versions in `.blood-version`.

## 2. File Size, Comments, and Formatting

- Keep every `.blood` source file at **`<= 300` lines**. Split cohesive logic into focused modules inside `src/` rather than growing monoliths.
- Use **`//`** for implementation comments and **`///`** for doc comments on public symbols only. Avoid `/* ... */` block comments and decorative banners.
- Keep line endings strictly **LF** (`\n`) and write 100% of identifiers, comments, and tests in English.
- Zero unfinished stub markers or leftover debug prints in production paths.

## 3. Core Blood `v0.0.26` Idioms

- **`let` is mutable by default:** Never invent Rust-style `let mut` bindings. Use explicit `move` when transferring ownership or calling consuming helpers.
- **String interpolation:** Use `"${a}${b}"` directly instead of manual concatenation chains when formatting messages and paths.
- **Explicit errors & effects:** Declare required capabilities with `needs { ... }` and typed failures with `fails { ... }`. Never silently swallow errors.
- **Exhaustive matching:** Match enums and `Option` values exhaustively using `.Some` / `.None` / `.Ok` / `.Err` dotted variants.

## 4. Capability Least Privilege (`caps:`)

- Declare the smallest possible `caps:` and `test_caps:` set in every `package.blood`.
- Pure domain packages like `strata_core` must keep `caps: []` and `test_caps: []`.
- Scope every `Dep { name, caps: [...] }` strictly to what the caller actually needs.
- Restrict `allow_ffi: true` and `allow_callbacks: [...]` to the exact packages that require native OS shims or GPU windowing (`strata_vault`, `strata_engine`, `strata_ui`, and `strata_providers` transitively for `strata_vault`).
- Keep root `workspace.blood` `Grant` entries minimal and auditable.

## 5. Standard & Bundled Packages

- **Secrets & Crypto:** Wrap sensitive keys in `std.crypto.Secret` (`with_bytes` + `wipe`) and clear raw stack buffers with `std.mem.volatile_zero`. Encapsulate pre-alpha `std.crypto` primitives behind `service VaultCrypto`.
- **GPU Desktop UI:** Use `pkg/ui`, `pkg/ui.app`, `pkg/ui.tokens`, `pkg/motion`, and `pkg/image` (Vulkan on Linux, D3D12 on Windows) with zero embedded webviews.
- **Local Persistence & Watching:** Use `pkg/bsqlite` (parameterized queries only) for local state and FTS5 memory, `pkg/watch` and `pkg/walk` for filesystem events, and `pkg/schedule` for debounced jobs.
- **Verification:** Use `pkg/verify` in tests and run `./ssn check`, `./ssn lint`, and `./ssn test` before shipping.
