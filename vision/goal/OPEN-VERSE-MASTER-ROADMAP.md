# OPEN-VERSE Master Roadmap

> **Platform Name:** OPEN-VERSE  
> **Agent Name:** CN2 (Chintu)  
> **Created By:** CN2  
> **Vision:** A personal, autonomous AI universe (like JARVIS / FRIDAY) with unified orchestration, persistent memory, and full device access across desktop, mobile, web, and cloud.

---

## Core Development Principle

**RESEARCH → VERIFY → REUSE → REVERSE-ENGINEER IF NECESSARY → BUILD → TEST → INTEGRATE.**

- **No blind coding:** Never invent or guess implementations.
- **Open-source first:** Search GitHub and open-source ecosystems for battle-tested implementations and verify licenses/compatibility.
- **Reverse-engineer when needed:** When no suitable open-source implementation exists, use the **`reverse-engineer-anything` (REA)** skill to scan and inspect existing tools/apps before building.
- **No duplicate systems:** Cloud and local execution share a common task architecture.
- **Evidence-based completion:** Never declare a capability complete without actual verification evidence.

---

## Three Core Architectural Pillars

1. **Unified Task Orchestration:** One CN2 brain across all devices and execution environments.
2. **Unified Identity, Memory & Synchronization:** One Google account and continuous experience everywhere.
3. **Local + Cloud Execution Architecture:** Seamless operation on the user's computer or remotely on a server.

---

## Execution Strategy & Phased Rollout

### Phase 1 — Open-Source Foundation (Pull AnythingLLM, Rebrand & Publish to Website)
- **Why:** Instead of building desktop and mobile apps from scratch, pull the battle-tested open-source AnythingLLM repositories (`Mintplex-Labs/anything-llm` and `Mintplex-Labs/anythingllm-mobile`) for all devices using the same codebase (Windows, macOS, Linux, Android, and iOS/iPadOS).
- **What:**
  1. Pull `Mintplex-Labs/anything-llm` (`open-verse-source-codes/desktop`) and `Mintplex-Labs/anythingllm-mobile` (`open-verse-source-codes/mobile`) for all 5 platforms.
  2. Rebrand to **OPEN-VERSE** (`dev.cn2.openverse`, author `CN2`) with our `assets/` infinity icons and `OPEN-VERSE by CN2` banner.
  3. Build and publish `v1.0.0` installers to `naresh-cn2/open-verse-releases` and our website (`https://openvers.vercel.app/download.html` & `releases.html`) so users can download and install directly from our website.
  4. Wire `https://openvers.vercel.app/latest.json` in-app auto-updater so every device can upgrade in-place without losing local data.

### Phase 2 — Hermes Agent Replacement & Low-Latency Cloud Offload
- **What:**
  1. Replace the AnythingLLM agent core with **Hermes Agent** across all platforms (Windows, macOS, Linux, Android, iOS/iPadOS) and push the upgrade via `latest.json`.
  2. Deploy the OPEN-VERSE backend/gateway to online servers (keeping the marketing/download website on Vercel) so laptops and mobile devices run smoothly.
  3. Add **low-latency cloud/VPS offload** so heavy tasks and large models run smoothly even on small laptops or low-spec VPS instances.

### Phase 3+ — Ecosystem Expansion (Skills, Tools, Open-Source Repos & Evolution)
- **What:**
  1. Once Hermes Agent is verified working across all devices, integrate open-source repositories, skills, tools, and plugins.
  2. Continuously evolve OPEN-VERSE through the remaining phases below.

---

## Complete 14-Phase Roadmap Structure

| Phase | Name | Primary Outcome |
|---|---|---|
| **0** | Research, Architecture & Repository Audit | Verified foundation & technical blueprint |
| **1** | Open-Source Foundation (AnythingLLM Rebrand & v1.0.0) | Rebranded AnythingLLM builds across all 5 platforms |
| **2** | Hermes Agent Replacement, Neon pgvector & Cloudflare | Hermes Agent core + Neon Postgres (pgvector) + Cloudflare Pages |
| **3** | Agent Intelligence, Tools, Skills & Memory | Expandable intelligence & persistent memory system |
| **4** | Three-Way Model Infrastructure & Smart Routing | Intelligent model selection (Login, API Key, Local) |
| **5** | Local Runtime & Device Execution | Full local operation |
| **6** | Cloud Runtime & Server Execution | Remote operation, VPS, queues & scaling |
| **7** | Google Account & Cross-Device Mesh | Unified identity and synchronization |
| **8** | Computer Use, Browser & Device Control | Device interaction & browser intelligence |
| **9** | Live Voice & Communication | "Hey CN2" real-time voice & comms |
| **10** | Automation & Background Task Engine | Autonomous scheduled & event-driven operations |
| **11** | Cross-Platform Application Development | Windows, Android, macOS, Linux, and Web |
| **12** | Website & Global Distribution | Official downloads, signatures, and auto-updates |
| **13** | Security, Reliability & Quality Assurance | Production readiness & acceptance verification |

*(Phases may run parallel workstreams where dependencies permit, but each phase's completion criteria remain separate.)*

---

## Phase 0 — Architecture, Research, Repository Audit & CI/CD Setup

Must be completed before modifying core source:
- **Repository Layout Lock:** Define clean separation (`open-verse-core/`, `open-verse-mobile/`, `open-verse-relay/`, `website/`).
- **Engineering Governance:** Create `AGENTS.md` enforcing the **Open-Source First + REA Skill** rule.
- **Audit Hermes Agent:** Audit `open-verse-source-codes/` — verify all source code, dependencies, modules, and existing capabilities.
- **Research & Licenses:** Search GitHub for existing implementations of missing capabilities, inspect competing open-source agents, use `reverse-engineer-anything` when needed, and verify licenses/compatibility.
- **CI/CD Foundation:** Set up GitHub Actions multi-OS build matrix + automated test suite.
- **Deliverable:** Evidence-backed technical blueprint, dependency map, and implementation plan.

---

## Mandatory Phase Verification & Acceptance Gates

Every phase requires a hard **Definition of Done** gate before moving forward:
- **Rebrand & Core Gate:** `grep -ri "hermes"` returns zero user-facing matches + full `pytest` suite passes.
- **Distribution Gate:** All 5 targets (Windows `.exe`, macOS `.dmg`, Linux `.AppImage`, Android `.apk`, plus unsigned iOS/iPadOS `.ipa` for sideloading/TestFlight) install cleanly on fresh targets and website download links return `HTTP 200`.
- **Cross-Device Mesh Gate:** Send a task from Android on mobile data → executes on Windows PC → syncs memory/result back within `< 3s`.
- **Model Routing Gate:** Kill primary OAuth provider mid-session → router seamlessly switches to fallback provider with zero task failure.
- **Voice & Security Gate:** Say *"Hey CN2"* hands-free → executes a multi-step desktop + mobile workflow with 3-tier confirmation gates intact.

---

# Architecture, Orchestration, Security & Infrastructure

## 1. Unified Task Orchestration System
Every command enters **one central execution system**, regardless of origin:
- Windows chat, Android voice, Website interface, Desktop voice, Remote device command, or Automated scheduled task.

The CN2 orchestration system must determine:
1. What the user wants.
2. Which agent or skill is required.
3. Which model is suitable.
4. Which device should execute the task.
5. Whether local or cloud execution is appropriate.
6. Which permissions are required.
7. How to monitor and report completion.

---

## 2. Hybrid Execution: Local Runtime, Cloud Relay & Device Mesh
**Important:** Cloud execution and local execution must use a **common task architecture** so capabilities never need separate implementations per environment.

- **Local Mode:** Full agent process runs directly on the user's PC/laptop.
- **Cloud Control-Plane & Relay Server:**
  - Google OAuth alone only proves identity—it does not connect a PC behind home NAT to a phone on mobile data.
  - Deploy a lightweight **Relay & Device Registry Backend** (Neon Postgres (`pgvector`) + Cloudflare Workers/Pages WebSockets + encrypted peer tunnel like Tailscale/Headscale) maintaining:
    - **Live Device Presence:** `online/offline`, `battery`, `OS`, `capabilities: [shell, screen, call]`.
    - **Task Routing Logic:** Rules deciding whether a mobile command executes locally on Android, routes to the Windows PC when awake, or fails over to the cloud VPS when the PC is off.
    - **Cross-Device Memory Sync:** Neon Postgres (`pgvector`) + Cloudflare Workers sync for `MEMORY.md` and `USER.md` (permanent free storage without 7-day pausing) so phone and laptop never have split personalities.
- **Cloud & Server Runtime:**
  - Cloud agent runtime, VPS deployment, containerization, multiple execution hosts, task queues, background workers, automatic recovery, backup/restore, and scaling.

---

## 3. Native Android Client Architecture
Because Hermes Agent ships desktop installers and messaging gateways (not a native Android APK):
- **Client Stack:** Capacitor / Tauri Mobile / React Native wrapper for the OPEN-VERSE UI.
- **Native Device Bridge:** Pair with an open-source Android Accessibility + Intent service (such as `droidrun/mobilerun-portal`) so the APK can read screens, dial phone calls, and run background wake-word detection.

---

## 4. Unified Google Account & Cross-Device Mesh
- **Single Identity:** Google OAuth login across Windows, macOS, Linux, Android, and Web.
- **Automatic Device Linking:** Signing into the same Google account on Windows and Android automatically registers and links both devices via the Relay & Device Registry.

---

## 5. Security, 3-Tier Action Policy & Anti-Prompt-Injection Guardrails
Goal: **Powerful access without uncontrolled access** (protecting against malicious prompt injection from webpages, emails, or messages).

- **3-Tier Action Policy Engine:**
  - **Tier 1 (Auto-Execute):** Read-only checks (GitHub status, news, weather, opening apps).
  - **Tier 2 (Voice/Tap Confirmation):** External side effects (placing phone calls, sending messages, submitting job applications, modifying system files).
  - **Tier 3 (Hard Block / PIN):** Financial transactions, credential exports, destructive shell commands (`rm -rf`, registry edits).
- **Infrastructure Security:** Device authentication, secure pairing, encrypted communication, credential vault, token encryption/refresh, device revocation, audit logs, and emergency access revocation.

### Configurable Action Policies

| Operation | Permission Approach |
|---|---|
| Open applications | Granted device permission |
| Read selected files | Granted file permissions |
| Edit files | Configurable permission |
| Send emails/messages | Configurable confirmation |
| Delete files | Confirmation policy |
| Submit job applications | Confirmation policy |
| Execute terminal commands | Configurable execution policy |

---

## 6. Core Product Infrastructure

| Component | Responsibility |
|---|---|
| User manager | Account profiles and identity |
| Device manager | Register and manage devices |
| Sync engine | Synchronize user data, memory, and sessions |
| Notification engine | Deliver task and system notifications |
| Update manager | Manage application updates |
| Logging system | Record execution and errors |
| Monitoring system | Monitor device, server, and agent health |
| Backup system | Protect user data |
| Recovery system | Recover failed tasks and sessions |
| Settings manager | Centralized configuration |
| Integration manager | Manage connected external services |
| Cost manager | Monitor model and infrastructure costs |

---

# Intelligence, Memory, Models, Browser, Voice & Automation

## 1. Feature Parity Targets
Starting from the complete **Hermes Agent** base, audit and integrate missing capabilities from:
- **Cline** — IDE/workspace autonomy, diff/approval flows, MCP/tool ergonomics.
- **ChatGPT** — Conversational UX, voice mode, memory, canvas/artifacts.
- **Gemini** — Multimodal understanding, live screen/audio, workspace integrations.
- **Claude** — Deep coding, artifacts, computer/screen use, subagent orchestration.
- **Codex** — Sandboxed parallel task execution, repo-wide autonomous PRs.

---

## 2. Complete Memory System
CN2 requires persistent, cross-device memory—not just chat history:
- Short-term conversational memory & long-term personal memory.
- User preferences, project memory, and task history.
- Knowledge retrieval, file/document indexing, and context management.
- Cross-device memory synchronization (e.g., explain a project on Windows, continue seamlessly on Android).
- Memory editing/deletion and strict account-level data isolation.

---

## 3. Skills, Tools & Plugin Ecosystem
- Skill discovery, installation, execution, updates, and custom user-created skills.
- Tool discovery, MCP integration, and third-party integrations.
- Skill permissions, dependency management, and automatic capability selection (e.g., using dedicated GitHub tools when inspecting GitHub).

---

## 4. Three-Way Model Intelligence Infrastructure & OAuth Proxy
Three supported connection methods:
1. **Account Login (OAuth Proxy):** Integrate **`CLIProxyAPI`** (wrapping ChatGPT/Codex, Claude Code, Gemini, and Antigravity OAuth sessions into a single local OpenAI/Anthropic-compatible endpoint) alongside Hermes's native `providers/` layer. *(Note: Google login to OPEN-VERSE does not automatically authorize third-party AI services; each uses its own supported auth.)*
2. **API Keys:** Direct provider keys.
3. **Local Models:** Local discovery, download, and management via `Ollama`.

### Routing, Failover & Matrix
- **Quota & Rate-Limit Failover:** Automatic fallback rules (e.g., if Claude/Codex 5-hour session cap hits 100%, auto-switch to Gemini OAuth or API key mid-task without dropping context).
- **Task-to-Model Routing Matrix:**
  - `voice / quick_command` → fast low-latency model
  - `repo_code / debugging` → Codex / Claude
  - `deep_research` → Gemini Pro
  - `offline / private` → local Ollama
- **Manual Override:** Manual model-switch button always available in the UI.
- **Supporting Infrastructure:** Provider registry, auth manager, context-window management, health monitoring, and cost/usage tracking.

---

## 5. Full Browser & Web Intelligence
Dedicated browser subsystem (used first, falling back to visual computer/screen control when needed):
- Browser automation across multiple browsers.
- Web research, search, and information extraction.
- Website interaction, form filling, file download/upload.
- Browser session & tab management.
- Screenshot/visual understanding, CAPTCHA & authentication handling, and browser-based computer use.

---

## 6. Dual-Mode Real-Time Voice Pipeline ("Hey CN2") & Battery Rules
- **Desktop / CLI:** Custom wake-word training (`hey_cn2.onnx` via `openWakeWord`) with streaming TTS and duplex barge-in interruption.
- **Android Mobile (Doze & Battery-Safe):**
  - Android **Foreground Service** with wake-word toggle: `Always-On` when charging / on home Wi-Fi vs. `Quick-Tile / Lockscreen Widget / Power-Button Hold` on mobile data.
  - Duplex barge-in interruption, push-to-talk, voice conversation history, and platform-specific phone-call/messaging integrations (respecting Android/iOS OS permissions).

---

## 7. Automation & Scheduling Engine
- Scheduled tasks, recurring tasks, and event-triggered automation (e.g., morning GitHub checks, website monitoring, daily summaries, job tracking, server health).
- Background execution, task dependencies, retry mechanisms, failure handling, notifications, and automation history.

---

# Cross-Platform Testing, Website Distribution & QA

## 1. Cross-Platform Acceptance Testing
Target platforms: **Windows desktop**, **Android mobile**, **macOS desktop**, **Linux desktop**, **Web application**, and **Server deployment**.

For every platform, verify:
1. Installation and uninstallation.
2. Google authentication.
3. Device registration.
4. Agent connectivity.
5. Local execution (where supported).
6. Remote execution.
7. Voice functionality.
8. File access.
9. Notifications.
10. Updates.
11. Data synchronization.
12. Recovery after disconnection.

*(Explicitly document actual OS/platform limitations—such as Android/iOS permission boundaries—separately from missing implementations.)*

---

## 2. Automated Build, Signing & Auto-Update Pipeline
Build the website early, but **only publish download links to verified release artifacts**:
- **Own Direct Binary Links Only:** Every download button on the OPEN-VERSE website must point to **our own** OPEN-VERSE release binaries (hosted on `naresh-cn2/OPEN-VERSE` GitHub Releases / `openvers.vercel.app`), **never** to upstream/original owner links (`NousResearch/hermes-agent`) and **never** to raw source files. Tapping Download on any device (Windows, macOS, Linux, Android) must directly download the real, compiled, installable app binary (`.exe`, `.dmg`, `.deb`, `.apk`).
- **GitHub Actions CI/CD Release Pipeline:** Automatically builds all 4 targets (Windows `.msixbundle` / fast-install `.exe` matching Hermes Agent's instant installer, macOS `.dmg`, Linux `.deb`/`.AppImage`, Android `.apk`) on every git tag (`v*`), publishes them to GitHub Releases, and updates website download URLs automatically. (Avoid slow LZMA solid-compressed NSIS packages.)
- **Code Signing & Integrity:** Digital signatures for Windows/macOS/Android to prevent OS security blocks + SHA-256 verification.
- **In-App Auto-Updater:** Installed desktop and Android apps pull new CN2 skills and patches automatically without manual re-downloads.
- **Portal Features:** Installation guides, release notes, documentation, account management, support/issue reporting, and security & privacy policies.

---

## 3. Reliability & Quality Assurance
CN2 must verify that tasks actually succeeded:
- Unit, integration, end-to-end, cross-platform, security, and performance testing.
- Model routing tests & agent execution tests.
- Long-running task tests, failure recovery tests, multi-device synchronization tests, and regression testing.
- Every capability requires **actual verification evidence** before being marked complete.

---

# OPEN-VERSE — Master Capability Registry

Every feature in OPEN-VERSE must be tracked here so no capability is forgotten, duplicated, or marked complete without verification evidence.

## Schema
- **Capability:** What the feature does
- **Source:** Existing repository or original implementation
- **License:** Legal compatibility
- **Integration Status:** `Not started` | `In progress` | `Integrated`
- **Platform Support:** Windows / Android / macOS / Linux / Web
- **Dependencies:** Required modules
- **Testing:** Actual verification evidence
- **Limitations:** Known restrictions
- **Version:** Current implementation version

---

## Capability Matrix

| Capability | Source | License | Integration Status | Platform Support | Dependencies | Testing | Limitations | Version |
|---|---|---|---|---|---|---|---|---|
| Core Agent Engine & CLI/TUI | `open-verse-source-codes/` (Phase 1: AnythingLLM `v1.0.0`; Phase 2: Hermes Agent) | MIT | In progress | Windows, macOS, Linux | Python, Node.js | Syntax & compile checks | Full runtime parity audit pending (Phase 0/1) | v1.0.0 |
| Website & Download Portal | `website/` | MIT | Integrated | Web | Vite, React, Vercel | Live HTTP & asset verification | Publish only verified artifacts | v1.0.0 |
| Unified Task Orchestration | TBD (Phase 0/3) | TBD | Not started | All | Core Engine, Sync | — | — | — |
| Persistent Cross-Device Memory | TBD (Phase 3) | TBD | Not started | All | Sync Engine, Storage | — | — | — |
| Skills, Tools & MCP Ecosystem | `open-verse-source-codes/` + extensions | MIT | In progress | All | MCP, Python | — | — | — |
| 3-Way Smart Model Routing | TBD (Phase 4) | TBD | Not started | All | Auth Manager, Provider Registry | — | Provider OAuth rules apply | — |
| Local + Cloud/Server Runtime | TBD (Phase 5/6) | TBD | Not started | Windows, macOS, Linux, Server | Docker/VPS, Task Queue | — | — | — |
| Google OAuth & Device Mesh | TBD (Phase 7) | TBD | Not started | All | Google OAuth, Sync Engine | — | — | — |
| Browser & Screen Control | TBD (Phase 8) | TBD | Not started | Desktop, Web, Android | Browser Driver, Vision | — | OS permission boundaries | — |
| Live Voice ("Hey CN2") | TBD (Phase 9) | TBD | Not started | Desktop, Android, Web | STT, TTS, Wake-word | — | Background listening varies by OS | — |
| Automation & Scheduling | `cron/` + Engine (Phase 10) | MIT | Not started | Server, Desktop | Task Queue, Notifications | — | — | — |
| Security, Vault & Action Policies | TBD (Phase 13) | TBD | Not started | All | Credential Vault, Audit Logs | — | — | — |

---

# OPEN-VERSE Auto-Update Rule — MANDATORY

## Rule: Automatic App Updates on Version Tags (`v*`) & Manual Dispatch

**This rule is mandatory and must be followed for all OPEN-VERSE releases.**

### Rule Statement

Whenever code changes are pushed to the `main` branch or a new git tag (`v*`) is created on GitHub:
1. **Auto-Build:** GitHub Actions CI/CD automatically builds installers for all platforms (Windows `.exe`, macOS `.dmg`, Linux `.deb`/`.AppImage`, Android `.apk`)
2. **Auto-Publish:** Built artifacts are published to GitHub Releases automatically
3. **Auto-Notify:** The website download page is updated with new download links automatically
4. **Auto-Update:** Installed OPEN-VERSE apps on all user devices automatically detect, download, and install updates without manual re-download

### Implementation Requirements

#### A. GitHub Actions CI/CD Pipeline (`.github/workflows/release.yml`)
- Trigger on: `push` to `main` branch AND `create` of git tags (`v*`)
- Build matrix: Windows, macOS, Linux, Android
- Output: Publish to GitHub Releases with auto-generated release notes
- Website: Update download links to point to new release assets

#### B. In-App Auto-Updater Module (`hermes_agent/updater.py`)
- Check GitHub API for latest release: `GET https://api.github.com/repos/naresh-cn2/OPEN-VERSE/releases/latest`
- Compare current version with latest version
- If newer version available: download installer silently, verify SHA-256 checksum, install automatically
- Support: Windows, macOS, Linux, Android
- Schedule: Check for updates on app startup and every 24 hours
- User control: Option to enable/disable auto-update in settings

#### C. Website Download Links
- All download links must point to: `https://github.com/naresh-cn2/OPEN-VERSE/releases/latest/download/<filename>`
- Never use placeholder files, random scripts, or non-functional links
- Download links must return HTTP 200 with the actual binary installer
- SHA-256 checksums must be published alongside each download

#### D. Update Distribution Gate (Mandatory)
Before any release is considered complete:
- All 5 targets (Windows `.exe`, macOS `.dmg`, Linux `.AppImage`, Android `.apk`, and unsigned iOS/iPadOS `.ipa`) must install cleanly on fresh targets
- Website download links must return HTTP 200
- Auto-updater must successfully detect and download the new version
- SHA-256 verification must pass on all downloaded artifacts

### Violation Consequence
If this rule is violated (download links broken, auto-updater not working, or no CI/CD pipeline), the release is considered **incomplete** and must not be published as stable.

---
