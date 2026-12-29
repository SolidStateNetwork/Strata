---
spec_version: "1.0"
project: "Strata"
platform_profile: "desktop-app"
archetype: "developer-tool"
token_source: "DESIGN.md"
scroll_owner: "inner-canvas"
breakpoints:
  mobile_max: 767
  tablet_max: 1179
  desktop_min: 1180
shell_budget:
  desktop_viewport: 1320
  left_nav_px: 260
  right_panel_px: 320
  outer_padding_px: 0
  content_min_px: 520
  collapse_priority:
    - panel: "right_panel"
      below_px: 1180
    - panel: "left_nav"
      below_px: 1024
z_index_scale:
  base: 0
  sticky: 10
  navigation: 20
  drawer: 30
  modal: 40
  popover: 50
  toast: 60
  tooltip: 70
thresholds:
  modal_max_fields: 4
  no_spinner_below_ms: 150
  skeleton_min_ms: 150
  toast_auto_dismiss_ms: 4000
  min_touch_target_px: 44
layout_primitives:
  - "AppShell"
  - "PageHeader"
  - "PageSection"
  - "DataStateBoundary"
---

# UX.md - Structural Desktop Specification for Strata

## 0. Product & Domain Topology

- **Core value loop:** A user connects a cloud remote (optionally wrapped in an `SVLT1` zero-knowledge vault), chooses a storage mode (`Stream Mount`, `Hybrid Smart Pinning`, or `Full Offline Mirror`), configures folder-level sync or offline pins inside a fast virtualized tree, and monitors live transfers and conflicts from one persistent desktop cockpit.
- **Auth and role boundary:** `Single-User Authenticated` (local desktop OS user owning the OS Keyring `SecretService` or `Windows Credential Manager & DPAPI` master key and per-remote OAuth tokens; zero multi-tenant RBAC).
- **Platform profile:** `Pointer + Keyboard First` desktop utility running on Linux (`Wayland`/`X11`, `WebKitGTK 4.1`, `FUSE3`) and Windows 10/11 (`WebView2`, `WinFsp`) with minimum window geometry `1024x680px` and default `1320x840px`.

---

## 1. Spatial Architecture & App Shell

Persistent edge-to-edge split shell (`0px` outer padding) with `1px` structural hairlines dividing navigation, content canvas, optional right inspector, and collapsible bottom transfer hub.

```text
+------------------------------------------------------------------------------+
| Header / Topbar (48px, z:20): Remote Title | ModeSwitch | Ctrl+K | Theme     |
+------------------+----------------------------------+------------------------+
| Left Sidebar     | Main Explorer / Active Route     | Right Inspector Drawer |
| (260px, z:20)    | (flex, min 520px, scroll owner)  | (320px, z:30 overlay   |
| - Remotes list   |                                  |  below 1180px)         |
| - Quota meters   | - Active PageHeader + filters    | - Mirror direction     |
| - + Add Remote   | - Virtualized FolderTree (28px)  | - VFS cache slider     |
| - Activity nav   |   or Route View                  | - Crypt vault toggle   |
| - Settings nav   |                                  | - .strataignore rules  |
+------------------+----------------------------------+------------------------+
| TransferHub Drawer (36px collapsed / 220px expanded, z:30): Speed | Progress |
+------------------------------------------------------------------------------+
```

### Viewport Budget Proof Table

| Breakpoint | Fixed Chrome (`px`) | Outer Padding (`px`) | Available Content Width (`px`) | Collapse Action |
| :--- | :--- | :--- | :--- | :--- |
| `1320px` (Default) | `260 + 320 = 580` | `0` | `740` (`>= 520px` min) | Full 3-column cockpit visible |
| `1180px` (`desktop_min`) | `260 + 320 = 580` | `0` | `600` (`>= 520px` min) | Minimum 3-column split width |
| `1024px` (Window Min) | `260` (inspector sheet) | `0` | `764` (`>= 520px` min) | `right_panel` collapses to `z:30` slide-over sheet |
| `767px` (Narrow Fallback) | `0` (both sidebars sheets) | `0` | `767` (`>= 520px` min) | `left_nav` and `right_panel` collapse to `z:30` sheets |

---

## 2. Scroll, Viewport & Z-Index Contract

- **Scroll ownership:** `inner-canvas` - exactly **one** vertical scroll region is active inside the main route viewport (`overflow-y: auto`) at any time. The outer window body uses `h-screen overflow-hidden`; nested full-height vertical scrollbars are forbidden. Secondary drawers (`Sidebar`, `InspectorDrawer`, expanded `TransferHub`) scroll strictly within their bounded pane height when content exceeds viewport height.
- **Sticky regions:** Top `Header` (`48px`), explorer column header bar (`32px`), and `TransferHub` handle strip (`36px` collapsed) remain pinned. Main scrollable content reserves `scroll-padding-bottom: 44px` when the transfer strip is collapsed so the final row is never hidden beneath the bar.
- **CLS protection:** Fixed row heights (`28px` tree rows, `40px` transfer rows, `52px` sidebar remote items), fixed header height (`48px`), and reserved skeleton geometry prevent layout shifts during async `strata_engine` loads and telemetry updates.

### Z-Index Scale (Synchronized with `DESIGN.md`)

| Layer Token | `z-index` | Assigned Surfaces |
| :--- | :--- | :--- |
| `base` | `0` | Window canvas, folder tree, settings body |
| `sticky` | `10` | Explorer column headers, sticky section headers |
| `navigation` | `20` | `48px` Header, `260px` Sidebar |
| `drawer` | `30` | Overlay `InspectorDrawer` (`< 1180px`), expanded `TransferHub`, collapsed `Sidebar` sheet |
| `modal` | `40` | `CommandPalette` (`560px`), `ConflictModal` (`680px`), Tier-2 destructive confirmations (`460px`) |
| `popover` | `50` | Context menus, dropdown selects, filter popovers |
| `toast` | `60` | Transient status and undo toasts (`4000ms` auto-dismiss) |
| `tooltip` | `70` | Truncated path tooltips, keyboard shortcut hints |

---

## 3. Core Page Archetypes (Blueprints)

### Archetype: ExplorerCockpit

- **Purpose & max-width:** Primary workspace for inspecting a connected cloud remote, switching sync modes (`Stream`, `Hybrid`, `Mirror`), toggling selective sync checkboxes, pinning offline folders, and editing per-folder policies. Edge-to-edge flexible canvas (`min 520px`, uncapped width).
- **Primary CTA position & target:** Top-right header slot - `Mount Drive` or `Sync Now` (`32px` primary button), plus inline `Pin Offline` toggle per row and `+ Add Remote` at the bottom of the left sidebar.

```text
+--------------------------------------------------+
| [Remote Name]  (Stream | Hybrid | Mirror)  [Sync]|
| [Filter path...]   [Filter: All]  [Show Pinned]  |
+--------------------------------------------------+
| Name                    Mode     Size    Status  |
| v [x] Projects          Hybrid   4.2 GiB Synced  |
|   [x] Specs (CRYPT)     Pinned   180 MiB Local   |
| > [ ] Media Archive     Stream  14.8 GiB Cloud   |
+--------------------------------------------------+
```

### Archetype: TransferConsole

- **Purpose & max-width:** Dedicated full-height view for inspecting live upload/download queues, bandwidth history sparkline, structured `strata_engine` activity logs, and unresolved conflict entries. Edge-to-edge canvas (`min 520px`, log table `tabular-nums`).
- **Primary CTA position & target:** Top-right header slot - `Pause All` or `Resume All` (`32px` secondary/primary toggle), plus per-conflict `Resolve Conflict` button opening `ConflictModal` (`680px`).

```text
+--------------------------------------------------+
| Transfers & Activity      [Tabs: Queue|Logs|Conf]|
| [Pause All] [Retry Failed] [Export Redacted Log] |
+--------------------------------------------------+
| Bandwidth: 18.4 MiB/s up | 42.1 MiB/s down       |
| [====== scaleX sparkline or meter (72px) ======] |
+--------------------------------------------------+
| File                Dir  Rate      ETA    State  |
| backup-2026.tar.zst UP   18.4/s    00:12  Active |
| report-final.pdf    DN   -         -      Done   |
+--------------------------------------------------+
```

### Archetype: OnboardingWizard

- **Purpose & max-width:** Centered guided setup flow for connecting a new cloud provider (OAuth PKCE, S3/WebDAV/SFTP), verifying OS mount prerequisites (`fusermount3` or `WinFsp`), or wrapping a folder in a 1-click zero-knowledge `SVLT1` vault. Centered column `max-width: 640px`.
- **Primary CTA position & target:** Bottom-right step footer - `Continue`, `Connect Remote`, or `Create Vault` (`32px` primary button); `Cancel` or `Back` aligned left of primary action.

```text
+--------------------------------------------------+
| Step 1 of 3: Connect Cloud Provider     [Cancel] |
+--------------------------------------------------+
|  [ Google Drive ]   [ OneDrive ]   [ Dropbox ]   |
|  [ S3 Compatible ]  [ WebDAV ]     [ SFTP ]      |
|  +--------------------------------------------+  |
|  | [ ] Wrap in Zero-Knowledge Vault (crypt)   |  |
|  +--------------------------------------------+  |
|  [Back]                             [Continue]   |
+--------------------------------------------------+
```

### Archetype: SystemSettings

- **Purpose & max-width:** Structured preference sheet for engine daemon settings, VFS cache directory and global quota, `.strataignore` defaults, theme polarity (`dark`, `light`, or `system`), reduced motion toggle, autostart, and OS Keyring diagnostics. Single reading column `max-width: 720px`.
- **Primary CTA position & target:** Sticky footer bar shown only when `isDirty` is true (`Save Changes` primary button + `Discard` secondary button); immediate actions (`Purge Cache`, `Run Preflight`) sit right-aligned inside their section row.

```text
+--------------------------------------------------+
| Settings                           [Run Doctor]  |
+--------------------------------------------------+
| Appearance         [Dark | Light | System]       |
| Reduced Motion     [Toggle]                      |
| VFS Cache Path     [/home/<user>/.cache/strata]  |
| Max Cache Quota    [---- 25 GiB ----]            |
| OS Keyring Status  Connected (SecretService)     |
| [Discard]                         [Save Changes] |
+--------------------------------------------------+
```

---

## 4. Navigation, Route Graph & URL Persistence

```mermaid
flowchart LR
  Root["/"] --> Explorer["/remotes/:remoteId/files (ExplorerCockpit)"]
  Explorer --> Activity["/activity (TransferConsole)"]
  Explorer --> Onboarding["/onboarding (OnboardingWizard)"]
  Explorer --> Settings["/settings (SystemSettings)"]
  Explorer -. "Ctrl+K" .-> Palette["CommandPalette (560px Modal)"]
  Explorer -. "Row Action" .-> Inspector["InspectorDrawer (320px)"]
  Activity -. "Resolve" .-> Conflict["ConflictModal (680px)"]
  Onboarding --> Explorer
  Settings --> Explorer
  Palette --> Explorer
  Palette --> Activity
  Palette --> Onboarding
  Palette --> Settings
```

### Route Reachability Table

| Route | Archetype | Entry Trigger | Primary Action | Exit or Cancel Fallback |
| :--- | :--- | :--- | :--- | :--- |
| `/remotes/:remoteId/files` | `ExplorerCockpit` | Sidebar remote click, app launch default, or `CommandPalette` | Toggle sync/pin selection, switch mode, or mount remote | Return to previous remote or open `/onboarding` if zero remotes exist |
| `/activity` | `TransferConsole` | Sidebar `Activity` nav, expanded `TransferHub` pop-out, or `CommandPalette` | Inspect queue, pause/resume transfers, or open `ConflictModal` | Click sidebar remote or press `Alt+ArrowLeft` to return to `/remotes/:remoteId/files` |
| `/onboarding` | `OnboardingWizard` | Sidebar `+ Add Remote`, empty-state CTA, or `CommandPalette` | Connect provider via OAuth PKCE or credentials and optional `crypt` vault | `Cancel` button or `Esc` returns to previous active remote (or empty cockpit) |
| `/settings` | `SystemSettings` | Sidebar `Settings` nav, tray menu, or `CommandPalette` | Update VFS quota, theme polarity, autostart, or run diagnostics | `Back` or sidebar nav click (prompts `isDirty` guard if unsaved changes exist) |

### State Persistence Matrix

| State Category | Storage Location | Parameter or Key Example | Reset Trigger |
| :--- | :--- | :--- | :--- |
| Active Route & Tab | `URL Query` | `/activity?tab=conflicts`, `/remotes/:remoteId/files?filter=pinned` | Navigation to another route or explicit `Clear Filter` |
| Tree Search Query | `URL Query` | `?q=reports` | Clicking `X` clear button or pressing `Esc` in search input |
| Theme Polarity | `LocalStorage` | `localStorage.strata_theme_mode` (`"dark" \| "light" \| "system"`) | Explicit toggle in `SystemSettings` or header |
| Split Pane Widths & Collapsed State | `LocalStorage` | `localStorage.strata_layout_v1` (`left`, `right`, `hubOpen`) | `Reset Layout` command in `CommandPalette` |
| Reduced Motion Override | `LocalStorage` | `localStorage.strata_motion_mode` (`"system" \| "reduced"`) | Toggle in `SystemSettings` |
| `SVLT1` Vault Passphrase & Salt | `Ephemeral Memory` | `std.crypto.Secret` inside wizard or unlock modal only | Wiped via `Secret.wipe` and `std.mem.volatile_zero` on submit, cancel, or close |
| Pending Transfer Telemetry | `Ephemeral Memory` | `strata_ui` state fed by `strata_engine` throttled telemetry snapshots | Rehydrated from `pkg/bsqlite` metadata index on restart |

---

## 5. Overlay & Feedback Decision Matrix

| Pattern | Trigger Condition & Max Fields | Dimensions (`px`) | Dismiss Behavior |
| :--- | :--- | :--- | :--- |
| **`InspectorDrawer`** | Selecting a folder/remote policy action (`<= 6` grouped policy controls; inline `320px` pane on `>= 1180px`, slide-over sheet below `1180px`) | `320px` width, full pane height (`z:30`) | Collapse button or `Esc` (sheet mode); pinned when `>= 1180px` |
| **`CommandPalette`** | `Ctrl+K` or header search trigger (`1` search input + keyboard list) | `560px` width, max `420px` height (`z:40`) | `Esc` or backdrop click; restores prior focus |
| **`ConflictModal`** | Clicking `Resolve Conflict` on conflicted file (`0` free-text inputs; 3 explicit resolution buttons) | `680px` width (`z:40`) | `Esc` or `Cancel` button leaves conflict unresolved safely |
| **`Tier-2 Destructive Modal`** | Irreversible actions (`Disconnect Remote`, `Purge Cache`, `Delete Archive`; `<= 1` confirmation input) | `460px` width (`z:40`) | `Esc` or `Cancel` button; backdrop click disabled during confirm |
| **Inline Copy Feedback** | Clicking copy icon on path, remote ID, or redacted diagnostics | Inline `16px` icon swap to checkmark (`2000ms`) | Automatic revert after `2000ms` |
| **Toast Notification** | Reversible completions and Tier-1 undo actions (`Paused remote`, `Pinned offline`) | `360px` max width (`z:60`, bottom-right) | Auto-dismiss after `4000ms` (paused on hover/focus) or manual `X` |
| **Persistent System Banner** | Missing `fusermount3`/`WinFsp`, locked OS Keyring, or unreachable cloud backend | Full canvas width, `40px` min height (`z:10`) | Never auto-dismisses; clears only when health check passes |

---

## 6. Mandatory View States (4-State Matrix)

| View & Component | `Loading` (Skeleton Geometry) | `Empty` (Copy + Primary CTA) | `Error` (Message + Retry Action) | `Populated` (Density & Overflow) |
| :--- | :--- | :--- | :--- | :--- |
| **`/remotes/:remoteId/files` (`ExplorerCockpit`)** | `8` static `28px` skeleton rows matching Name, Mode, Size, Status columns (`>= 150ms` delay) | `"No files match this view."` (or `"No cloud remotes connected."`) + `Clear Filters` or `Add Remote` primary button | Persistent inline banner with `StrataError.code`, redacted message, and `Retry` button | Virtualized `28px` rows (`100,000+` nodes supported), `min-w-0 truncate` names, right-aligned `tabular-nums` sizes |
| **`/activity` (`TransferConsole`)** | `4` `40px` row skeletons + static `72px` sparkline groove (`>= 150ms` delay) | `"Queue is idle. File changes appear here automatically."` + `View Files` secondary button | Inline banner `"Could not read transfer stats."` + `Retry` button | Capped virtual list of active/completed jobs, right-aligned `tabular-nums` rate and ETA, `-` when null |
| **`/onboarding` (`OnboardingWizard`)** | Provider capability skeleton cards (`2` rows x `3` cols, `64px` height) | `"Select a provider to configure access."` + disabled `Continue` button until selection | Inline error card under step form (e.g., `"OAuth loopback timed out."`) + `Retry Authorization` | `640px` centered card, `<= 4` fields per step, explicit `crypt` toggle row |
| **`/settings` (`SystemSettings`)** | `5` labeled `32px` input row skeletons (`max-w: 720px`) | `"No custom ignore rules configured."` + `Add Default Rules` button | Persistent section error showing keyring/driver status + `Run Doctor` button | Single column `720px` max, `16px` section spacing, sticky footer only when `isDirty` |
| **`InspectorDrawer` (`320px`)** | `3` stacked policy block skeletons (`48px` height) | `"Select a folder or remote to configure sync policies."` + `Select Root` button | Inline error `"Failed to load folder policy."` + `Reload` button | Grouped controls (`Mode`, `Direction`, `Cache Quota`, `Crypt Vault`), vertical scroll inside pane |
| **`TransferHub` (Bottom Drawer)** | Single `36px` status strip showing `"Connecting engine..."` | Collapsed strip displays `"All synced - Idle"`; expanded shows `"No active transfers"` | Strip switches accent to `--strata-status-danger` + `"Engine error"` + `View Details` | `36px` collapsed strip (`z:30`); `220px` expanded tabbed panel (`140–360px` resizable) |

---

## 7. Mutation, Form & Permission Ergonomics

- **Form validation timing:** Validate fields on `blur` and on `submit` (never scream errors before the user finishes typing the first character). Clear field errors immediately on valid input change.
- **Submit & optimistic UI policy:** Lock submit button immediately on async RPC dispatch, preserve button width with inline `14px` spinner (`no_spinner_below_ms: 150` threshold to prevent flash). Apply optimistic state strictly to reversible local toggles (`Pin Offline`, `Pause Remote`), rolling back cleanly with a danger toast if `strata_engine` returns `Err(StrataError)`.
- **Dirty-state guard (`isDirty`):** Switching routes away from `SystemSettings` or pressing `Esc` / clicking backdrop inside `OnboardingWizard` with unsaved edits prompts a `460px` confirmation (`Discard Changes` vs. `Keep Editing`).
- **Destructive action tiers:**
  - **Tier 1 (Reversible):** Instant execution plus `4000ms` Undo Toast (`Unpin Offline`, `Pause Sync`, `Remove .strataignore rule`).
  - **Tier 2 (Irreversible / High Impact):** Mandatory `460px` Confirmation Modal stating exact affected scope (`Disconnect Remote`, `Purge Local VFS Cache`, `Delete .strata-archive`).
- **Permission & prerequisite gates:**
  - `Role-Restricted`: Not applicable (single-user desktop app); OS-unsupported controls (e.g., Windows drive-letter dropdown on Linux) are hidden cleanly.
  - `Prerequisite-Restricted`: Disable `Mount Drive` if `fusermount3` (Linux) or `WinFsp` (Windows) is missing, paired with a visible tooltip and remediation banner.
  - `Vault-Locked`: Display a `LOCKED` badge and disable file browsing on encrypted remotes until the user supplies the passphrase in the unlock modal.

---

## 8. Real-Data Stress, Density & Truncation

- **Collection scaling:** Use **Virtualized Infinite Scroll** exclusively via native `pkg/ui` virtualized rows inside `ExplorerCockpit` (`28px` fixed row height, supporting `100,000+` nodes with constant DOM node count). Use **Bounded Window Virtualization** inside `TransferConsole` logs (`max 5,000` ring-buffer lines in memory).
- **Text overflow rules:** Single-line filenames, folder paths, and remote IDs enforce `min-w-0 truncate` with full value tooltip after truncation (`> 32` chars). Multi-line error descriptions wrap cleanly with `line-clamp-2` plus `Expand` toggle.
- **Missing or null data fallback:** Render a single ASCII hyphen `-` for unknown sizes, ETAs, speeds, or missing modification times (never literal `null`, `undefined`, or `N/A`).
- **Numeric & temporal alignment:** Apply `font-variant-numeric: tabular-nums` and right-alignment on `Size`, `Rate`, and `ETA` columns. Format timestamps relative (`2m ago`) within `24h` and ISO `YYYY-MM-DD HH:mm` beyond `24h`.

---

## 9. Responsive Reflow & Input Choreography

- **Breakpoint collapse sequence:**
  - `1320px` (default) -> `1180px` (`desktop_min`): All 3 panes remain docked (`Sidebar 260px` + `Explorer >= 600px` + `Inspector 320px`).
  - `1179px` -> `1024px` (enforced window min): `InspectorDrawer` collapses automatically into a `z:30` slide-over sheet toggled from the header; `Sidebar` and `Explorer` stay visible (`Explorer >= 764px`).
  - `<= 1023px` (narrow split-screen fallback): `Sidebar` also collapses into a `z:30` slide-over sheet; `Explorer` occupies full width with horizontal-scroll-free truncation.
  - `<= 767px`: Secondary metadata columns (`Modified`, `Hash`) hide into `InspectorDrawer`, keeping `Name`, `Mode`, and `Status` visible.
- **Touch targets & hover parity:** On coarse pointers (`@media (pointer: coarse)`), expand controls, tree rows, and checkboxes to minimum `44x44px` hit areas with `>= 8px` gap between adjacent targets. Every hover-only row affordance (`Pin Offline`, `Inspect`) must have a keyboard focus (`:focus-visible`) and tap/click equivalent inside `InspectorDrawer`.
- **Keyboard & focus choreography:**
  - `Ctrl+K`: Open `CommandPalette` (auto-focus search input).
  - `Ctrl+1`, `Ctrl+2`, `Ctrl+3`: Switch storage mode (`Stream`, `Hybrid`, `Mirror`).
  - `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight`: Navigate and expand/collapse `FolderTree` rows.
  - `Space`: Toggle selective-sync checkbox on focused tree item.
  - `P`: Toggle `Pin Offline` on focused tree item.
  - `Esc`: Close topmost overlay/sheet/palette and restore focus cleanly to its invoking trigger.

---

## 10. Mandatory Layout Primitives (Code Contract)

Every route component in Phase C composes the four canonical layout primitives below:

| Primitive | Responsibility | Key Props |
| :--- | :--- | :--- |
| `<AppShell>` | Enforces `h-screen overflow-hidden`, persistent `48px` Header, `260px` Sidebar, flexible main scroll owner, optional `320px` Inspector slot, and `TransferHub` dock | `sidebar`, `header`, `inspector`, `bottomDock`, `children` |
| `<PageHeader>` | Renders consistent `48px` sticky route header with title, breadcrumb/status pill, optional `ModeSwitcher`, and right-aligned primary CTA slot | `title`, `subtitle`, `badge`, `actions` |
| `<PageSection>` | Provides disciplined `16px` / `24px` vertical rhythm, `1px` hairline border separation, and optional `maxWidth` (`640px` / `720px` / `none`) | `title`, `description`, `maxWidth`, `actions`, `children` |
| `<DataStateBoundary>` | Guarantees uniform rendering of `Loading` (skeletons >= `150ms`), `Empty` (icon + CTA), `Error` (redacted message + retry), and `Populated` states | `status`, `skeleton`, `empty`, `error`, `onRetry`, `children` |

```tsx
<AppShell sidebar={<Sidebar />} header={<PageHeader title="Work Drive" actions={<SyncButton />} />}>
  <PageSection maxWidth="none">
    <DataStateBoundary status={status} empty={<EmptyRemoteState />} onRetry={refresh}>
      <FolderTree />
    </DataStateBoundary>
  </PageSection>
</AppShell>
```

---

## 11. Project Do's, Don'ts & Agent Prompt Guide

### Do

1. **DO** enforce `overflow-hidden` on the outer `<AppShell>` frame so only the single `inner-canvas` scroll owner scrolls vertically.
2. **DO** virtualize `FolderTree` rows at fixed `28px` height (`pkg/ui`) for `100,000+` node stability.
3. **DO** wipe `SVLT1` vault passphrases and salts with `std.crypto.Secret.wipe` and `std.mem.volatile_zero` immediately on modal submit or close.
4. **DO** collapse `InspectorDrawer` (`320px`) below `1180px` and `Sidebar` (`260px`) below `1024px` using the exact `z_index_scale` (`drawer: 30`).
5. **DO** keep modals strictly within `<= 4` fields (`CommandPalette` `560px`, `ConflictModal` `680px`, Tier-2 confirm `460px`), routing complex setups to `/onboarding` (`640px`).

### Don't

1. **DON'T** add a second nested full-height scrollbar inside the main content canvas or use arbitrary `z-index` values outside `{0, 10, 20, 30, 40, 50, 60, 70}`.
2. **DON'T** leave no-op handlers (`onClick={() => {}}`, `href="#"`) or silent error-swallowing `catch` blocks anywhere in `src/`.
3. **DON'T** display literal `null`, `undefined`, or `N/A` in telemetry cells; always render `-` with `tabular-nums`.
4. **DON'T** flash loading spinners for requests completing in `< 150ms` or auto-dismiss persistent system error banners.
5. **DON'T** store `SVLT1` vault passphrases, OAuth tokens, or secrets in global UI state, plaintext `pkg/bsqlite` tables, or logs.

### Pre-Commit Agent Checklist

1. Confirm every route in `src/` maps to an archetype defined in Section 3 and implements all 4 states in `<DataStateBoundary>`.
2. Confirm `node .agents/skills/ssn-ux/scripts/validate-ux.mjs UX.md --strict --check-code` exits `0` with zero errors and zero warnings.
3. Confirm pane widths obey the `1320px` / `1180px` / `1024px` viewport budget without horizontal overflow.
4. Confirm keyboard shortcuts (`Ctrl+K`, `Ctrl+1..3`, arrows, `Space`, `P`, `Esc`) and focus restoration work inside overlays.
5. Confirm all tokens align 1:1 with `DESIGN.md` (`z_index_scale`, breakpoints, radii, motion durations).
