> **欢迎大家在我的基础上进行二次修改改进，欢迎批评指正。**  
> **Welcome to fork, modify, improve, and build upon this project — critiques, issues, and pull requests are warmly welcomed!**

# Skills-Harness (`skills-harness`) — English Guide

**A local-first, three-channel conversational log compiler and desktop workbench that decouples noisy multi-platform AI chat histories (across 22 ecosystems) into an AES-256-GCM Local Privacy Vault ($\mathcal{P}$), executable Open-Source Agent Harness rules ($\mathcal{H}$, `ECC`/Claude Code `hooks.json` & `Codex CLI` Starlark `.rules`), and verifiable `SKILL.md` playbooks ($\mathcal{K}$).**

[![CI](https://github.com/WYH302/skills-harness/actions/workflows/ci.yml/badge.svg)](https://github.com/WYH302/skills-harness/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/WYH302/skills-harness?color=0f766e&label=Release&logo=github)](https://github.com/WYH302/skills-harness/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%20x64%20%7C%20macOS%20%7C%20Linux-neutral.svg)](https://github.com/WYH302/skills-harness/releases/latest)
[![Tests](https://img.shields.io/badge/Tests-157%20Unit%20%2B%206%20E2E%20Passing-success.svg)](tests/)

[🚀 Download v1.0.0](https://github.com/WYH302/skills-harness/releases/latest) · [Bilingual README (中文 + EN)](README.md) · [Contributing](CONTRIBUTING.md) · [Installation](docs/INSTALL.md) · [Compatibility](docs/COMPATIBILITY.md) · [Privacy](docs/PRIVACY.md) · [☕ Sponsor](#support-and-sponsor)

![Skills-Harness Desktop Dark](docs/images/home-dark.png)

### 📥 Direct Downloads (`v1.0.0`)

| Distribution | Asset | Description |
| :--- | :--- | :--- |
| **Windows Installer (Recommended)** | [**`skills-harness-Setup-1.0.0-x64.exe`**](https://github.com/WYH302/skills-harness/releases/download/v1.0.0/skills-harness-Setup-1.0.0-x64.exe) | Bundles runtime, installs without admin rights, adds desktop & start menu shortcuts |
| **Windows Portable** | [**`skills-harness-1.0.0-Windows-x64.exe`**](https://github.com/WYH302/skills-harness/releases/download/v1.0.0/skills-harness-1.0.0-Windows-x64.exe) | Single executable, zero residue, runs directly from anywhere |
| **Chrome / Edge Companion Extension** | [**`skills-harness-1.0.0-browser-extension.zip`**](https://github.com/WYH302/skills-harness/releases/download/v1.0.0/skills-harness-1.0.0-browser-extension.zip) | Manifest V3 extension for web AI chat history pairing (loopback only, no passwords/cookies) |
| **Clean Source Archive & Checksums** | [**`skills-harness-1.0.0-source.zip`**](https://github.com/WYH302/skills-harness/releases/download/v1.0.0/skills-harness-1.0.0-source.zip) · [**`SHA256SUMS.txt`**](https://github.com/WYH302/skills-harness/releases/download/v1.0.0/SHA256SUMS.txt) | Whitelist-built clean source archive and SHA-256 checksums for every asset |

---

## ✨ What's New in `v1.0.0`

- **Live Three-Channel Desktop Workbench**: Switch seamlessly between **Skills ($\mathcal{K}$)**, **Agent Harness ($\mathcal{H}$)**, and **Privacy Vault ($\mathcal{P}$)** right from the home strip and Library tabs. Includes a **Live `PreToolUse` Harness Guard Simulator** (test `exit 2` blocks vs. `exit 0` allows and export drop-in `.zip` packs) and an **Interactive Privacy Quarantine Sandbox** (10-class audit matrix, redacted audit JSON, and AES-256-GCM encrypted export).
- **Modern Appearance System & Dark Mode**: Supports **System / Light / Dark** themes (topbar one-click cycle + synced native Windows `titleBarOverlay` with zero startup white flash), **5 accessible accent palettes** (`Teal`, `Graphite`, `Cobalt`, `Emerald`, `Amber`), **Text size** (`Compact`, `Default`, `Large`), **Layout density**, and **Reduced motion**, all persisted across launches.
- **Instant-Launch Reliability Overhaul**:
  - Replaced full-table Cursor `state.vscdb` scans with $O(\log N)$ primary-key range scans and collapsed Windows registry queries to eliminate main-thread startup stalls.
  - Trimmed renderer bundle weight by **85%** (`5.2 MB / 105 files` -> `787 KB / 10 files`), deferred background source discovery, and added a 1.2s show-failsafe, SQLite WAL `busy_timeout` + retry, reliable minimized-window wakeup, and built-in `startup.log` diagnostics under **Settings -> Startup diagnostics**.

---

## Overview

**Skills-Harness** is a local-first desktop workbench and three-channel log compiler built with Electron, React, TypeScript, and Node SQLite. Instead of flattening raw coding transcripts into one prompt store, it separates them locally on CPU into three orthogonal outputs:

1. **Channel 1 — Local Privacy Vault (`src/core/privacy-vault.ts`)**: Detects 10 bilingual PII and credential classes (API keys, PEM blocks, database URIs, JWTs, emails, phone numbers, checksum-verified IDs/SSNs, Luhn-verified bank cards, residential addresses, personal disclosures) with benign-code lookalike exemptions, encrypts them locally via **AES-256-GCM**, and exposes only typed placeholders `[VAULT:CATEGORY_NN]` downstream.
2. **Zero-Inference CPU Screening (`Pure Monotone CELF CTSS`, `src/core/selection.ts`)**: Screens multi-million-token logs strictly on CPU (`0 MiB VRAM`) via asymmetric submodular optimization ($\sqrt{z}$ action coverage + $\log(1+z)$ repair survival), cutting downstream distillation tokens by **97.0%–97.8%**.
3. **Channel 2 — Open-Source Agent Harness Compiler (`src/core/harness-compiler.ts`)**: Compiles recurring prohibitions, tool substitutions, prerequisites, recurring verifiers, and `PostOutput` invariants directly into schema-valid **`ECC`/Claude Code `hooks.json`** (exit-code-2 guard runner) and **OpenAI `Codex CLI` Starlark `.rules`**.
4. **Channel 3 — Verifiable `SKILL.md` Playbooks (`src/core/skills.ts` & `anchor-matcher.ts`)**: Combines a Hybrid Anchor Gate (symbolic literal/polarity pre-gate + quantized CPU ONNX encoder), Kahn topological sorting, blind-metadata repository-scope isolation, poisoned-skill firewall, and staleness reconciliation to emit 100% verbatim-anchored `SKILL.md` playbooks.

## Design Reflections & Lessons Learned

Building this tool over tens of millions of tokens of real coding logs taught us three practical lessons (and exposed clear edges where community help is welcome):

- **Flat summarization conflates three incompatible boundaries**: Feeding raw logs to an LLM exposes pasted credentials externally, buries sparse human corrections under 95%+ chatter, and bleeds repo-local prohibitions globally. Separating Privacy ($\mathcal{P}$), Hard Harness ($\mathcal{H}$), and Soft Skills ($\mathcal{K}$) upfront resolves all three together.
- **Pure neural embeddings fail on opposite-flag/opposite-polarity steps**: In our 400-pair cross-lingual & adversarial test, pure CPU ONNX merged 199/200 unsafe opposite pairs (`66.1% F1`). Adding a microsecond symbolic literal/polarity pre-gate before ONNX cut unsafe merges to `0/200` (`93.9% F1`, `4.9x` faster).
- **Even clean `SKILL.md` prose faces a runtime compliance ceiling**: Point-of-use diagnostics showed that models still override `8.0%–11.5%` of explicitly delivered prompt clauses (`Delivered-Not-Followed`). Compiling hard invariants into native exit-code-2 `ECC`/`Codex` hooks enforces them outside model weights at `0.027 ms` CPU overhead.
- **Open edges**: Sub-1B models cannot reliably repair from structured `stderr` hook messages; purely sarcastic remarks without tool failures remain outside zero-inference automata; and cross-toolchain AST command equivalence is a great next milestone.

## Architecture & Interface Gallery

![Skills-Harness Three-Channel Architecture](docs/images/framework-overview.png)

| Workbench Home (Dark) | Workbench Home (Light) |
| :---: | :---: |
| ![Workbench Home Dark](docs/images/home-dark.png) | ![Workbench Home Light](docs/images/home-light.png) |
| **Channel 2 · Agent Harness Simulator (H)** | **Channel 1 · Privacy Vault Sandbox (P)** |
| ![Agent Harness Simulator](docs/images/harness-dark.png) | ![Privacy Vault Sandbox](docs/images/privacy-vault-light.png) |
| **Channel 3 · Verifiable Skills Library (K)** | **Appearance & Diagnostics Settings** |
| ![Skills Library Dark](docs/images/library-dark.png) | ![Appearance Settings Dark](docs/images/appearance-dark.png) |

## Quick Start

- **Desktop App & Core Pipeline**: Node.js `>= 22.5.0` (Node.js 24 LTS recommended, with built-in `node:sqlite`).

```bash
npm install
npm run typecheck
npm test
npm run build
npm start
```

## Citation

If you find this open-source workbench or three-channel compilation pipeline helpful, stars, forks, PRs, and citations are warmly welcomed:

```bibtex
@software{wu2026skillsharness,
  author  = {Wu, Yonghao and Skills-Harness Contributors},
  title   = {Skills-Harness: Local-First Three-Channel Conversational Log Compiler},
  version = {1.0.0},
  year    = {2026},
  url     = {https://github.com/WYH302/skills-harness},
  license = {MIT}
}
```

## License & Contributing

Released under the [MIT License](LICENSE). See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup and PR guidelines, and [README.md](README.md) for the complete bilingual documentation.

---

<a id="support-and-sponsor"></a>

## ☕ Support & Sponsor

**Skills-Harness is free and open-source under the MIT license (feel free to use it completely for free!).** If it saves you time curating agent workflows, you can support ongoing development in any of these ways:

| WeChat Reward / 微信赞赏码 | Equally Appreciated Free Support |
| :---: | :--- |
| <img src="docs/images/wechat-sponsor.jpg" alt="WeChat Reward QR Code" width="220" /><br><sub>Scan via WeChat · Buy the author a coffee</sub> | • ⭐ **Star** this repository so others can discover it<br>• 🐛 Report bugs or UX papercuts via [**Issues**](https://github.com/WYH302/skills-harness/issues)<br>• 🔧 **Fork & open a PR** to add adapters or harness targets<br>• 📣 Share it with fellow Claude Code, Codex & Cursor users |
