<p align="center">
  <img src="assets/banners/openverse-github-readme-banner.png" alt="OPEN-VERSE by CN2 (https://cn2.is-a.dev/)" width="100%">
</p>

# OPEN-VERSE

<p align="center">
  <a href="https://open-verse.go-live.me/">Website</a> | <a href="https://open-verse.go-live.me/download.html">Download v2.0.0</a> | <a href="https://open-verse.go-live.me/features.html">Features</a> | <a href="https://open-verse.go-live.me/releases.html">Releases</a>
</p>

<p align="center">
  <a href="https://open-verse.go-live.me/"><img src="https://img.shields.io/badge/Website-open-verse.go-live.me-22d3ee?style=for-the-badge" alt="Website"></a>
  <a href="https://github.com/naresh-cn2/OPEN-VERSE/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License: MIT"></a>
  <a href="https://cn2.is-a.dev/"><img src="https://img.shields.io/badge/Built%20by-CN2-blueviolet?style=for-the-badge" alt="Built by CN2"></a>
</p>

**Stop Renting Intelligence. Own It.**  
OPEN-VERSE is a personal, autonomous AI universe powered by **CN2**, built by **CN2** ([CN2.DEV — BUKYA NARESH](https://cn2.is-a.dev/)). It unifies desktop, mobile, web, and cloud execution under a single intelligent orchestration engine with persistent cross-device memory and 3-tier security policies.

---

## Key Capabilities

| Feature | Description |
|---|---|
| **Closed Learning Loop & Self-Improving Skills** | Creates skills from experience, improves them during use, nudges itself to persist knowledge, and is compatible with the `agentskills.io` open standard. |
| **Long-Term Persistent Memory** | Agent-curated memory, FTS5 session search with LLM summarization for cross-session recall, and cross-device synchronization. |
| **Unified Task Orchestration** | One **CN2** brain across Windows, macOS, Linux, Android, and Web. |
| **Lives Where You Do** | Desktop app, TUI/CLI, Telegram, Discord, Slack, WhatsApp, and Signal — all from a single gateway process with voice memo transcription. |
| **3-Way Smart Model Switching** | Supports Account Login (via `CLIProxyAPI`), API Keys, and Local Models (`Ollama`) with automatic task-based routing and quota failover. |
| **Full Device & Browser Control** | Open apps, automate browsers, inspect GitHub repos, and control devices with a 3-Tier Action Policy Engine (Auto-Execute, Voice/Tap Confirmation, Hard Block / PIN). |
| **Live Voice ("Hey CN2")** | Hands-free wake word on desktop (`openWakeWord`) and battery-safe Android Foreground Service. |
| **Scheduled Automations & Subagents** | Built-in cron scheduler with delivery to any platform, plus isolated subagents and RPC Python workflows. |
| **Runs Anywhere** | Seven terminal backends — local, Docker, SSH, Singularity, Modal, Daytona, and Vercel Sandbox. |

---

## Download OPEN-VERSE (v2.0.0)

Visit **[open-verse.go-live.me/download.html](https://open-verse.go-live.me/download.html)** to download directly for:
- **Windows** (`.exe`)
- **macOS** (`.dmg`)
- **Linux** (`.AppImage`)

**Mobile & Tablet Companion (Android / iOS)** is coming via the in-app QR scanner — there are no
mobile download links. Scan the QR code from the desktop app to pair your phone or tablet.

---

## Repository Structure

```text
OPEN-VERSE/
├── account/                  # Google OAuth + Drive appDataFolder persistence
├── assets/                   # Official OPEN-VERSE branding & icons
├── hermes-agent/             # Upstream Hermes Agent (CN2) core - the desktop app source
├── mobile-shell/             # Mobile & Tablet Companion (React Native) - excluded from web builds
├── open-verse-source-codes/  # Desktop (Electron) app sources
│   └── desktop/              # Windows, macOS, Linux
├── vision/goal/              # Master 14-phase roadmap
└── website/                  # Public product & download website (open-verse.go-live.me)
```

---

## Roadmap & Progress

- **Full 14-Phase Master Roadmap:** See [vision/goal/OPEN-VERSE-MASTER-ROADMAP.md](vision/goal/OPEN-VERSE-MASTER-ROADMAP.md)
