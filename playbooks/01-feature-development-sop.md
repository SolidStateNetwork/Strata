# 01 - Feature Development Standard Operating Procedure (Pure Blood v0.0.26)

This SOP defines the repeatable workflow for every feature, fix, or governance change in `SolidStateNetwork/Strata`.

## 1. Before You Write Code

1. Read [`../AGENTS.md`](../AGENTS.md) and matching scoped rules:
   - [`.agents/stacks/blood.md`](../.agents/stacks/blood.md) for all `.blood` files and manifests.
   - [`.agents/rules/blood-multi-os-engine.md`](../.agents/rules/blood-multi-os-engine.md) for `packages/strata_*/**`.
   - [`.agents/rules/blood-gpu-ui-craft.md`](../.agents/rules/blood-gpu-ui-craft.md) for `packages/strata_ui/**` and `packages/ssn_ui_audit/**`.
2. Review `.ai/01-architecture.md` through `.ai/06-domain-glossary.md` and `memory/PROJECT_STATE.md`.
3. Create a focused `<type>/<slug>` branch from up-to-date `main`. Never push directly to `main`, never use `--no-verify`, and never force-push.

## 2. Implementation Standards

- Keep every `.blood` file **`<= 300` lines**, LF line endings, `//` and `///` comments only, and 100% English prose/identifiers.
- Never add foreign-language source files or manifests (`.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`, `pyproject.toml`, `go.mod`).
- Keep `caps:` least privilege in every `package.blood` (`strata_core` remains `caps: []`).
- Route crypto calls through `service VaultCrypto`, error messages through `strata_core.redact_secrets`, and relative paths through `strata_core.validate_relative_path`.
- Add `pkg/verify` unit tests covering both normal and adversarial edge cases.

## 3. Mandatory Verification Gates

Run locally until every command exits `0`:

```bash
./ssn verify-all
./ssn seam-audit --strict
./ssn eval-routing
./ssn audit-deps-ci --strict
./ssn manager --verify
```

On Windows PowerShell, use `scripts/bootstrap-blood.ps1` and the `.blood-bin\*.exe` commands documented in `.github/workflows/ci.yml`.

## 4. Memory Sync & PR Delivery

1. Update [`../memory/PROJECT_STATE.md`](../memory/PROJECT_STATE.md) and [`../memory/MILESTONES.md`](../memory/MILESTONES.md) when capabilities or milestones change.
2. Prepend the next sequential `### [BB-XXX]` entry in [`../memory/BLACKBOX.md`](../memory/BLACKBOX.md).
3. Commit using Conventional Commits (`<type>(<scope>): <summary>`).
4. Push the branch, open a PR using [`.github/PULL_REQUEST_TEMPLATE.md`](../.github/PULL_REQUEST_TEMPLATE.md), wait for green `blood-linux` and `blood-windows` CI checks, and merge via `gh pr merge --merge --delete-branch`.
