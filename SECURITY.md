# Security Policy / 安全与漏洞报告政策

## Security Model / 安全边界

**Skills-Harness** is designed as a **100% local-first** desktop workbench:
- All imported histories, SQLite databases, encryption keys, and startup logs stay strictly on the user's device.
- Channel 1 (`src/core/privacy-vault.ts`) quarantines 10 bilingual secret/PII classes locally behind typed placeholders `[VAULT:CATEGORY_NN]` using **AES-256-GCM + PBKDF2-SHA256** before screening or model calls.
- Electron renderer isolation enforces `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, strict CSP (`default-src 'self'`), and canonical renderer origin verification.
- The local browser companion bridge binds strictly to `127.0.0.1:42837` with short-lived pairing codes and bearer token validation.

## Supported Versions / 受支持版本

| Version | Supported |
| :--- | :---: |
| `1.0.x` | ✅ |
| `< 1.0.0` | ❌ (Please upgrade to `v1.0.0`) |

## Reporting a Vulnerability / 报告安全漏洞

If you discover a security vulnerability (for example: renderer/IPC bypass, privacy-vault leakage, poisoned-skill evasion, or loopback bridge issue):

- **Please do NOT open a public issue with live exploit details.**
- Instead, use GitHub's **Private Vulnerability Reporting** under the **Security** tab of this repository (`https://github.com/WYH302/skills-harness/security/advisories/new`).
- Please include minimal synthetic reproduction steps (never real API keys or personal logs). We aim to acknowledge reports promptly and ship a fix with full credit.
