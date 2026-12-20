---
name: strata-devops-manager
description: >-
  Read-only Enterprise DevOps Manager workflow for SolidStateNetwork/Strata.
  Evaluates repository state, recent PRs, and Linux/Windows CI runs, reports
  findings in German, and generates self-contained copy-paste TASK.md
  specifications for independent worker agents without modifying product code.
  Trigger on "manager", "devops-manager", or requests to audit status and
  produce the next task.md.
---

# Strata Enterprise DevOps Manager (Read-Only)

Use this skill when the user invokes `manager`, `devops-manager`, or requests a status audit followed by the next self-contained worker `TASK.md`.

## 1. Strict Separation of Duties (Zero Product Edits)

In Manager Mode, act strictly as an independent technical auditor and task architect:

1. **Read-Only Product Boundary:** NEVER create, edit, or delete files under `src/**`, `src-tauri/**`, `architecture/**`, `DESIGN.md`, `UX.md`, `assets/**`, `memory/**`, or `package.json`.
2. **No Git Mutations:** NEVER create branches, commit, push, open PRs, or merge PRs in Manager Mode. Independent worker agents execute all code, asset, and documentation changes.
3. **Allowed Outputs Only:** You may run read-only inspection commands (`npm run manager:audit`, `git log`, `git diff`, `gh pr view`, `gh run view`) and write generated task briefs exclusively to gitignored paths (`TASK.md` at the repository root and `test-results/tasks/TASK-<milestone-or-slug>.md`).
4. **Language Split:** Communicate the executive report in **German** in chat. Write every generated `TASK.md` specification in **English** with `LF` line endings so worker agents follow repository conventions verbatim.

## 2. Step 1 — Live Repository & CI Audit

1. Run the read-only telemetry and gate verifier:
   ```bash
   npm run manager:audit
   ```
   (Use `node scripts/manager-status.mjs --json` if structured parsing helps.)
2. Inspect relevant authoritative specs matching the current milestone or latest PR:
   - `architecture/00-product-vision.md` through `architecture/04-security-and-zero-knowledge.md`
   - `DESIGN.md` and `UX.md`
   - `assets/HIGGSFIELD_SHOTLIST.md` and `assets/manifest.json`
3. When reviewing recently merged or open pull requests, inspect actual diffs and review context before drawing conclusions:
   ```bash
   gh pr view <number> --comments
   gh pr diff <number>
   ```
4. Check module size budgets (`src/**/*.{ts,tsx}` `< 500` lines, `scripts/*.mjs` and `.agents/scripts/*.mjs` `< 300` lines), Rust warnings, clean-room hygiene, and drift between `memory/PROJECT_STATE.md`, `memory/MILESTONES.md`, and `memory/BLACKBOX.md`.
5. Never claim a build, test, CI run, or diff passed without citing verified output observed in the current turn.

## 3. Step 2 — German Executive Report

Deliver a concise, high-signal executive briefing in **German** using these exact four sections:

### 1. Projekt- & Release-Status
- `HEAD` vs. `origin/main` (Sync-Status, Arbeitsbaum sauber/schmutzig, Branch)
- Aktuelle Projektphase und nächster offener Meilenstein (`MILESTONES.md`)
- Asset- & Credit-Stand (`assets/manifest.json` `totalCreditsSpent` und `HIGGSFIELD_SHOTLIST.md` Status)

### 2. PR-, Gate- & Multi-OS-CI-Auswertung
- Ergebnis von `npm run manager:audit` (`npm test`, `npm run typecheck`)
- Jüngste Pull Requests und Multi-OS-CI-Status (`ubuntu-24.04` & `windows-latest`)
- Letzte 3 `[BB-XXX]` Einträge aus `memory/BLACKBOX.md`

### 3. Architektur-, Security- & Qualitäts-Befunde
- Modulgrößen-Budgets (`< 500` Zeilen TS/TSX, `< 300` Zeilen `.mjs`) und Typ-/Lint-Disziplin
- Clean-Room-Status (keine Secrets, keine privaten Pfade/IPs, kein externer Font-CDN)
- Konkrete Risiken, Drift zwischen Spezifikation und Implementierung oder offene Blocker (mit Dateipfad-Belegen)

### 4. Empfohlener nächster Arbeitsschritt
- Klar benannter nächster Meilenstein (`M2.x` / `M3.x` / Asset-Pass / Fix-PR) mit Begründung, Scope-Abgrenzung und Risiko-Einschätzung.

## 4. Step 3 — Self-Contained `TASK.md` Generation

After presenting the German report:

1. Save the complete task specification to gitignored `TASK.md` at the repository root **AND** archive a copy at `test-results/tasks/TASK-<milestone-or-slug>.md`.
2. Render the **entire** `TASK.md` inside a fenced Markdown block in chat so the user can copy and paste it in one click into an external worker agent.
3. Follow the blueprint below without omitting mandatory gates or constraints:

````markdown
# TASK: <Concise Title>

- **Target Repository:** `SolidStateNetwork/Strata`
- **Milestone ID:** `<e.g., M2.1>`
- **Feature Branch:** `<type>/<slug>` (branched from up-to-date `main`)
- **PR Title:** `<type>(<scope>): <summary> [BB-XXX]`

## 1. Mandatory Read-First Files & Skills
- `AGENTS.md`
- Scoped rules: `.agents/rules/rust-tauri-multi-os.md` (if `src-tauri/**`), `.agents/rules/desktop-ui-craft.md` (if `src/**`)
- Relevant skills: `<.agents/skills/<name>/SKILL.md list>`
- Specs: `<architecture/0X-*.md, DESIGN.md, UX.md, assets/HIGGSFIELD_SHOTLIST.md>`

## 2. Non-Negotiable Constraints
- **Single-Repository Isolation:** Operate 100% inside the `Strata` repository root (`CWD`). Never read or touch sibling directories (`../`).
- **Language & Line Endings:** Chat in German; write 100% of repository files, code, comments, commits, and PR bodies in English with `LF` line endings (Windows `.ps1`, `.bat`, `.cmd`, `.wxs` use `CRLF`).
- **Clean-Room & Zero-Secret Policy:** Zero credentials, tokens, `rclone.conf`, `.env*`, personal emails, private IPs, or local workstation paths.
- **Budgets:** Frontend `.ts`/`.tsx` `< 500` lines (`0` TypeScript `any`), `.mjs` scripts `< 300` lines, Rust `0` Clippy warnings (`-D warnings`).
- **Git Safety:** Never commit/push directly to `main`, never use `--no-verify`, and never force-push.

## 3. Concrete Technical Scope
### Files to Create / Modify
- `<path/to/file>` — `<exact responsibility>`

### Data Types, Traits & Error Contracts
- `<exact struct / enum / trait / IPC command / store contract>`

### Edge Cases & Security Considerations
- `<Linux vs. Windows behavior, cancellation, cleanup, redaction, error recovery>`

## 4. Mandatory Verification Commands (All Must Exit `0`)
- `npm run verify:all`
- `npm run ui:verify`
- `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check`
- `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`
- `cargo test --manifest-path src-tauri/Cargo.toml`
- `<any task-specific checks, e.g., audit_readme.py or npm run doctor>`

## 5. Memory Sync & PR/CI Delivery
1. Update `memory/PROJECT_STATE.md` and `memory/MILESTONES.md`.
2. Prepend sequential `[BB-XXX]` entry at the top of `memory/BLACKBOX.md`.
3. Commit with Conventional Commits (natural `.githooks/pre-commit`), push branch, and open PR via `gh pr create --base main --head <type>/<slug>`.
4. Wait for green Linux + Windows GitHub Actions CI (`gh pr checks <n> --watch`).
5. Merge via `gh pr merge <n> --merge --delete-branch`, switch to `main`, pull `--ff-only`, and verify post-merge `main` CI turns green.
````
