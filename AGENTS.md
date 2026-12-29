# AGENTS.md - AI Engineering Directive for Strata

> **Mandatory Directive:** Read and obey every rule below before taking any action in `SolidStateNetwork/Strata`.

## 1. Core Boundaries & Clean-Room OSS Standard

1. **Strict Single-Repository Isolation:** Operate 100% inside `CWD`. Never read, modify, or execute commands in sibling directories (`../`). Keep Strata standalone with zero references to external private repositories.
2. **Dual Licensing Boundary:** Root product license ([`LICENSE`](./LICENSE)) is **`GPL-3.0-only`**; the `.agents/**` governance, hook, MCP, subagent, and skill layer is **MIT** (`SolidStateNetwork`).
3. **Language & Line-Ending Policy:** Chat with the user in **German**. Write **100% of repository files, code, comments, documentation, commits, and PR bodies in English** with `LF` line endings.
4. **Zero Foreign Languages:** Strata is **100% Pure Blood `v0.0.26`**. Never introduce `.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`, `pyproject.toml`, or `go.mod` files. Only minimal C23 OS-keyring FFI shims live inside `packages/strata_vault/c/`.
5. **Clean-Room & Zero-Secret Policy:** Never commit OAuth tokens, API keys, `.env*` files, private keys, certificates, personal email addresses, or workstation paths (`/home/<user>/`, `/Users/<user>/`, `C:\Users\<user>\`). Avoid `U+2014` em-dashes in repo files.
6. **Module Size & Hygiene Budgets:**
   - Every `.blood` file: **`<= 300` lines**, `//` and `///` comments only, `let` mutable by default, `"${a}${b}"` interpolation.
   - Minimal `caps:` and `test_caps:` in every `package.blood` (`strata_core` keeps `caps: []`).
   - Encapsulate pre-alpha Blood `std.crypto` primitives strictly behind `service VaultCrypto` inside `packages/strata_vault/src/kdf_aead.blood`.

## 2. Architecture, Governance & Scoped Rules

Strata targets **Linux** (`Wayland`/`X11`, Vulkan via `wgpu-native v29.0.1.1`, `FUSE3`, `libsecret`) and **Windows 10/11** (`D3D12`, `WinFsp`, Credential Manager / DPAPI; Blood `windows-x64` is experimental).

Read the matching scoped rule before editing files in its path:

| Path Scope | Scoped Rule | Key Contract |
| :--- | :--- | :--- |
| `**/*.blood`, `**/package.blood`, `workspace.blood` | [`.agents/stacks/blood.md`](./.agents/stacks/blood.md) | Zero foreign languages, `<= 300` lines, `caps:` least privilege, `std.crypto.Secret` |
| `packages/strata_*/**` | [`.agents/rules/blood-multi-os-engine.md`](./.agents/rules/blood-multi-os-engine.md) | Multi-OS path safety, `VaultCrypto`, `redact_secrets`, `pkg/bsqlite`, `pkg/watch` |
| `packages/strata_ui/**`, `packages/ssn_ui_audit/**` | [`.agents/rules/blood-gpu-ui-craft.md`](./.agents/rules/blood-gpu-ui-craft.md) | Native `pkg/ui` GPU rendering, `strata_core.tokens`, WCAG 2.1 AA, 4-state views |

- **Bridge Contracts & Memory:** Start with [`.ai/01-architecture.md`](./.ai/01-architecture.md) through [`.ai/06-domain-glossary.md`](./.ai/06-domain-glossary.md), backed by [`architecture/`](./architecture/) (`00`-`04`), [`DESIGN.md`](./DESIGN.md) (`v2`), [`UX.md`](./UX.md) (`v1`), [`memory/PROJECT_STATE.md`](./memory/PROJECT_STATE.md), [`memory/MILESTONES.md`](./memory/MILESTONES.md), and [`memory/BLACKBOX.md`](./memory/BLACKBOX.md).
- **Active Hooks & Pure-Blood Tooling:** [`.agents/hooks.json`](./.agents/hooks.json) invokes `.blood-bin/ssn-hooks` for `SessionStart`, `PreToolUse`, and `Stop`. `./ssn` wraps `.blood-bin/ssn-blueprint`, `.blood-bin/ssn-ui-audit`, `.blood-bin/ssn-hooks`, `.blood-bin/ssn-memory-mcp`, and `.blood-bin/strata`.
- **Local Memory MCP:** Configured in `.mcp.json`, `.vscode/mcp.json`, `.cursor/mcp.json`, and `opencode.json` pointing to `.blood-bin/ssn-memory-mcp` (`pkg/mcp` + `pkg/bsqlite` FTS5).
- **11 Subagents (`.agents/agents/ssn-*.md`):** `ssn-explorer`, `ssn-architect`, `ssn-planner`, `ssn-tdd-guide`, `ssn-build-fixer`, `ssn-code-reviewer`, `ssn-security-reviewer`, `ssn-spec-miner`, `ssn-product-skeptic`, `ssn-finding-verifier`, `ssn-finding-reporter`.
- **Enterprise DevOps Manager Trigger (`manager`):** When a session starts with `manager` or `devops-manager`, load [`.agents/skills/strata-devops-manager/SKILL.md`](./.agents/skills/strata-devops-manager/SKILL.md), stay read-only on product code and Git state, run `./ssn manager` and `./ssn manager --verify`, report in German, and output the next copy-pasteable `TASK.md`.
- **Supply Chain Hygiene:** Toolchain digests live in `.blood-version`, Blood dependencies lock in `package.lock`, and every GitHub Action is pinned to a 40-hex commit SHA with `persist-credentials: false`.

### On-Demand Skill Routing (`14` Bundled MIT Skills)

| Task Domain | Skills (`.agents/skills/<name>/SKILL.md`) |
| :--- | :--- |
| **Blood `v0.0.26` Language & Workspace** | `blood-lang` |
| **Multi-OS Engine & Vault Security** | `strata-blood-multi-os`, `strata-vault-security`, `ssn-security` |
| **DevOps Manager (Read-Only Audit & `TASK.md`)** | `strata-devops-manager` |
| **Engineering Workflow & Shipping** | `ssn-dev`, `ssn-ship` |
| **Design System, UX Spec & Motion** | `ssn-design`, `ssn-ux`, `ssn-motion` |
| **Visual Verification, Assets & Documentation** | `ssn-visual-audit`, `ssn-canvas`, `ssn-docs`, `higgsfield-desktop-assets` |

## 3. Delivery Workflow (Feature Branch, PR & Green Multi-OS CI)

Never commit or push directly to `main`, never use `--no-verify`, never force-push, and never combine `git` and `gh` ambiguously:

1. Create a focused `<type>/<slug>` branch from up-to-date `main`.
2. Implement changes inside the boundaries above. Sync [`memory/PROJECT_STATE.md`](./memory/PROJECT_STATE.md), [`memory/MILESTONES.md`](./memory/MILESTONES.md), and prepend `[BB-XXX]` to [`memory/BLACKBOX.md`](./memory/BLACKBOX.md) when behavior or architecture changes.
3. Run verification gates locally until every command exits `0`:
   - `./ssn verify-all` (`check`, `lint`, `test`, `build`, `verify`, `ui-verify`)
   - `./ssn seam-audit --strict`
   - `./ssn eval-routing`
   - `./ssn audit-deps-ci --strict`
   - `./ssn manager --verify`
4. Push the branch, open a PR against `main` using [`.github/PULL_REQUEST_TEMPLATE.md`](./.github/PULL_REQUEST_TEMPLATE.md), wait for green `blood-linux` and `blood-windows` CI, and merge via `gh pr merge --merge --delete-branch`.

## 4. Verification Before Completion

Never claim a build, lint, test, or CI check passed unless it was executed in the current turn with verified exit code `0`. Use Conventional Commits (`<type>(<scope>): <summary>`).

## 5. Dev profile
- `quick-test`: `./ssn check`
- `full-test`: `./ssn verify-all && ./ssn ui-verify`
- `merge-gate`: `./ssn verify-all && ./ssn ui-verify`
- `high-risk`: `workspace.blood`, `package.lock`, `.blood-version`, `.agents/hooks.json`, `.github/workflows/**`, `packages/strata_vault/**`
- `file-limit`: `300`
