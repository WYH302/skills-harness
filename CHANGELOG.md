# Changelog / 更新日志

All notable changes to **Skills-Harness** are documented in this file.

## [1.0.0] - 2026-12-13

### Added
- **Live Three-Channel Desktop Workbench**:
  - Added three-channel switcher (`Skills (K)` | `Agent Harness (H)` | `Privacy Vault (P)`) in Library view and quick-access strip on Home.
  - **Channel 1 · Privacy Vault UI** (`src/renderer/PrivacyVaultPanel.tsx`): 10-class bilingual detection matrix, masked audit table, live interactive quarantine sandbox, redacted JSON audit export, and AES-256-GCM encrypted vault export.
  - **Channel 2 · Open-Source Agent Harness UI** (`src/renderer/HarnessPanel.tsx`): Live `PreToolUse` Bash guard simulator (`exit code 2` block vs. `exit code 0` allow), compiled rule viewer with repo-scope badges and verbatim quotes, tabbed code preview (`ECC`/Claude Code `hooks.json`, `Codex CLI` Starlark `.rules`, Exit-2 Guard Runner `.mjs`), and one-click `.zip` harness pack export.
- **Appearance System & Dark Mode** (`src/renderer/theme.css`, `src/renderer/SettingsView.tsx`, `src/renderer/App.tsx`):
  - Added `System` (default), `Light`, and `Dark` themes with topbar one-click cycling and native Windows `titleBarOverlay` chrome sync (zero white flash on startup).
  - Added 5 accessible high-contrast accent palettes (`Teal`, `Graphite`, `Cobalt`, `Emerald`, `Amber`), text size scaling (`Compact` / `Default` / `Large`), layout density (`Comfortable` / `Compact`), and reduced motion mode, persisted across restarts.
- **Startup Diagnostics & Open-Source Community**:
  - Added rotating local `startup.log`, boot latency metrics card, one-click log viewer, and restrained WeChat Reward QR sponsor modal in Settings.
  - Added `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, `.github/FUNDING.yml`, and bilingual GitHub Issue/PR templates.

### Fixed & Improved
- **Instant-Launch Reliability Overhaul** (`src/main/startup-utils.ts`, `src/main/main.ts`, `src/adapters/discovery.ts`, `src/core/store.ts`):
  - Replaced full-table Cursor `state.vscdb` scan with $O(\log N)$ primary-key range scan and collapsed Windows `reg.exe` queries into a single spawn, eliminating main-thread startup stalls on large histories.
  - Moved SQLite `PRAGMA busy_timeout=5000` ahead of WAL initialization and added `openStoreWithRetry()` to prevent `SQLITE_BUSY` crashes on rapid close/reopen.
  - Added 1.2s window-reveal failsafe, crash/load-failure auto-recovery, reliable minimized `second-instance` wakeup, multi-monitor bounds validation, and Windows drive-casing / CJK path renderer URL normalization.
  - Reduced renderer bundle size by **85%** (`5.2 MB / 105 files` -> `787 KB / 10 files`), achieving ~650 ms cold launch on Windows.
  - Fixed cold-start discovery state synchronization so auto-discovered local sources select cleanly on first run.
  - Fixed mobile (`<= 600px`) bottom navigation bar width and dark-mode contrast polish across all views and modals.

## [0.1.14] - 2026-11-11

- Initial public open-source preview with 22-platform log adapters, Pure Monotone CELF CTSS screening, three-channel core modules, and Windows desktop packaging.
