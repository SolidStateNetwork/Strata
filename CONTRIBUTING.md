# 🤝 Contributing to Strata

Thank you for your interest in contributing to **Strata**! Our goal is to build the most capable, modern, and user-friendly open-source cloud sync and virtual drive client for Linux and Windows.

---

## 🧭 Architecture-First & AI-Ready Workflow

Strata uses a structured **Architecture & Memory Lexicon** (`architecture/` and `memory/`) so both human engineers and AI coding assistants share a single source of truth:

1. **Read the Architecture Specs:** Before implementing a major feature, check [`architecture/`](./architecture/) to ensure your design aligns with our core standards:
   - [`00-product-vision.md`](./architecture/00-product-vision.md)
   - [`01-tech-stack-and-monorepo.md`](./architecture/01-tech-stack-and-monorepo.md)
   - [`02-rclone-engine-and-vfs-architecture.md`](./architecture/02-rclone-engine-and-vfs-architecture.md)
   - [`03-sync-and-mirror-modes.md`](./architecture/03-sync-and-mirror-modes.md)
   - [`04-security-and-zero-knowledge.md`](./architecture/04-security-and-zero-knowledge.md)
2. **Check Project State & Milestones:** Review [`memory/PROJECT_STATE.md`](./memory/PROJECT_STATE.md) and [`memory/MILESTONES.md`](./memory/MILESTONES.md) to see what is currently in progress.
3. **Zero-Secret Policy:** Never commit OAuth client secrets, `rclone.conf` files, personal tokens, private keys, personal email addresses, or hardcoded local user paths. Run the cross-platform initializer after cloning to enable the Git pre-commit guardrail and verify toolchain readiness:
   ```bash
   node scripts/init-project.mjs
   ```

---

## 🛠️ Tech Stack Requirements

- **Backend / Core Daemon:** Rust (stable toolchain, Edition 2024) + Tauri v2
- **Frontend / UI:** React 19 + TypeScript + Tailwind CSS (Vite)
- **Tooling & Governance Scripts:** Node.js 22+
- **Storage Engine:** `rclone` (`v1.68+` recommended for `rcd` JSON-RPC and `bisync`)
- **Virtual Filesystem Drivers (for Mount Mode):**
  - **Linux:** `fuse3` (`libfuse3-dev`)
  - **Windows:** `WinFsp`

---

## 🔄 Pull Request Checklist

- [ ] Open a PR from a focused `<type>/<slug>` branch against `main` (do not push directly to `main`).
- [ ] `npm run verify:all` (`verify:lexicon`, `verify:skills`, `typecheck`, `build`) exits `0`.
- [ ] Rust checks pass (`cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check`, `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`, and `cargo test --manifest-path src-tauri/Cargo.toml`).
- [ ] No secrets, tokens, personal emails, or hardcoded local paths are included in the diff.
- [ ] Relevant documentation in `architecture/` or `memory/` is updated if architectural behavior changed.

By contributing to Strata, you agree that your contributions will be licensed under the **[GNU General Public License v3.0 (GPL-3.0)](./LICENSE)**.
