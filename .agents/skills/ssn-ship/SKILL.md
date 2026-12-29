---
name: ssn-ship
description: "End-to-end GitHub pull request shipping workflow for pre-push verification, branch sync, structural diff and door-reversibility PR bodies, CheckRun and StatusContext polling, bounded retries, merging, and branch cleanup."
license: MIT
---

# SSN Ship Workflow

Use this skill only when the user explicitly authorizes pushing a branch, opening a pull request, or merging a pull request. Do not push or merge during local-only edits.

## Preconditions

- Confirm explicit authorization to push or merge in the current request.
- Confirm local verification passes with fresh exit code `0` output:
  - `./ssn verify-all`
  - `./ssn ui-verify`
  - `./ssn seam-audit --strict`
  - `./ssn audit-deps-ci --strict`
- Inspect `git status` and `git diff --stat` to ensure no unintended files, diagnostic probes, secrets, or build artifacts are staged.

## Pull Request Body Contract (Structural Visual + Reversibility)

Keep PR descriptions high-signal, plain-English, and aligned with `.ai/06-domain-glossary.md`:

1. **Compact Structural Summary:** Choose the smallest visual representation that makes the behavioral change clear: a module/file-tree delta, capability grant delta, state-transition sketch, or concise Mermaid diagram.
2. **Before / After Execution Evidence:** Cite concrete verification proof (failing-then-passing `pkg/verify` output, `./ssn verify-all`, or `./ssn ui-verify` results).
3. **Reversibility & Blast Radius:**
   - **Door Type:** Classify explicitly as **`Two-Way Door`** (trivially reversible via revert without data or container migration) or **`One-Way Door`** (irreversible `SVLT1`/`SVCFG1` format change, capability expansion, public contract break, or `pkg/bsqlite` schema migration).
   - **Blast Radius:** Name the exact packages and platform targets (Linux / Windows) affected.

## Standard Shipping Sequence

1. **Sync with base branch:** Rebase or update cleanly onto up-to-date `main` and re-run verification if commits changed.
2. **Push branch:** Push the feature branch (`git push -u origin <type>/<slug>`) without force-pushing or using `--no-verify`.
3. **Open PR:** Author the PR body following `.github/PULL_REQUEST_TEMPLATE.md` via `gh pr create --base main --head <type>/<slug>`.
4. **Poll checks and merge:** Watch Linux (`blood-linux`) and Windows (`blood-windows`) CI checks until both complete green:

```bash
gh pr checks <pr-number> --watch
gh pr merge <pr-number> --merge --delete-branch
```

Never combine `git` and `gh` in ambiguous ways, never bypass failing checks, and never merge on timeout.

## Check Classification Rules

- **pass:** Completed with `success`, `neutral`, or `skipped` (`SUCCESS` for status contexts).
- **pending:** Still `queued`, `in_progress`, or `PENDING`.
- **fail:** Any `failure`, `timed_out`, `cancelled`, `action_required`, `stale`, `startup_failure`, `FAILURE`, or `ERROR`.

## Cleanup

After a successful merge:

- Confirm the pull request state is `MERGED`.
- Delete the merged remote and local branch, switch to `main`, and pull `--ff-only`.
- Report the PR number, merge method, door classification, check summary, and cleaned branch name.
