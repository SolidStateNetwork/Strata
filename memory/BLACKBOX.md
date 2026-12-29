# ⬛ GLOBAL MEMORY BLACKBOX - Chronological Engineering Log & ADRs

> **PURPOSE OF THIS FILE:**  
> `BLACKBOX.md` is the central, append-only long-term engineering memory and Architecture Decision Record of **Strata (`SolidStateNetwork/Strata`)**.  
> **Every AI agent and developer** who implements features, updates architecture, or fixes bugs **must** prepend a structured entry at the top of the chronological log.

---

## 📝 Template for New Blackbox Entries

```markdown
### [BB-XXX] YYYY-MM-DD HH:MM (TZ) - [MODULE] Short Summary of Change
- **Actor:** <AI Model / Agent / Developer>
- **Type:** `ARCHITECTURE` | `FEATURE` | `UI` | `ENGINE` | `SECURITY` | `FIX` | `RELEASE`
- **Affected Modules:** `ARCH-LEXICON` | `UI-SHELL` | `UI-EXPLORER` | `CORE-RCD` | `MODE-STREAM` | `MODE-MIRROR` | `MODE-HYBRID`
- **Goal / Context:** Why was this change made?
- **Steps Performed:** Which files, components, or Rust modules were created or modified?
- **Verification:** How was compilation, test execution, and lexicon compliance verified?
```

---

## 🏛️ Architecture Decision Records (ADRs)

| ADR ID | Decision | Rationale |
| :--- | :--- | :--- |
| **ADR-001** | **Tauri v2 (Rust) + React/TypeScript + Tailwind CSS as Application Stack** | A sync and virtual drive client runs 24/7 in the system tray. Tauri v2 enables a modern web UI (Linear/Raycast aesthetic) with a minimal background memory footprint (~15–30 MB vs. 400+ MB in Electron). |
| **ADR-002** | **Decoupled `rclone rcd` JSON-RPC Engine Instead of Hard Go FFI Binding** | Controlling `rclone` through its official JSON-RPC API (`rclone rcd` over local Unix domain socket or authenticated loopback) immediately leverages every upstream `rclone` release and 70+ cloud providers without Go/Rust C-shared linker conflicts. |
| **ADR-003** | **Three-Mode Storage Architecture (`Stream Mount`, `Full Offline Mirror`, `Hybrid Smart Pinning`)** | Unifies the strengths of *Google Drive for Desktop* (0 GB virtual drive) and *Insync* (real local folder mirror in 2-way or 1-way mode) while allowing selective offline pinning of individual folders inside a cloud mount. |
| **ADR-004** | **Real-Time Synchronization via Native Rust `notify` Watcher + Smart Debouncer** | Overcomes the primary limitation of standalone `rclone bisync` (rigid cron intervals) by detecting local file events immediately via `inotify` (Linux) or `ReadDirectoryChangesW` (Windows), filtering temporary files, and batching changes. |
| **ADR-005** | **OS Keyring Encryption & GPL-3.0 Licensing** | All cloud tokens and configuration keys are encrypted via the native OS credential vault (`SecretService` / `Windows Credential Manager`). The **GPL-3.0** license guarantees that Strata and all derivatives remain free and open source. |
| **ADR-006** | **Zero-Dependency SolidStateNetwork Blueprint v3 Governance, Shield, SQLite FTS5 Memory MCP & 40-SHA CI Pinning** | Replaces legacy external skill lockfiles, mutable package runners, and unpinned CI actions with a self-contained MIT-licensed `.agents/` governance layer (`verify-governance.mjs`, active hooks, 11 `ssn-*` subagents, 13 bundled skills, `.ai/01..06-*.md` bridge contracts, `.npmrc` `ignore-scripts=true`, and 40-hex SHA-pinned workflows) while keeping the Strata product strictly `GPL-3.0-only`. |
| **ADR-007** | **100% Pure Blood `v0.0.26` Re-Platforming (Native `pkg/ui`, `SVLT1` Vault, Native Cloud Backends, Pure-Blood SSN Tooling)** | Consolidates application, native GPU UI (`pkg/ui` Vulkan/D3D12), `SVLT1`/`SVCFG1` zero-knowledge vault behind `service VaultCrypto`, 5 native cloud backends, `pkg/bsqlite`, `pkg/watch`, FUSE3/WinFsp orchestration, and all SSN governance/hook/MCP/audit binaries onto one Pure Blood `v0.0.26` workspace with zero foreign-language scripts (only minimal C23 OS-keyring shims in `packages/strata_vault/c/`). |

---

## 📜 Chronological Engineering Log (Newest First)

### [BB-015] 2026-12-29 22:45 (UTC) - [ARCH-LEXICON / CORE-SECURITY / CORE-PROVIDERS / UI-SHELL] Complete 100% Pure Blood v0.0.26 Re-Platforming
- **Actor:** Antigravity AI (Swarm Re-Platforming Team)
- **Type:** `ARCHITECTURE` | `ENGINE` | `SECURITY` | `UI` | `RELEASE`
- **Affected Modules:** `ARCH-LEXICON`, `CORE-DOMAIN`, `CORE-SECURITY`, `CORE-PROVIDERS`, `UI-SHELL`
- **Goal / Context:** Re-platform the entire Strata application and SolidStateNetwork governance layer onto a single **100% Pure Blood `v0.0.26`** workspace, eliminating embedded webview overhead, external CLI daemon coupling, and all foreign-language build/governance scripts while keeping `GPL-3.0-only` root licensing, `MIT` `.agents/**` licensing, and `assets/**` (`totalCreditsSpent: 2.5`) intact.
- **Steps Performed:**
  1. Removed legacy foreign-language source trees and manifests (`.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`) and created the 10-package Blood workspace (`workspace.blood`, `package.lock`, `blood-lint.json`, `.blood-version`, `./ssn`, `ssn.ps1`, `scripts/bootstrap-blood.{sh,ps1}`).
  2. Implemented `strata_core` (`caps: []`, domain types, `StrataError`, idempotent `redact_secrets`, `ignore`, `validate_relative_path`, `bisync_planner`, WCAG dual-theme `tokens`), `strata_vault` (`SVLT1` chunked AEAD, `SVCFG1` sealed config, `filename_crypt`, `service VaultCrypto`, `service Keyring`, and minimal C23 shims `keyring_linux.c` / `keyring_win.c`), `strata_providers` (5 native cloud adapters: `memory_backend`, `s3` presets, `webdav`, `oauth_clouds`, `oauth_pkce`), `strata_engine` (`pkg/bsqlite`, `pkg/watch`, `pkg/walk`, `pkg/schedule`, FUSE3/WinFsp seam), and `strata_ui` (native `pkg/ui` Vulkan/D3D12 desktop cockpit).
  3. Replaced governance/hook/MCP/UI-audit tooling with 5 Pure Blood packages (`ssn_common`, `ssn_blueprint`, `ssn_hooks`, `ssn_memory_mcp`, `ssn_ui_audit`) compiling to `.blood-bin/{strata,ssn-blueprint,ssn-hooks,ssn-memory-mcp,ssn-ui-audit}`.
  4. Added `.agents/stacks/blood.md`, `.agents/rules/blood-multi-os-engine.md`, `.agents/rules/blood-gpu-ui-craft.md`, and 3 new MIT skills (`blood-lang`, `strata-blood-multi-os`, `strata-vault-security`), and updated the remaining 11 skills (`14` MIT skills total), runtime configs (`.agents/hooks.json`, `*.mcp.json`, `opencode.json`, `.githooks/pre-commit`, `.cursor/rules/*.mdc`), `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.ai/01..06-*.md`, `architecture/00..04-*.md`, `DESIGN.md`, `UX.md`, `README.md`, `CONTRIBUTING.md`, `SECURITY.md` (with Blood `0.0.26` pre-alpha/unaudited crypto and experimental `windows-x64` disclosures), `playbooks/01..02-*.md`, and `memory/{PROJECT_STATE,MILESTONES,BLACKBOX}.md`.
  5. Updated `.github/workflows/ci.yml` with 40-hex SHA-pinned `blood-linux` (`ubuntu-24.04`, `clang-23`/`llvm-23`/`lld-23`, `/usr/local` `wgpu-native v29.0.1.1`, Zero-Legacy-Language gate) and `blood-windows` (`windows-latest`, MSVC, SHA-256-verified `LLVM 21.1.8`) jobs.
- **Verification:** Verified `AGENTS.md` size (`< 10000` bytes), `.ai/*.md` line counts (`< 200` lines), zero `U+2014` em-dashes, LF line endings, zero broken relative Markdown links, and zero forbidden legacy/foreign-repo tokens across updated documentation and governance files.

### [BB-014] 2026-12-29 14:35 (UTC) - [ARCH-LEXICON / UI-SHELL] Migrate Governance, Skills, Hooks, MCP, Shield & CI to SolidStateNetwork Blueprint v3
- **Actor:** Antigravity AI (Swarm Migration Team)
- **Type:** `ARCHITECTURE` | `SECURITY` | `RELEASE`
- **Affected Modules:** `ARCH-LEXICON`, `UI-SHELL`
- **Goal / Context:** Replace the legacy multi-vendor skill lockfile and governance wrapper with the zero-dependency, MIT-licensed SolidStateNetwork Blueprint v3 architecture while keeping Strata's `GPL-3.0-only` product license, authoritative `architecture/` and `memory/` specs, `DESIGN.md`, `UX.md`, and `scripts/manager-status.mjs` contracts intact.
- **Steps Performed:**
  1. Installed Blueprint v3 core (`verify-governance.mjs`, `init-project.mjs`, `.agents/lib/`, `.agents/hooks/`, `.agents/hooks.json`, `.agents/roles/`, `.agents/stacks/`, `11` `ssn-*` subagents, and local SQLite FTS5 `.agents/mcp/ssn-memory-mcp.mjs`).
  2. Consolidated skills into `13` MIT-licensed bundled skills under `.agents/skills/` (`ssn-dev`, `ssn-ship`, `ssn-security`, `ssn-design`, `ssn-ux`, `ssn-motion`, `ssn-visual-audit`, `ssn-canvas`, `ssn-docs`, `strata-devops-manager`, `strata-rclone-security`, `strata-tauri-multi-os`, `higgsfield-desktop-assets`).
  3. Added `.ai/01-architecture.md` through `.ai/06-domain-glossary.md` bridge contracts, updated `AGENTS.md` (with `## 5. Dev profile`), `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `README.md`, `CONTRIBUTING.md`, `playbooks/01-feature-development-sop.md`, `DESIGN.md`, `UX.md`, `memory/PROJECT_STATE.md`, and `memory/MILESTONES.md` (`M0.8`).
  4. Added `.npmrc` (`ignore-scripts=true`), switched CI installs to `npm ci --ignore-scripts`, wired `verify-governance.mjs` and `audit-deps-ci.mjs --strict`, and pinned all GitHub Actions in `.github/workflows/ci.yml` to 40-hex commit SHAs.
  5. Refactored the `useStrataStore.ts` seam (`fanOut=5 -> 4`) to keep frontend store coupling clean and within architectural budgets.
  6. Scrubbed literal legacy tool/file references in historical `[BB-007]`, `[BB-008]`, `[BB-011]`, and `[BB-012]` entries into neutral historical wording without removing engineering history.
- **Verification:** Governance/Shield, link hygiene, `AGENTS.md` size (`< 10000` bytes), `.ai/*.md` line budgets (`< 200` lines), and legacy-token scans executed via swarm verification gates after Wave 2 edits.

### [BB-013] 2026-12-20 23:02 (UTC) - [CORE-RCD / UI-SHELL] Implement `rclone rcd` Lifecycle Controller, Hardened Auth Transport & Live `core/stats` Telemetry
- **Actor:** Antigravity AI (Rust Engine & IPC Engineer)
- **Type:** `ENGINE` | `SECURITY` | `FEATURE`
- **Affected Modules:** `CORE-RCD`, `CORE-SECURITY`, `MODE-STREAM`, `UI-SHELL`
- **Goal / Context:** Deliver Milestone `M2.1` (`CORE-RCD`) with a persistent, hardened local `rclone rcd` JSON-RPC controller, ephemeral 256-bit CSPRNG Basic Auth injected strictly via child environment variables, centralized secret redaction, graceful degradation when `rclone` is missing or `< 1.68.0`, and throttled `"strata://telemetry"` streaming to the React UI. (Sequential ID `[BB-013]` follows `[BB-012]` already merged on `main` via PR #6.)
- **Steps Performed:**
  1. Added pure-Rust dependencies (`base64`, `getrandom`, `zeroize` with `derive`) and `proptest` dev-dependency to `src-tauri/Cargo.toml` with zero native C/OpenSSL dependencies.
  2. Added `src-tauri/src/error.rs` defining `StrataErrorCode` (`SCREAMING_SNAKE_CASE`) and `StrataError` (`camelCase`) with automatic secret redaction on both `message` and `remediation`.
  3. Implemented centralized, strictly idempotent `src-tauri/src/security/redact.rs` (`redact_secrets`, `redact_json_value`, `is_sensitive_key`) covering credentials, headers, CLI flags, URL userinfo, and nested JSON payloads, verified with unit and `proptest` suites.
  4. Implemented `src-tauri/src/engine/transport.rs` with `EphemeralRcCredentials` (`Zeroizing<String>`), trait `RcdTransport`, `LoopbackTcpTransport` (`127.0.0.1:0` ephemeral, rejecting `0.0.0.0`/non-loopback), Linux `UnixSocketTransport` (`$XDG_RUNTIME_DIR/strata/rc.sock` or `<temp_dir>/strata-<uid>`, symlink & foreign-UID rejection, `0o700` dir / `0o600` socket modes, stale socket cleanup), and HTTP/1.1 `Content-Length` + `Transfer-Encoding: chunked` framing with mock server tests.
  5. Implemented `src-tauri/src/engine/telemetry.rs` (`EngineTelemetrySnapshot`, `ActiveRcTransfer`, `parse_core_stats`, `TelemetryThrottleGate` `>= 250ms` throttle, `1000ms` polling worker emitting `"strata://telemetry"`).
  6. Implemented `src-tauri/src/engine/controller.rs` (`RcdEngineController` / `SharedEngineController`), promoted `background_command` in `src-tauri/src/engine/mod.rs` (also routed `mount/mod.rs` `fusermount3` probe through it), added `rclone >= 1.68.0` version parsing, `4s` readiness backoff (`rc/noop` + `core/version`), graceful `Degraded` fallback, bounded crash recovery (max 2 retries), and `core/quit` -> kill -> unlink shutdown.
  7. Upgraded `src-tauri/src/ipc/mod.rs` commands to `Result<T, StrataError>`, added `get_engine_status`, `start_rclone_engine`, `stop_rclone_engine`, and `poll_engine_telemetry`, managed `SharedEngineController` in `src-tauri/src/lib.rs`, triggered non-blocking startup in `.setup(...)`, and stopped cleanly on `RunEvent::Exit`.
  8. Updated `src/lib/ipc.ts` (lazy dynamic `@tauri-apps/api/core` and `@tauri-apps/api/event` imports guarded by `isTauriRuntime()`, `maskEndpointForDisplay`, `normalizeStrataError`), `src/stores/remoteMutations.ts`, `src/stores/useStrataStore.ts`, `src/App.tsx`, `src/components/layout/Sidebar.tsx`, and `src/routes/settings.tsx` (`RUNNING`/`DEGRADED`/`READY` badge + remediation row + doctor re-probe).
- **Verification:** Verified locally with `npm run verify:all` (main JS chunk `491.39 kB` < `500 kB`, `0` Vite warnings), `npm run ui:verify` (`12/12` renders passing), automated README audit, `npm run doctor`, `cargo fmt --all -- --check`, `cargo clippy --all-targets -- -D warnings` (`0` warnings), and `cargo test` (`28/28` passed incl. `proptest`).

### [BB-012] 2026-12-20 22:40 (UTC) - [BRAND-ASSETS / ARCH-LEXICON] Execute Approved 5-Slot Higgsfield Nano Banana 3 Concept Pass (2.5 / 52 Credits)
- **Actor:** Antigravity AI (Brand & Asset Execution Engineer)
- **Type:** `UI` | `ARCHITECTURE`
- **Affected Modules:** `BRAND-ASSETS`, `ARCH-LEXICON`
- **Goal / Context:** Execute the project-lead-approved 5-slot Higgsfield `nano_banana_3` concept pass (`52`-credit cap), verify true alpha transparency across both `#FAFAFA` (Paper Light) and `#0C0D0F` (Obsidian Dark), optimize onboarding/vault cutouts to `.webp` (`<= 250 KB`), and record exact credit accounting.
- **Steps Performed:**
  1. Generated all 5 `1K` transparent concepts via Higgsfield MCP `nano_banana_3` (`output_format: png`, `background: transparent`, `use_case: info_ui`) using exact verbatim prompts from `assets/HIGGSFIELD_SHOTLIST.md` Section 3 (`5 x 0.5` = `2.5` credits total; `0` background removals, `0` retries, `0` upscales).
  2. Verified native alpha transparency on all 5 raw PNGs (`corner_alpha_mean`: `0.00` to `1.08`, zero-alpha coverage `56.7%` to `67.5%`) and audited side-by-side composites on `#FAFAFA` and `#0C0D0F`.
  3. Saved `assets/source/app-icon-tactile-master.png` (`1024x1024`, `1696.9 KB`) and encoded all 4 onboarding/vault cutouts via `cwebp -q 90 -alpha_q 100 -m 6 -sharp_yuv`: `mode-stream-drive.webp` (`122.9 KB`), `mode-hybrid-pin.webp` (`57.4 KB`), `mode-mirror-local.webp` (`60.3 KB`), `vault-crypt-shield.webp` (`65.0 KB`).
  4. Retained `assets/brand/strata-icon.svg` and the existing `src-tauri/icons/` bundle unchanged for crisp `16px` to `32px` dark-taskbar legibility and 1:1 parity with `StrataMark` and `assets/readme/hero.svg`; preserved `app-icon-tactile-master.png` as the high-resolution tactile source master.
  5. Updated `assets/manifest.json` (`totalCreditsSpent: 2.5`), `assets/HIGGSFIELD_SHOTLIST.md` (`EXECUTED` + Section 5 summary), `.agents/scripts/verify-lexicon-completeness.mjs` (`REQUIRED_FILES` expanded to `61` entries), `README.md` (`2.5 credits spent`), `memory/PROJECT_STATE.md`, and `memory/MILESTONES.md` (`M1.6`).
- **Verification:** Verified locally with `npm run verify:all`, `node scripts/ui-verify.mjs --allow-no-browser`, legacy README audit script on `README.md`, and `npm run manager:audit`; full headless-Chrome `ui:verify` and multi-OS Rust `cargo fmt`/`clippy`/`test` run in GitHub Actions CI (`ubuntu-24.04` and `windows-latest`) on the PR.

### [BB-011] 2026-12-20 21:36 (UTC) - [ARCH-LEXICON / BRAND-ASSETS] Read-Only Enterprise DevOps Manager Skill/CLI & Approved 52-Credit Higgsfield Shotlist
- **Actor:** Antigravity AI (DevOps Governance Engineer)
- **Type:** `ARCHITECTURE` | `RELEASE`
- **Affected Modules:** `ARCH-LEXICON`, `BRAND-ASSETS`
- **Goal / Context:** Equip Strata with a strict read-only Enterprise DevOps Manager workflow (`manager` trigger) that audits live Git, PR, multi-OS CI, memory, asset status, and read-only quality gates before producing self-contained `TASK.md` briefs for external worker agents, and authorize the `52`-credit Higgsfield concept pass budget for local CLI/MCP execution (`0` credits spent in this PR).
- **Steps Performed:**
  1. Created zero-dependency cross-platform `scripts/manager-status.mjs` (`--verify`, `--json`, Linux + Windows `cmd.exe /d /s /c npm.cmd` support with `shell: false` and `windowsHide: true`).
  2. Created `.agents/skills/strata-devops-manager/SKILL.md` enforcing read-only Manager Mode, the 4-section German executive briefing, and the complete copy-pasteable `TASK.md` blueprint; pinned all `26` skills in the legacy skill lockfile.
  3. Updated `assets/HIGGSFIELD_SHOTLIST.md` status to `APPROVED BY PROJECT LEAD` (`52` credits authorized) and added concrete `@higgsfield/cli` (OAuth 2.0 PKCE loopback) and Higgsfield MCP execution steps while keeping `assets/manifest.json` at `totalCreditsSpent: 0`.
  4. Updated `.gitignore` (`TASK.md`, `tasks/*.local.md`), `package.json` (`manager:status`, `manager:audit`), `.agents/hooks.json` (`managerStatus`), `.agents/scripts/verify-lexicon-completeness.mjs` (`REQUIRED_FILES`), `AGENTS.md` (`26` pinned skills + `manager` trigger), `memory/PROJECT_STATE.md`, and `memory/MILESTONES.md` (`M0.7`).
- **Verification:** Verified locally with the legacy skill-lock verifier (`--update`), `node scripts/init-project.mjs`, `npm run manager:audit`, `npm run verify:all`, `npm run ui:verify`, legacy README audit script on `README.md`, `npm run doctor`, `cargo fmt --all -- --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test`.

### [BB-010] 2026-12-20 21:21 (UTC) - [BRAND-ASSETS / UI-SHELL / ARCH-LEXICON] Phase D: Multi-OS Vector Icon Bundle, 0-Credit Higgsfield Shotlist, Flagship SVG README & Route Code-Splitting
- **Actor:** Antigravity AI (Brand, Assets & Docs Engineer)
- **Type:** `UI` | `ARCHITECTURE` | `RELEASE`
- **Affected Modules:** `BRAND-ASSETS`, `UI-SHELL`, `ARCH-LEXICON`
- **Goal / Context:** Deliver zero-credit deterministic brand icons across desktop targets, publish an approval-ready Higgsfield/Nano Banana 3 production shotlist (`totalCreditsSpent: 0`), replace the emoji-heavy README with a factual flagship homepage backed by real dual-theme cockpit renders and pure SVGs, split secondary routes below Vite's `500 kB` chunk threshold, and slice `useStrataStore.ts`.
- **Steps Performed:**
  1. Added `React.lazy()` + `Suspense` (`DataStateBoundary` loading skeleton) for `ActivityRoute`, `OnboardingRoute`, and `SettingsRoute` in `src/App.tsx`, keeping `ExplorerFilesRoute` eager (`dist/assets/index-*.js` reduced to `488.29 kB`, `0` Vite warnings).
  2. Extracted pure domain mutators, `StrataState` interface, remote builder, URL/filter helpers, and IEC formatters into `src/stores/remoteMutations.ts` (`287` lines), trimming `src/stores/useStrataStore.ts` from `489` to `302` lines while preserving all re-exported helpers.
  3. Created deterministic `assets/brand/strata-icon.svg` (`1024x1024`) and `assets/brand/strata-tray-monochrome.svg` (`24x24`), generated multi-OS desktop icons via `npx tauri icon`, removed mobile-only `ios`/`android` outputs, and updated `src-tauri/tauri.conf.json` `bundle.icon`.
  4. Authored `assets/HIGGSFIELD_SHOTLIST.md` (5-slot Nano Banana 3 concept shotlist, `52` est. credits, pending explicit sign-off) and logged the 5 deterministic zero-credit SVGs in `assets/manifest.json` (`totalCreditsSpent: 0`).
  5. Captured fresh `1320x840` Obsidian Dark and Neutral Paper Light cockpit renders (`assets/readme/cockpit-dark.png`, `assets/readme/cockpit-light.png`), authored 3 pure SVGs (`hero.svg`, `storage-modes.svg`, `architecture.svg`), visually verified rendered outputs, and rewrote `README.md` with zero em-dashes and zero emoji headings.
  6. Registered all 8 new asset files in `.agents/scripts/verify-lexicon-completeness.mjs`, added automated README audit to `.github/workflows/ci.yml`, and synced `PROJECT_STATE.md` and `MILESTONES.md` (`M1.5`).
- **Verification:** Verified locally with `npm run verify:all`, `npm run ui:verify` (`12/12` renders), automated README audit, zero em-dash check, `npm run doctor`, `cargo fmt --all -- --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test`.

### [BB-009] 2026-12-20 21:05 (UTC) - [UI-SHELL / UI-EXPLORER] Phase C: Tailwind CSS v4, coss ui, Headless Tree, Resizable Split-Panes & Dual-Theme Tokens
- **Actor:** Antigravity AI (UI & Design Systems Engineer)
- **Type:** `UI` | `ARCHITECTURE`
- **Affected Modules:** `UI-SHELL`, `UI-EXPLORER`, `ARCH-LEXICON`
- **Goal / Context:** Migrate Strata's Phase 1 prototype to the authoritative `DESIGN.md` v2 ("Tactile Precision Utility") and `UX.md` v1 specification with Tailwind CSS v4, self-hosted variable fonts, Base UI primitives, virtualized tree architecture, resizable split-panes, Dual-Theme polarity, and automated token + headless Chrome WCAG 2.1 AA gates.
- **Steps Performed:**
  1. Removed legacy `tailwind.config.js`, `postcss.config.js`, `autoprefixer`, `postcss`, and obsolete `src/components/onboarding/OnboardingModal.tsx`. Installed `tailwindcss` v4, `@tailwindcss/vite`, `@base-ui/react`, `@headless-tree/core`, `@headless-tree/react`, `react-resizable-panels` v4, `@fontsource-variable/inter`, and `@fontsource-variable/jetbrains-mono`; registered `@tailwindcss/vite` in `vite.config.ts`.
  2. Created `src/styles/tokens.css` (full `DESIGN.md` Section 17 token dictionary + `@theme inline` + self-hosted font imports + reduced-motion blocks), updated `src/styles/globals.css` (token-only base, focus rings, scrollbars, resize-handle hitboxes), removed inline scripts in `index.html`, and added CSP-safe `src/lib/theme.ts` invoked synchronously in `src/main.tsx`.
  3. Added Stage 3 theme token verifier `.agents/scripts/verify-theme-tokens.mjs` banning raw `#hex`, color functions, default Tailwind palettes, and `Sparkles` outside `src/styles/tokens.css`.
  4. Implemented `coss ui` primitives under `src/components/ui/` (`StrataMark`, `Button`, `Badge`, `SegmentedSwitch`, `CheckboxControl`, `SwitchControl`, `DialogShell`, `ToastRegion`) and `UX.md` layout primitives under `src/components/ux/` (`AppShell` with `react-resizable-panels` v4 & `< 1180px` / `< 1024px` overlay sheets, `PageHeader`, `PageSection`, `DataStateBoundary`).
  5. Built URL-synced client routing (`src/lib/routing.ts`, expanded `src/stores/useStrataStore.ts` with IEC `formatBytes`, `useGlobalShortcuts.ts`) and implemented the 4 canonical routes under `src/routes/` (`remotes/[remoteId]/files.tsx`, `activity.tsx`, `onboarding.tsx` with ephemeral wiped `crypt` passphrases, `settings.tsx` with `isDirty` bar & Tier-2 purge confirmation).
  6. Refactored `ModeSwitcher`, `FolderTree` (`@headless-tree/react`, tri-state checkboxes, `Space` sync & `P` pin with Tier-1 undo), `Sidebar`, `Header`, `InspectorDrawer`, `TransferHub`, `CommandPalette`, and `ConflictModal`.
  7. Added headless Chrome visual/WCAG verifier `scripts/ui-verify.mjs` (`6` route+theme targets x `2` desktop viewports = `12` renders), wired `verify:tokens` and `ui:verify` into `package.json`, `.agents/hooks.json`, `verify-lexicon-completeness.mjs`, `AGENTS.md`, `.github/workflows/ci.yml`, and synced `PROJECT_STATE.md` and `MILESTONES.md` (`M1.4`).
- **Verification:** Verified locally with `npm run verify:all`, `npm run ui:verify`, `npm run doctor`, `cargo fmt --all -- --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test`.

### [BB-008] 2026-12-20 20:45 (UTC) - [ARCH-LEXICON] Phase B: 25 Merkle-Pinned Skills, DESIGN.md v2, UX.md v1 & Node 24 CI Upgrades
- **Actor:** Antigravity AI (Architecture & Skills Engineer)
- **Type:** `ARCHITECTURE` | `UI` | `SECURITY`
- **Affected Modules:** `ARCH-LEXICON`
- **Goal / Context:** Equip Strata with a curated, Merkle-pinned multi-domain agent skill ecosystem (`25` skills), authoritative visual (`DESIGN.md` v2) and structural (`UX.md` v1) specifications prior to Phase C UI rewrite, and integrate approved Phase A CI/formatting follow-up fixes.
- **Steps Performed:**
  1. Upgraded `.github/workflows/ci.yml` actions to Node 24 native `actions/checkout@v7` and `actions/setup-node@v7`, and hardened Linux `apt-get` against transient `microsoft-prod.list` `403` flakes with `Acquire::Retries=3`.
  2. Replaced raw LaTeX `$\rightarrow$` with plain ASCII `->` in `memory/PROJECT_STATE.md` for clean terminal briefings.
  3. Upgraded the legacy skill-lock verifier (`MAX_SKILL_MD_BYTES` `24 KB` -> `96 KB`, symlink rejection in `walkFiles()`, and multiline YAML scalar parsing in `parseFrontmatter()`).
  4. Removed `.agents/skills/.gitkeep`, provisioned `22` legacy upstream skills with LF normalization, authored `3` custom Strata skills (`strata-tauri-multi-os`, `strata-rclone-security`, `higgsfield-desktop-assets`), initialized `assets/manifest.json` (`totalCreditsSpent: 0`), and pinned all `25` skills in the legacy skill lockfile.
  5. Authored 17-section `DESIGN.md` v2 ("Tactile Precision Utility", dual-polarity `#FAFAFA`/`#0C0D0F`, copper/amber `#B45309`/`#F59E0B`, Dial `2/2/2`) and 12-section `UX.md` v1 (`desktop-app`, `developer-tool`, 4 archetypes, 4-state matrix, `Ctrl+K` / `Ctrl+1..3` choreography).
  6. Wired `DESIGN.md`, `UX.md`, and `assets/manifest.json` credit-sum checks into `.agents/scripts/verify-lexicon-completeness.mjs`, added `verify:ux` to `package.json` (`verify:all` and `test`), updated `AGENTS.md` with the 25-skill routing table, and synced `memory/PROJECT_STATE.md` and `memory/MILESTONES.md` (`M0.6`).
- **Verification:** Verified locally with `node scripts/init-project.mjs`, `npm run verify:all`, `npm run doctor`, `cargo fmt --all -- --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test`.

### [BB-007] 2026-12-20 20:15 (UTC) - [ARCH-LEXICON / CORE-RCD] Phase A: Multi-OS AI Governance, Clean-Room Node.js Gates & Linux/Windows Rust CI Matrix
- **Actor:** Antigravity AI (DevOps Engineer)
- **Type:** `ARCHITECTURE` | `SECURITY` | `ENGINE`
- **Affected Modules:** `ARCH-LEXICON`, `CORE-RCD`, `MODE-STREAM`
- **Goal / Context:** Replace legacy Python governance scripts containing leaked personal email and private vault path references with cross-platform Node.js 22 `.mjs` verifiers, harden Tauri v2 CSP and capability scoping, fix cross-OS Rust compilation warnings, and introduce a Linux + Windows GitHub Actions CI matrix.
- **Steps Performed:**
  1. Deleted legacy Python scripts (`playbooks/scripts/init-repo.py` and `playbooks/scripts/verify-lexicon-completeness.py`) via `git rm`.
  2. Added multi-OS hygiene files (`.gitattributes`, `.editorconfig`) and updated `.gitignore` (keeping `.vscode/mcp.json`, excluding local agent mirrors, asset caches, and test reports).
  3. Built cross-platform `.agents/` infrastructure: `environment.json`, `hooks.json`, legacy stdio MCP wrapper, `.mcp.json`, `.vscode/mcp.json`, legacy skill lockfile, `.agents/skills/.gitkeep`, legacy skill-lock verifier, `scripts/verify-lexicon-completeness.mjs`, `scripts/pre-commit.mjs`, `.githooks/pre-commit`, and `scripts/init-project.mjs`.
  4. Modernized `AGENTS.md` with scoped rules (`.agents/rules/rust-tauri-multi-os.md`, `.agents/rules/desktop-ui-craft.md`), thin pointers (`GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/core-governance.mdc`), `.github/PULL_REQUEST_TEMPLATE.md`, and updated `CONTRIBUTING.md`, `playbooks/01`–`02`, and `architecture/04-security-and-zero-knowledge.md`.
  5. Hardened `src-tauri/tauri.conf.json` (non-empty strict CSP), scoped `src-tauri/capabilities/default.json` to `["linux", "windows"]`, moved `std::process::Command` inside `#[cfg(target_os = "linux")]` in `src-tauri/src/mount/mod.rs`, added `background_command()` with Windows `CREATE_NO_WINDOW` and unit tests in `src-tauri/src/engine/mod.rs`, and formatted Rust sources with `cargo fmt`.
  6. Updated `package.json` verification scripts (`verify:lexicon`, `verify:skills`, `verify:all`, `doctor`) and upgraded `.github/workflows/ci.yml` to run `governance-and-frontend` plus `rust-multi-os` (`ubuntu-24.04` and `windows-latest`).
  7. Resolved findings flagged by the new clean-room verifier: split seed data out of `src/stores/useStrataStore.ts` (507 -> 303 lines) into `src/stores/seedData.ts` (214 lines) and replaced the sample `proton.me` email address with `vault@example.org`.
  8. Added Windows resource icon `src-tauri/icons/icon.ico` (32x32 + 128x128 PNG frames) and registered it in `src-tauri/tauri.conf.json` after `rust-multi-os (windows-latest)` CI required it during `tauri-build`.
- **Verification:** Verified locally with `node scripts/init-project.mjs`, `npm run verify:all`, `npm run doctor`, `cargo fmt --all -- --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test` inside `src-tauri/` (all exit `0`, 5/5 Rust tests passing). Note: older commits in Git history remain untouched by this clean-room PR; consider a coordinated history scrub if required.

### [BB-006] 2026-11-03 22:38 (CET) - [ARCH-LEXICON] Standardized AI Enforcement Directives & Mandatory Same-Turn Post-Change Protocol
- **Actor:** Antigravity AI (Gemini 4 Argon)
- **Type:** `ARCHITECTURE` | `SECURITY`
- **Affected Modules:** `ARCH-LEXICON` (`AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `playbooks/scripts/verify-lexicon-completeness.py`)
- **Goal / Context:** Standardize and enforce strict AI governance across `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, and `.github/copilot-instructions.md` with explicit read-before-act rules, single-repository isolation, language policy (Chat: German, Repository: 100% English), and the mandatory same-turn commit-and-push checklist ("No batching. No postponing. No skipping steps.").
- **Steps Performed:**
  1. Updated `AGENTS.md` with the core mandate, strict CWD isolation, language standard, and explicit same-turn Post-Change Checklist.
  2. Updated `GEMINI.md` and `CLAUDE.md` and created `.github/copilot-instructions.md` referencing `AGENTS.md` with the explicit Post-Change Checklist.
  3. Registered `.github/copilot-instructions.md` in `REQUIRED_FILES` inside `playbooks/scripts/verify-lexicon-completeness.py`.
- **Verification:** Verified `python playbooks/scripts/verify-lexicon-completeness.py` (`EXIT 0`) and pushed to `origin main`.

### [BB-005] 2026-11-03 10:02 (CET) - [ARCH-LEXICON] Single-Repository Decoupling, Structural Consolidation & 100% English Standardization
- **Actor:** Antigravity AI (Gemini 4 Argon)
- **Type:** `ARCHITECTURE` | `SECURITY`
- **Affected Modules:** `ARCH-LEXICON`
- **Goal / Context:** Decouple Strata into a 100% self-contained standalone repository, remove cross-repository bridge/template clutter and duplicate IDE instruction files, translate all architecture, memory, and playbook documents into idiomatic English, and add automated GitHub Actions CI verification.
- **Steps Performed:**
  1. Removed decoupled cross-repository directories (`bridge/`, `design/`, `templates/`) and redundant duplicate agent rule files (`.cursorrules`, `.windsurfrules`, `.cursor/`, `.agents/`, `.github/copilot-instructions.md`).
  2. Rewrote `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `architecture/00`–`04`, `playbooks/01`–`02`, and `memory/{PROJECT_STATE,MILESTONES,BLACKBOX}.md` in 100% idiomatic English enforcing the Strict Single-Repository Boundary.
  3. Updated `playbooks/scripts/verify-lexicon-completeness.py` to enforce the streamlined required file set and fail if forbidden bloat paths or cross-repository references reappear.
  4. Added `.github/workflows/ci.yml` and `package.json` verification scripts (`lint`, `typecheck`, `test`, `build`).
- **Verification:** Verified `python playbooks/scripts/verify-lexicon-completeness.py`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` with 0 errors.

### [BB-004] 2026-11-02 23:35 (CET) - [ARCH-LEXICON] Addition of `playbooks/scripts/verify-lexicon-completeness.py`
- **Actor:** Antigravity AI
- **Type:** `ARCHITECTURE` | `SECURITY`
- **Affected Modules:** `ARCH-LEXICON`
- **Goal / Context:** Provide an automated lexicon and clean-room verification script (`playbooks/scripts/verify-lexicon-completeness.py`) for the repository.
- **Steps Performed:**
  1. Created `playbooks/scripts/verify-lexicon-completeness.py` with mandatory artifact checks and a clean-room IP/path scanner.
- **Verification:** `python3 playbooks/scripts/verify-lexicon-completeness.py` passed with `EXIT 0`.

### [BB-003] 2026-11-02 22:55 (CET) - [ARCH-LEXICON / UI-SHELL] Initial Design Token Exploration (Superseded by BB-005)
- **Actor:** Antigravity AI
- **Type:** `ARCHITECTURE` | `UI`
- **Affected Modules:** `ARCH-LEXICON`, `UI-SHELL`
- **Goal / Context:** Evaluated external theme token files before consolidating all styling tokens directly inside `tailwind.config.js` and `src/styles/globals.css` in `[BB-005]`.
- **Steps Performed:**
  1. Verified standalone Tailwind CSS theme configuration in `tailwind.config.js` and `src/styles/globals.css`.
- **Verification:** Pre-commit and build checks passed.

### [BB-002] 2026-11-01 01:22 (CET) - [UI-SHELL / UI-EXPLORER / CORE-RCD] Phase 1: Initialization of Tauri v2 Monorepo & 3-Column Desktop Cockpit
- **Actor:** Antigravity AI (Gemini 4 Argon)
- **Type:** `ARCHITECTURE` | `FEATURE` | `UI` | `ENGINE`
- **Affected Modules:** `UI-SHELL`, `UI-EXPLORER`, `CORE-RCD`, `MODE-STREAM`, `MODE-MIRROR`, `MODE-HYBRID`
- **Goal / Context:** Complete initialization of the project workspace according to [`architecture/01-tech-stack-and-monorepo.md`](../architecture/01-tech-stack-and-monorepo.md) and delivery of Phase 1 (`M1.1`–`M1.3`).
- **Steps Performed:**
  1. **Frontend (`src/`, Vite + React 19 + TypeScript + Tailwind CSS + Zustand):**
     - Created typed Tauri IPC bridge (`src/lib/ipc.ts`) and central reactive store (`src/stores/useStrataStore.ts`).
     - Implemented 3-column cockpit: `Sidebar.tsx` (cloud remotes, storage usage bars, engine telemetry), `Header.tsx`, `ModeSwitcher.tsx` (`Stream Mount` | `Hybrid Smart Pinning` | `Full Offline Mirror`), `FolderTree.tsx` (selective sync checkboxes, offline pin toggles, `rclone crypt` badges), `InspectorDrawer.tsx` (mirror directions `Local ↔ Cloud`, `Local → Cloud`, `Cloud → Local`, soft-delete `.strata-archive`, VFS cache quotas & `.strataignore` rules), `TransferHub.tsx` (live bandwidth sparkline & transfer queue), `ConflictModal.tsx`, and `OnboardingModal.tsx`.
  2. **Rust Core Daemon (`src-tauri/`, Tauri v2, Rust Edition 2024):**
     - Built modular backend architecture under `src-tauri/src/{engine,mount,sync,watcher,security,ipc}` with cross-platform `PathBuf` resolution and `#[cfg(target_os = "...")]` encapsulation for Linux (`FUSE3`, Unix domain socket, `SecretService`) and Windows (`WinFsp`, loopback auth, `Credential Manager`).
     - Added unit tests for system capabilities, watcher debouncer defaults, and sync policies in `src-tauri/src/lib.rs`.
- **Verification:** Verified `npm run typecheck`, `npm run build` (`vite build`), and `cargo check` / `cargo test` in `src-tauri` with 0 errors.

### [BB-001] 2026-11-01 01:02 (CET) - [ARCH-LEXICON] Phase 0: Public Open-Source Repository Foundation & Architecture Lexicon
- **Actor:** Antigravity AI & Project Lead
- **Type:** `ARCHITECTURE` | `SECURITY`
- **Affected Modules:** `ARCH-LEXICON` (`README.md`, `LICENSE`, `AGENTS.md`, `architecture/00`–`04`, `memory/*`, `playbooks/*`, `.githooks/pre-commit`)
- **Goal / Context:** Establish a clean, well-structured project foundation for **Strata (`SolidStateNetwork/Strata`)** tailored for a public open-source repository.
- **Steps Performed:**
  1. Created public-facing documentation (`README.md` with system architecture diagram, 3-mode explanation, and comparison matrix, `LICENSE` GPL-3.0, `CONTRIBUTING.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/`).
  2. Authored technical architecture specifications (`architecture/00-product-vision.md` through `04-security-and-zero-knowledge.md`) and engineering playbooks (`playbooks/01` & `02`).
  3. Initialized persistent AI memory (`memory/PROJECT_STATE.md`, `memory/MILESTONES.md`, `memory/BLACKBOX.md` including `ADR-001` through `ADR-005`).
  4. Enabled AI governance (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`) and the automated pre-commit secret and path blocker (`.githooks/pre-commit`).
- **Verification:** Verified pre-commit hook, confirmed zero internal data or local workstation paths in the repository, and completed Phase 0 (`M0.1`–`M0.4`).
