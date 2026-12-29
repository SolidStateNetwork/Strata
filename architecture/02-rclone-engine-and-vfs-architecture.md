# 02 - Native Cloud Engine & VFS Architecture

> **Status:** Active (`100% Pure Blood v0.0.26`)  
> **Historical Note:** This specification retains its established filename for link stability. Under `ADR-007`, Strata replaced the earlier external CLI JSON-RPC bridge with **native Pure Blood cloud backends** (`packages/strata_providers`) and the **Pure Blood sync/VFS engine** (`packages/strata_engine`).

## 1. Engine Architecture Overview

```text
strata_ui (pkg/ui Vulkan / D3D12)
    └── strata_engine (pkg/bsqlite index, pkg/watch, pkg/walk, pkg/schedule, VFS/mount orchestrator)
            ├── strata_providers (native HTTP/XML/JSON cloud adapters)
            │       ├── memory_backend.blood   (deterministic in-memory test cloud)
            │       ├── s3.blood               (AWS S3, Cloudflare R2, B2, MinIO, Wasabi, Hetzner)
            │       ├── webdav.blood           (PROPFIND/MKCOL/GET-range/PUT/MOVE/DELETE)
            │       ├── oauth_clouds.blood     (Google Drive, OneDrive, Dropbox)
            │       └── oauth_pkce.blood       (PKCE loopback authorization flow)
            ├── strata_vault (SVLT1 chunked AEAD, SVCFG1 config, filename_crypt, Keyring)
            └── strata_core (pure types, bisync_planner, ignore, redact_secrets, tokens)
```

## 2. Native Cloud Provider Contract

Every backend implements a clean typed interface returning `RemoteObject`, `QuotaInfo`, and `ByteRange` reads, with failures normalized through `strata_providers.map_http_status` and `strata_core.redact_secrets`:

1. **In-Memory Cloud (`memory_backend.blood`):** Deterministic `MemCloudStore` supporting directories, files, quota accounting, and mock clock advancement for fast, offline CI tests.
2. **S3-Compatible Object Storage (`s3.blood`):** Path-style and virtual-host presets for AWS S3, Cloudflare R2, Backblaze B2, MinIO, Wasabi, and Hetzner, with SHA-256 payload hashing and HTTP byte-range headers.
3. **WebDAV (`webdav.blood`):** RFC 4918 `PROPFIND`, `MKCOL`, `GET` range, `PUT`, `MOVE`, and `DELETE` builders plus `pkg/xml` multistatus response parsing.
4. **OAuth Consumer Clouds (`oauth_clouds.blood` + `oauth_pkce.blood`):** Google Drive, OneDrive, and Dropbox REST URL builders, JSON list/quota parsers, and PKCE loopback authorization.

## 3. Virtual Filesystem (VFS) & Mount Drivers

| Platform | Mount Driver | Preflight Check | Cache Backing |
| :--- | :--- | :--- | :--- |
| **Linux** | `FUSE3` (`libfuse3-dev`) | `fusermount3` availability | Local bounded VFS cache + `pkg/bsqlite` metadata index |
| **Windows 10/11** | `WinFsp` | `WinFsp` service/DLL availability | Local bounded VFS cache + `pkg/bsqlite` metadata index |

### VFS Cache Profiles (`strata_core.VfsCacheMode`)

- **`Full` (Smart Balanced):** Reads and writes cached locally up to user quota for responsive random access and offline pins.
- **`Writes` (Ultra Lightweight):** Streams reads directly; stages writes locally until upload completes.
- **`Minimal` (Zero-Disk):** Minimizes local disk occupancy for read-heavy archival remotes.

## 4. Telemetry & Error Isolation

- Engine telemetry flows into `strata_core.EngineTelemetry` and `TransferItem` snapshots for the `Transfer & Activity Hub`.
- All provider and VFS errors map to `strata_core.StrataError` (`StrataErrorCode`) with centralized, idempotent `redact_secrets` filtering.
