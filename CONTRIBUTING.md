# Contributing to Strata

Thank you for contributing to **Strata**, an open-source cloud sync and virtual drive desktop client written in **100% Pure Blood `v0.0.26`**.

---

## Architecture-First Workflow

1. **Read the Governance & Architecture Specs:**
   - [`AGENTS.md`](./AGENTS.md) and [`.agents/stacks/blood.md`](./.agents/stacks/blood.md)
   - [`architecture/00-product-vision.md`](./architecture/00-product-vision.md) through [`architecture/04-security-and-zero-knowledge.md`](./architecture/04-security-and-zero-knowledge.md)
   - [`DESIGN.md`](./DESIGN.md) (`v2`) and [`UX.md`](./UX.md) (`v1`)
2. **Check Current State:** Review [`memory/PROJECT_STATE.md`](./memory/PROJECT_STATE.md) and [`memory/MILESTONES.md`](./memory/MILESTONES.md).
3. **Zero Foreign Languages & Clean-Room Policy:**
   - Do not commit `.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`, `pyproject.toml`, or `go.mod` files. Only minimal C23 OS-keyring shims live under `packages/strata_vault/c/`.
   - Never commit OAuth tokens, API keys, `.env*`, private keys, personal emails, or local workstation paths.
   - Keep every `.blood` file `<= 300` lines with `//` and `///` comments and `LF` line endings.

---

## Toolchain Requirements

- **Blood Compiler:** Pinned `v0.0.26` (SHA-256 digests in [`.blood-version`](./.blood-version))
- **Linux (`ubuntu-24.04`):** `clang-23` / `libllvm23` / `lld-23`, Wayland/X11/Vulkan dev libs, `wgpu-native v29.0.1.1` installed under `/usr/local/{include/webgpu,lib}`, `libfuse3-dev`, `fuse3`, `libsecret-1-dev`
- **Windows 10/11 (`x86_64`, experimental Blood target):** Visual Studio C++ Build Tools (MSVC), pinned `LLVM 21.1.8`, and `WinFsp`

After cloning:

```bash
./ssn bootstrap
./ssn init
./ssn doctor
```

---

## Pull Request Checklist

- [ ] Open a PR from a focused `<type>/<slug>` branch against `main` (do not push directly to `main`, do not use `--no-verify`, do not force-push).
- [ ] `./ssn verify-all` exits `0` (`check`, `lint`, `test`, `build`, `verify`, `ui-verify`).
- [ ] `./ssn seam-audit --strict`, `./ssn eval-routing`, and `./ssn audit-deps-ci --strict` exit `0`.
- [ ] `./ssn manager --verify` exits `0`.
- [ ] No secrets, tokens, personal emails, `U+2014` em-dashes, or local workstation paths are included in the diff.
- [ ] Relevant files in `architecture/`, `memory/PROJECT_STATE.md`, `memory/MILESTONES.md`, and `memory/BLACKBOX.md` (`[BB-XXX]`) are updated if behavior or architecture changed.

By contributing to Strata, you agree that your product contributions are licensed under the **[GNU General Public License v3.0 only (`GPL-3.0-only`)](./LICENSE)**, and governance/skill contributions under `.agents/**` are licensed under **MIT**.
