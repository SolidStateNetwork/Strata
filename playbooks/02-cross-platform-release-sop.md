# 02 - Cross-Platform Release SOP (Linux & Windows)

This SOP governs packaging, verification, and release publication for **Strata** across Linux and Windows.

## 1. Pre-Release Readiness Checklist

- [ ] All milestone items for the target release are checked in [`../memory/MILESTONES.md`](../memory/MILESTONES.md).
- [ ] `blood-linux` and `blood-windows` CI checks are green on `main`.
- [ ] Zero foreign-language files exist in the repository tree.
- [ ] `.blood-version` SHA-256 digests and `package.lock` entries match the tagged build.
- [ ] `SECURITY.md` reflects current pre-alpha upstream notices (`std.crypto` / `pkg/crypto` / `pkg/tls` and experimental `windows-x64` target status).
- [ ] `assets/manifest.json` `totalCreditsSpent` matches recorded assets.

## 2. Target Build Matrix

| Platform | Binary Output | Renderer | Mount Driver | Keyring Backend |
| :--- | :--- | :--- | :--- | :--- |
| **Linux (`x86_64`, `arm64`)** | `.blood-bin/strata` | Vulkan (`wgpu-native v29.0.1.1`) | `FUSE3` | `libsecret` (`dlopen`) |
| **Windows 10/11 (`x86_64`, experimental)** | `.blood-bin\strata.exe` | D3D12 | `WinFsp` | Credential Manager / DPAPI |

## 3. Release Packaging (Planned M5.3)

- **Linux:** `.deb`, `.rpm`, and `AppImage` with desktop entry and `assets/brand/strata-icon.svg`.
- **Windows:** `.msi` and NSIS `.exe` installer once the `windows-x64` Blood target exits experimental status and code signing is configured.
- Publish SHA-256 checksums for every release archive and verify zero embedded secrets before upload.
