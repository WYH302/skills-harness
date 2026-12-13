# Contributing to Skills-Harness / 参与贡献指南

> **欢迎大家在我的基础上进行二次修改改进，欢迎批评指正！**  
> **Forks, modifications, bug reports, UX polish, new platform adapters, and pull requests are all warmly welcomed!**

---

## 快速开发上手 / Local Development Setup

### Prerequisites / 环境要求
- **Node.js `>= 22.5.0`** (Node.js 24 LTS recommended, with built-in `node:sqlite`)
- **OS**: Windows 10/11, macOS, or Linux

```bash
# 1. Clone & install dependencies
git clone https://github.com/WYH302/skills-harness.git
cd skills-harness
npm install

# 2. Typecheck & run all unit/integration tests
npm run typecheck
npm test

# 3. Build production main/preload/renderer bundles
npm run build

# 4. Launch the desktop workbench
npm start

# 5. Run full Playwright Electron E2E tests
npm run test:ui
```

---

## 三通道架构速览 / Architecture Map

| Module | Path | Responsibility |
| :--- | :--- | :--- |
| **Channel 1 · Privacy Vault ($\mathcal{P}$)** | `src/core/privacy-vault.ts` | 10-class bilingual secret & PII detector, checksum/lookalike guards, AES-256-GCM vault |
| **Zero-Inference Screening (CTSS)** | `src/core/selection.ts`, `src/core/mining.ts` | Pure CPU monotone CELF submodular selection & 6-state repair trajectory mining |
| **Channel 2 · Agent Harness ($\mathcal{H}$)** | `src/core/harness-compiler.ts` | Compiles scoped prohibitions & verifiers into ECC/Claude Code `hooks.json` & Codex CLI `.rules` |
| **Channel 3 · Verifiable Skills ($\mathcal{K}$)** | `src/core/skills.ts`, `src/core/anchor-matcher.ts` | Hybrid Anchor Gate, Kahn topological ordering, poisoned-skill firewall, `SKILL.md` synthesis |
| **22-Platform Discovery & Parsers** | `src/adapters/discovery.ts`, `src/adapters/local.ts` | Non-blocking, read-only local store discovery & multi-format log parsers |
| **Desktop Shell & Startup Guard** | `src/main/main.ts`, `src/main/startup-utils.ts` | Instant-launch window lifecycle, SQLite retry, single-instance wakeup, `startup.log` |
| **UI & Theme System** | `src/renderer/` (`theme.css`, `HarnessPanel.tsx`, `PrivacyVaultPanel.tsx`) | React workbench, Light/Dark/System themes, 5 accessible accent palettes |

---

## 特别欢迎的贡献方向 / Great Areas to Contribute

1. **New AI Platform Adapters**: Add read-only local discovery or import parsers for additional AI coding assistants or web chat exports.
2. **Harness Targets**: Support additional open-source agent hook formats beyond ECC/Claude Code and OpenAI Codex CLI.
3. **AST-Level Command Equivalence**: Match semantically equivalent build/test commands across package managers (`npm` / `pnpm` / `yarn` / `bun`, `pip` / `uv`).
4. **macOS & Linux Packaging / Polish**: Verify native window chrome, signing, and packaging on macOS and Linux.
5. **Privacy Patterns & False-Positive Guards**: Expand bilingual PII/secret rules while preserving `0%` benign-code corruption.

---

## 提交 PR 前的自检清单 / Pull Request Checklist

- [ ] `npm run typecheck` passes with 0 errors
- [ ] `npm test` passes 100%
- [ ] `npm run build` succeeds cleanly
- [ ] UI changes verified in **both Light and Dark mode** (`npm run test:ui` passes with 0 page errors)
- [ ] **Zero private chat logs, API keys, or personal paths** included in commits or test fixtures (all fixtures must be 100% synthetic)

感谢你的参与与改进！Thank you for helping make **Skills-Harness** better for everyone.
