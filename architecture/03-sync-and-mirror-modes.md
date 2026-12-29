# 03 - Sync Modes, Mirror Directions & Real-Time Watcher

> **Status:** Active (`100% Pure Blood v0.0.26`)  
> **Core Modules:** `packages/strata_core/src/bisync_planner.blood`, `packages/strata_core/src/ignore.blood`, `packages/strata_engine/`

## 1. Three Storage Modes (`strata_core.StorageMode`)

1. **Stream Mount:** Mounts the remote as a virtual drive (`FUSE3` on Linux, `WinFsp` on Windows). Files stay in the cloud until accessed and are cached locally within the VFS quota.
2. **Hybrid Smart Pinning:** Extends Stream Mount by pinning selected subfolders locally so active projects stay readable and writable offline while the rest of the remote consumes minimal disk space.
3. **Full Offline Mirror:** Synchronizes selected remote folders with real local directories so files remain accessible natively even without a mounted virtual drive.

## 2. Three Mirror Directions (`strata_core.MirrorDirection`)

| Direction | Behavior | Typical Use Case |
| :--- | :--- | :--- |
| **Bi-Directional (`Local <-> Cloud`)** | Reconciles changes in both directions using `plan_reconcile` | Active multi-device workspace folders |
| **Backup Mirror (`Local -> Cloud`)** | Uploads local additions and edits; optional archive protection for deletes | Photo libraries, workstation backups |
| **Download Mirror (`Cloud -> Local`)** | Pulls remote state to local disk or NAS without pushing local edits | Read-only local mirrors and archival drives |

## 3. Pure Reconcile Planner (`bisync_planner.blood`)

`strata_core.plan_reconcile` evaluates local, remote, and baseline metadata (stored in `pkg/bsqlite`) deterministically without I/O side effects, emitting typed `SyncAction` decisions:

- No-op when baseline matches both sides.
- Upload / download when only one side changed.
- Safe delete propagation only when the unchanged side matches the last known baseline.
- Explicit **Conflict** emission when both sides diverged concurrently, naming preserved copies via `conflict_filename(rel_path, os_tag, ts)` (`Keep Local`, `Keep Cloud`, or `Keep Both`).

## 4. Real-Time Watcher & Ignore Filtering

- **Watcher (`pkg/watch`):** Observes local filesystem events (`inotify` on Linux, `ReadDirectoryChangesW` on Windows).
- **Debouncer (`pkg/schedule`):** Coalesces bursts of editor saves into bounded incremental reconcile runs instead of scanning the entire tree on every byte written.
- **Ignore Rules (`ignore.blood`):** Applies `default_ignore_patterns()` and user `.strataignore` globs while enforcing `validate_relative_path` against traversal (`..`), drive prefixes, null bytes, and empty segments.

## 5. Verification

- Unit tests in `packages/strata_core/src/core_tests.blood` verify `plan_reconcile`, `conflict_filename`, `validate_relative_path`, and `is_ignored`.
- Provider tests in `packages/strata_providers/src/providers_tests.blood` exercise sync behavior against the deterministic `MemCloudStore`.
