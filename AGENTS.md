# AGENTS.md - AI Engineering Directive for Strata

> **Mandatory Directive:** Read and obey every rule below before taking any action in `SolidStateNetwork/Strata`.

## 1. Core Boundaries & Clean-Room OSS Standard

1. **Strict Single-Repository Isolation:** Operate 100% inside `CWD`. Never read, modify, or execute commands in sibling directories (`../`). Keep Strata a standalone open-source project (`GPL-3.0-only`) with zero references to external repositories or private networks.
2. **Language & Line-Ending Policy:** Communicate with the user in **German** in chat. Write **100% of repository files, code, comments, documentation, commits, and PR bodies in English** with `LF` line endings (Windows-native `.ps1`, `.bat`, `.cmd`, and `.wxs` use `CRLF` per `.gitattributes`).
3. **Public Clean-Room & Zero-Secret Policy:** Never commit OAuth tokens, `rclone.conf`, `.env*` files (except `.env.example`), private keys, certificates, personal email addresses, or workstation paths (`/home/<user>/`, `/Users/<user>/`, `C:\Users\<user>\`). Enforced by [`.githooks/pre-commit`](./.githooks/pre-commit) and [`.agents/scripts/verify-lexicon-completeness.mjs`](./.agents/scripts/verify-lexicon-completeness.mjs).
4. **Module Size & Typing Budgets:**
   - Frontend `.ts` / `.tsx` modules: `< 500` lines, `0` TypeScript `any` types (`npm run typecheck`).
   - Node.js `.mjs` scripts (`scripts/` and `.agents/scripts/`): `< 300` lines.
   - Rust backend (`src-tauri/`): `0` Clippy warnings (`cargo clippy --all-targets -- -D warnings`) and formatted with `cargo fmt`.

## 2. Multi-OS Architecture & Scoped Rules (Progressive Disclosure)

Strata targets **Linux** (`Wayland`/`X11`, `FUSE3`, `SecretService`, Unix domain socket) and **Windows 10/11** (`WebView2`, `WinFsp`, `Credential Manager / DPAPI`, authenticated loopback with `CREATE_NO_WINDOW`).

Read the matching scoped rule before editing files in its path:

| Path Scope | Scoped Rule | Key Contract |
| :--- | :--- | :--- |
| `src-tauri/**` | [`.agents/rules/rust-tauri-multi-os.md`](./.agents/rules/rust-tauri-multi-os.md) | `PathBuf`, `CREATE_NO_WINDOW`, `#[cfg(target_os)]` isolation, typed IPC errors, strict CSP |
| `src/**` | [`.agents/rules/desktop-ui-craft.md`](./.agents/rules/desktop-ui-craft.md) | Native desktop ergonomics, dual-theme `--strata-*` tokens, self-hosted fonts, WCAG 2.1 AA |

- **Canonical Specs & Assets:** Visual tokens live in [`DESIGN.md`](./DESIGN.md) (`v2`, "Tactile Precision Utility"); structural desktop layout and route contracts live in [`UX.md`](./UX.md) (`v1`, `npm run verify:ux`); generated assets are tracked in [`assets/manifest.json`](./assets/manifest.json).
- **Canonical Skills:** 26 skills live under `.agents/skills/` and are integrity-pinned by Merkle SHA-256 in [`skills-lock.json`](./skills-lock.json) (`npm run verify:skills`).
- **Cross-Platform Tooling:** All governance hooks, verifiers, and MCP launchers use Node.js 22 `.mjs` scripts ([`.agents/hooks.json`](./.agents/hooks.json), `scripts/init-project.mjs`). Run `npm run doctor` to inspect host readiness.
- **Enterprise DevOps Manager Trigger (`manager`):** When a session starts with `manager` or `devops-manager`, load [`.agents/skills/strata-devops-manager/SKILL.md`](./.agents/skills/strata-devops-manager/SKILL.md), remain strictly read-only on product code and Git state, run `npm run manager:audit`, deliver the executive report in German, and output the next copy-pasteable `TASK.md`.
- **Architecture & Memory:** Consult [`architecture/`](./architecture/) (`00`–`04`), [`memory/PROJECT_STATE.md`](./memory/PROJECT_STATE.md), [`memory/MILESTONES.md`](./memory/MILESTONES.md), and [`memory/BLACKBOX.md`](./memory/BLACKBOX.md) before architectural changes.

### On-Demand Skill Routing (`26` Pinned Skills)

Load only the skills matching the active task domain:

| Task Domain | Skills (`.agents/skills/<name>/SKILL.md`) |
| :--- | :--- |
| **Enterprise DevOps Manager (Read-Only Audit & `TASK.md`)** | `strata-devops-manager` |
| **Tauri v2, Rust & Multi-OS Backend** | `strata-tauri-multi-os`, `property-based-testing` |
| **`rclone rcd`, Keyring & Zero-Knowledge Security** | `strata-rclone-security`, `sharp-edges`, `differential-review` |
| **Supply Chain & GitHub Actions Auditing** | `supply-chain-risk-auditor`, `agentic-actions-auditor` |
| **Design System, UX Spec & Visual Assets** | `design-md`, `ux-md-generator`, `higgsfield-desktop-assets` |
| **React 19 UI, Motion & Browser Verification** | `vercel-react-best-practices`, `oil-motion-effect`, `oil-visual-audit` |
| **Anti-Slop Quality Filters** | `antislop`, `antislop-ui`, `antislop-human`, `antislop-copywriting`, `antislop-code`, `antislop-layoutmobile`, `antislop-pixel` |
| **Engineering Workflow, Debugging & Docs** | `oil-dev`, `systematic-debugging`, `verification-before-completion`, `beautify-github-readme`, `git-ship` |

## 3. Delivery Workflow (Feature Branch, PR & Green Multi-OS CI)

Never commit or push directly to `main`, never use `--no-verify`, and never force-push:

1. Create a focused `<type>/<slug>` branch from up-to-date `main`.
2. Implement changes inside the boundaries above. When features, architecture, or milestones change, update [`memory/PROJECT_STATE.md`](./memory/PROJECT_STATE.md) and [`memory/MILESTONES.md`](./memory/MILESTONES.md), and prepend the next sequential `[BB-XXX]` entry to [`memory/BLACKBOX.md`](./memory/BLACKBOX.md).
3. Run all verification gates locally until every command exits `0`:
   - `npm run verify:all` (`verify:lexicon`, `verify:skills`, `verify:tokens`, `verify:ux`, `typecheck`, `build`)
   - `npm run ui:verify` (headless Chrome visual, layout, and WCAG 2.1 AA audit)
   - `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check`
   - `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`
   - `cargo test --manifest-path src-tauri/Cargo.toml`
4. Push the branch, open a PR against `main` using [`.github/PULL_REQUEST_TEMPLATE.md`](./.github/PULL_REQUEST_TEMPLATE.md), wait for green Linux + Windows GitHub Actions CI, and merge via `gh pr merge --merge --delete-branch`.

## 4. Verification Before Completion

Never claim a build, lint, test, or CI check passed unless it was executed in the current turn with verified exit code `0`. Keep commits concise, English, and scoped using Conventional Commits (`<type>(<scope>): <summary>`).
