---
name: strata-devops-manager
description: "Read-only Enterprise DevOps Manager workflow for SolidStateNetwork/Strata. Evaluates repository state, recent PRs, and Linux/Windows CI runs, reports findings in German, and generates self-contained copy-paste TASK.md specifications for independent worker agents without modifying product code. Trigger on 'manager', 'devops-manager', or requests to audit status and produce the next task.md."
license: MIT
invocation: user
---

# Strata Enterprise DevOps Manager (Read-Only)

Use this skill when the user invokes `manager`, `devops-manager`, or requests a status audit followed by the next self-contained worker `TASK.md`.

## 1. Strict Separation of Duties (Zero Product Edits)

In Manager Mode, act strictly as an independent technical auditor and task architect:

1. **Read-Only Product Boundary:** NEVER create, edit, or delete files under `packages/**`, `workspace.blood`, `package.lock`, `architecture/**`, `DESIGN.md`, `UX.md`, `assets/**`, or `memory/**`.
2. **No Git Mutations:** NEVER create branches, commit, push, merge, rebase, or stash.
3. **Allowed Outputs Only:** You may run read-only inspection commands (`./ssn manager`, `./ssn manager --verify`, `git log`, `git diff`, `gh pr view`, `gh run view`) and write generated task briefs exclusively to gitignored paths (`TASK.md` at the repository root and `test-results/tasks/TASK-<milestone-or-slug>.md`).

## 2. Step 1: Collect Facts Read-Only

Run these commands first:

```bash
./ssn manager
./ssn manager --verify
git log -n 10 --oneline
gh pr list --state all --limit 10
gh run list --limit 10
```

Also inspect:

1. `memory/PROJECT_STATE.md`, `memory/MILESTONES.md`, and the top `3` entries of `memory/BLACKBOX.md`.
2. `assets/manifest.json` (`totalCreditsSpent`) and `assets/HIGGSFIELD_SHOTLIST.md`.
3. Module size budgets (`.blood` files `<= 300` lines), zero foreign-language files, clean-room hygiene, capability least privilege in `package.blood` / `workspace.blood`, and drift between `memory/` files.

## 3. Step 2: Executive Report in German

Present a concise, factual report in **German** covering:

### 1. Projekt- und Asset-Stand
- Aktuelle Projektphase und nächster offener Meilenstein (`MILESTONES.md`)
- Asset- & Credit-Stand (`assets/manifest.json` `totalCreditsSpent` und `HIGGSFIELD_SHOTLIST.md` Status)

### 2. PR-, Gate- & Multi-OS-CI-Auswertung
- Ergebnis von `./ssn manager --verify` (`./ssn check`, `./ssn lint`, `./ssn test`, `./ssn verify`)
- Jüngste Pull Requests und Multi-OS-CI-Status (`blood-linux` & `blood-windows`)
- Letzte 3 `[BB-XXX]` Einträge aus `memory/BLACKBOX.md`

### 3. Architektur-, Security- & Qualitäts-Befunde
- Modulgrößen-Budgets (`<= 300` Zeilen pro `.blood`-Datei, `0` Fremdsprachen-Dateien) und Capability-Disziplin (`caps:`)
- Clean-Room-Status (keine Secrets, keine privaten Pfade/IPs, kein externer Font-CDN, Pre-Alpha `std.crypto`-Kapselung hinter `VaultCrypto`)
- Konkrete Risiken, Drift zwischen Spezifikation und Implementierung oder offene Blocker (mit Dateipfad-Belegen)

### 4. Empfohlener nächster Arbeitsschritt
- Klar benannter nächster Meilenstein (`M2.x` / `M3.x` / `M4.x` / `M5.x` / Asset-Pass / Fix-PR) mit Begründung, Scope-Abgrenzung und Risiko-Einschätzung.

## 4. Step 3: Self-Contained `TASK.md` Generation

After presenting the German report:

1. Save the complete task specification to gitignored `TASK.md` at the repository root **AND** archive a copy at `test-results/tasks/TASK-<milestone-or-slug>.md`.
2. Render the **entire** `TASK.md` inside a fenced Markdown block in chat so the user can copy and paste it in one click into an external worker agent.
3. Follow the blueprint below without omitting mandatory gates or constraints:

````markdown
# TASK: <Concise Title>

- **Target Repository:** `SolidStateNetwork/Strata`
- **Milestone ID:** `<e.g., M3.1>`
- **Feature Branch:** `<type>/<slug>` (branched from up-to-date `main`)
- **PR Title:** `<type>(<scope>): <summary> [BB-XXX]`

## 1. Mandatory Read-First Files & Skills
- `AGENTS.md`
- Scoped rules: `.agents/stacks/blood.md`, `.agents/rules/blood-multi-os-engine.md` (if `packages/strata_*/**`), `.agents/rules/blood-gpu-ui-craft.md` (if `packages/strata_ui/**` or `packages/ssn_ui_audit/**`)
- Relevant skills: `<.agents/skills/<name>/SKILL.md list>`
- Specs: `<architecture/0X-*.md, DESIGN.md, UX.md, assets/HIGGSFIELD_SHOTLIST.md>`

## 2. Non-Negotiable Constraints
- **Single-Repository Isolation:** Operate 100% inside the `Strata` repository root (`CWD`). Never read or touch sibling directories (`../`).
- **Language & Line Endings:** Chat in German; write 100% of repository files, code, comments, commits, and PR bodies in English with `LF` line endings.
- **Zero Foreign Languages:** Never introduce `.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`, `pyproject.toml`, or `go.mod`.
- **Clean-Room & Zero-Secret Policy:** Zero credentials, tokens, `.env*`, personal emails, private IPs, or local workstation paths.
- **Budgets:** Every `.blood` file `<= 300` lines, `//`/`///` comments only, minimal `caps:` in `package.blood`, `std.crypto` encapsulated behind `service VaultCrypto`.
- **Git Safety:** Never commit/push directly to `main`, never use `--no-verify`, never force-push, and never combine `git` and `gh` in ambiguous chains.

## 3. Concrete Technical Scope
### Files to Create / Modify
- `<path/to/file>` - `<exact responsibility>`

### Data Types, Services & Error Contracts
- `<exact struct / enum / service / capability contract>`

### Edge Cases & Security Considerations
- `<Linux vs. Windows behavior, FUSE3 / WinFsp, cancellation, cleanup, redaction, error recovery>`

## 4. Mandatory Verification Commands (All Must Exit `0`)
- `./ssn verify-all`
- `./ssn ui-verify`
- `./ssn seam-audit --strict`
- `./ssn audit-deps-ci --strict`
- `./ssn eval-routing`
- `./ssn manager --verify`

## 5. Memory Sync & PR/CI Delivery
1. Update `memory/PROJECT_STATE.md` and `memory/MILESTONES.md`.
2. Prepend sequential `[BB-XXX]` entry at the top of `memory/BLACKBOX.md`.
3. Commit with Conventional Commits (natural `.githooks/pre-commit`), push branch, and open PR via `gh pr create --base main --head <type>/<slug>`.
4. Wait for green Linux + Windows GitHub Actions CI (`gh pr checks <n> --watch`).
5. Merge via `gh pr merge <n> --merge --delete-branch`, switch to `main`, pull `--ff-only`, and verify post-merge `main` CI turns green.
````
