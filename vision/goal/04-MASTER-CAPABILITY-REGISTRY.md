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
| Core Agent Engine & CLI/TUI | `open-verse-source-codes/` (Hermes Agent base, rebranded to CN2) | MIT | In progress | Windows, macOS, Linux | Python, Node.js | Syntax & compile checks | Full runtime parity audit pending (Phase 0/1) | v3.0.0 |
| Website & Download Portal | `website/` | MIT | Integrated | Web | Vite, React, Vercel | Live HTTP & asset verification | Publish only verified artifacts | v3.0.0 |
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
