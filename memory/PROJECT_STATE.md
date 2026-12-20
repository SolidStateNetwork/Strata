# 📊 PROJECT_STATE — Real-Time Status Matrix of Strata

> **Single Source of Truth (SSOT) for the current development state of all modules.**  
> Updated immediately after every completed engineering milestone.

---

## 1. Project Profile

| Property | Value |
| :--- | :--- |
| **Project Name** | **Strata** (`SolidStateNetwork/Strata`) |
| **Summary** | Modern Open-Source Cloud Sync & Virtual Drive Client ("Best of rclone & Insync") |
| **Target Platforms** | **Linux** (Wayland / X11) & **Windows** (Windows 10 / 11) |
| **License** | **GNU General Public License v3.0 (GPL-3.0)** |
| **Tech Stack** | **Tauri v2 (Rust)** + **React 19 / TypeScript / Tailwind CSS v4 / coss ui (Base UI)** + **`rclone rcd` Engine** |
| **Current Phase** | ⚙️ **Phase 2 in Progress (`M2.1` / `CORE-RCD` Completed -> Next: `M2.2` OS Keyring & `rclone.conf` Encryption)** |

---

## 2. Subsystem & Module Status Matrix

| Module ID | Component | Path / Scope | Description | Status |
| :--- | :--- | :--- | :--- | :---: |
| **`ARCH-LEXICON`** | **Architecture & AI Lexicon** | `architecture/`, `memory/`, `.agents/`, `DESIGN.md`, `UX.md`, `AGENTS.md`, `assets/` | Multi-OS Governance v2, `DESIGN.md` v2, `UX.md` v1, `26` Merkle-pinned skills (incl. read-only `strata-devops-manager` + `npm run manager:audit`), `assets/manifest.json` (`2.5` credits spent across `10` tracked assets), executed `assets/HIGGSFIELD_SHOTLIST.md`, clean-room Node.js `.mjs` gates (`verify:tokens`, `ui:verify`), `audit_readme.py` CI gate, Tauri CSP hardening & Node 24 Linux/Windows CI matrix | 🟢 `READY` |
| **`UI-SHELL`** | **Tactile Precision Desktop Cockpit** | `src/components/ui/`, `ux/`, `layout/`, `overlays/`, `src/routes/`, `src/App.tsx`, `src/stores/` | Tailwind CSS v4, self-hosted `@fontsource-variable/*`, Dual-Theme Amber/Copper (`data-mode="dark"\|"light"`), `coss ui` (Base UI), `react-resizable-panels` v4 split panes, `4` `UX.md` routes with `React.lazy()` code-splitting (`< 500 kB` main chunk), sliced store (`useStrataStore.ts` + `remoteMutations.ts`), `CommandPalette`, `ConflictModal`, `ToastRegion`, `ui:verify` (`12/12` renders) | 🟢 `READY` |
| **`UI-EXPLORER`** | **Headless Folder Tree & 3-Mode Switch** | `src/components/explorer/`, `modes/`, `src/routes/remotes/[remoteId]/files.tsx` | `@headless-tree/react` `28px` rows, tri-state selective sync (`Space`), `Pin Offline` (`P` + Tier-1 Undo), 3-mode `SegmentedSwitch` (`Stream` \| `Hybrid` \| `Mirror`), IEC byte units & copy-checkmark path chip | 🟢 `READY` |
| **`BRAND-ASSETS`** | **Multi-OS Icons, Shotlist & Flagship README** | `assets/brand/`, `assets/source/`, `assets/onboarding/`, `assets/readme/`, `src-tauri/icons/`, `README.md` | Deterministic `strata-icon.svg` & `strata-tray-monochrome.svg` (retained as compiled Tauri desktop icon bundle `.png`, `.icns`, `.ico`), executed 5-slot Higgsfield/Nano Banana 3 concept pass (`app-icon-tactile-master.png` + 4 transparent `.webp` onboarding/vault cutouts `<= 123 KB`, `totalCreditsSpent: 2.5` of `52` budget), real dual-theme cockpit PNGs, 3 pure README SVGs & `audit_readme.py` verified `README.md` | 🟢 `READY` |
| **`CORE-RCD`** | **Rclone RC Daemon Controller** | `src-tauri/src/engine/`, `error.rs`, `security/redact.rs`, `ipc/mod.rs` | Thread-safe `RcdEngineController`, ephemeral 256-bit CSPRNG `Zeroizing` Basic Auth via child env vars, Linux `0o700`/`0o600` Unix socket + Windows `127.0.0.1:0` loopback HTTP/1.1 JSON-RPC transport, `core/stats` telemetry worker (`"strata://telemetry"`), centralized secret redaction (`proptest`), graceful degradation & bounded crash recovery | 🟢 `READY` |
| **`CORE-SECURITY`** | **OS Keyring & 1-Click Crypt** | `src-tauri/src/security/` | Encryption of `rclone.conf` via OS Keyring + zero-knowledge `crypt` setup wizard | ⚪ `PLANNED (M2)` |
| **`MODE-STREAM`** | **Virtual Drive (Lightweight Mount)** | `src-tauri/src/mount/` | `FUSE3` (Linux) & `WinFsp` drive mount (`Z:` on Windows) with VFS cache manager | ⚪ `PLANNED (M3)` |
| **`MODE-MIRROR`** | **Real-Time Mirror & File Watcher** | `src-tauri/src/sync/`, `watcher/` | Native Rust `notify` watcher + 3 mirror directions (`2-Way`, `Local→Cloud`, `Cloud→Local`) | ⚪ `PLANNED (M4)` |
| **`MODE-HYBRID`** | **Hybrid Smart Pinning & Conflicts** | `src-tauri/src/sync/` | Pin individual subfolders offline inside a virtual cloud mount + side-by-side conflict UI | ⚪ `PLANNED (M4)` |
| **`OS-PACKAGING`** | **Cross-Platform Installers & Tray** | `src-tauri/`, `.github/workflows/` | System tray, autostart, Linux (`.deb`, `.rpm`, `AppImage`) & Windows (`.msi`, `.exe`) | ⚪ `PLANNED (M5)` |
