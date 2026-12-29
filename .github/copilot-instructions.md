# GitHub Copilot Instructions - Strata

Read and obey [`AGENTS.md`](../AGENTS.md) as the single source of truth before taking any action in `SolidStateNetwork/Strata`.

1. **Single-Repository Isolation:** Operate strictly inside `CWD` (`../` is forbidden).
2. **Dual Licensing:** Product root (`LICENSE`) is `GPL-3.0-only`; `.agents/**` governance layer is `MIT`.
3. **Language & Line Endings:** Chat in German; write 100% of repository files, comments, commits, and PRs in English with `LF` line endings.
4. **100% Pure Blood `v0.0.26`:** Zero foreign languages (`.py`, `.go`, `.rs`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `Cargo.toml`, `package.json`, `pyproject.toml`, `go.mod`). Keep every `.blood` file `<= 300` lines and `caps:` minimal. Only minimal C23 keyring shims live in `packages/strata_vault/c/`.
5. **Clean-Room & Security:** Never commit credentials, tokens, `.env*`, private keys, personal emails, or workstation paths. Keep pre-alpha `std.crypto` encapsulated behind `service VaultCrypto`.
6. **Governance Context:** Consult `.ai/01..06-*.md`, `.agents/stacks/blood.md`, `.agents/rules/blood-multi-os-engine.md`, `.agents/rules/blood-gpu-ui-craft.md`, active hooks (`.agents/hooks.json` -> `.blood-bin/ssn-hooks`), `.blood-bin/ssn-memory-mcp`, `11` subagents (`.agents/agents/ssn-*.md`), and `14` MIT skills (`.agents/skills/`).
7. **Feature Branch & PR Workflow:** Never push directly to `main`, never use `--no-verify`, never force-push.
8. **Mandatory Gates:** Run `./ssn verify-all`, `./ssn ui-verify`, `./ssn seam-audit --strict`, `./ssn eval-routing`, and `./ssn audit-deps-ci --strict` before opening or merging a PR.
9. **Memory Sync:** Update `memory/PROJECT_STATE.md`, `memory/MILESTONES.md`, and prepend `[BB-XXX]` to `memory/BLACKBOX.md` when behavior or architecture changes.
