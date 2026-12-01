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
