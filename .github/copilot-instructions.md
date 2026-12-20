# GitHub Copilot Instructions - Strata

Read and obey [`AGENTS.md`](../AGENTS.md) as the single source of truth before taking any action in `SolidStateNetwork/Strata`.

1. **Single-Repository Isolation:** Operate strictly inside `CWD` (`../` is forbidden).
2. **Language & Line Endings:** Chat in German; write 100% of repository files, comments, commits, and PRs in English with `LF` line endings (Windows `.ps1`/`.bat`/`.cmd`/`.wxs` use `CRLF`).
3. **Clean-Room Zero-Secret Policy:** Never commit credentials, `rclone.conf`, `.env*`, private keys, personal emails, or workstation paths.
4. **Scoped Rules:** Read `.agents/rules/rust-tauri-multi-os.md` before editing `src-tauri/**` and `.agents/rules/desktop-ui-craft.md` before editing `src/**`.
5. **Feature Branch & PR Workflow:** Never push directly to `main`, never use `--no-verify`, and never force-push.
6. **Mandatory Gates:** Run `npm run verify:all`, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test` before opening or merging a PR.
7. **Memory Sync:** Update `memory/PROJECT_STATE.md`, `memory/MILESTONES.md`, and prepend `[BB-XXX]` to `memory/BLACKBOX.md` when behavior or architecture changes.
