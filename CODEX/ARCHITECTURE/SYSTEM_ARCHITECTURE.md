# System Architecture

**Project:** CODEX — Codex Capability Reconstruction  
**Phase:** 3 — Architecture Design  
**Repository:** OPEN-VERSE  
**Status:** Draft

---

## 1. Overview

The CODEX system is an AI agent capability layer integrated into the existing OPEN-VERSE repository. It follows Codex-inspired design principles:

- **No UI development** — backend and execution architecture only
- **Modular, extensible, testable** — each component has clear boundaries
- **Integrates with existing assets** — reuses `account/auth-core.js`, `account/drive-storage.js`, `.github/workflows/`, `website/vercel.json`
- **No duplicate systems** — does not rebuild what already works

---

## 2. High-Level Layered Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Application Layer                      │
│  (existing OPEN-VERSE desktop, mobile, website, CI/CD)      │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    Orchestration Layer                      │
│  Task Planner • Tool Orchestrator • Skill Orchestrator      │
│  Execution Engine • Progress Tracker • Checkpoint Manager   │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                      Agent Layer                            │
│  Main Agent • Subagents • Guardian Reviewer • Agent Bus     │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     Intelligence Layer                      │
│  Intent Detection • Request Classification • Reasoning      │
│  Context Manager • Model Selector • Response Generator      │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     Capability Layer                        │
│  Skills System • Tool System • MCP Client • Plugin System   │
│  Browser Tools • Computer-Use Tools • File Tools            │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     Integration Layer                       │
│  Connectors (Drive, GitHub, Notion, etc.) • Auth • MCP      │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    Foundation Layer                         │
│  Memory System • Knowledge Base • Config • Security         │
│  Logging • Telemetry • Error Handling                       │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Component Inventory

| Component | Directory | Purpose | Existing Asset to Reuse |
|-----------|-----------|---------|------------------------|
| Auth & Session | `account/auth-core.js` | OAuth 2.0, session lifecycle, token management | Existing — extend |
| Config | `CORE/config.js` | Feature flags, model selection, reasoning effort | New |
| Intent Detection | `CORE/intent.js` | Classify user requests (explain/research/write/modify/execute) | New |
| Agent Framework | `AGENTS/` | Main agent, subagents, agent bus, Guardian | New |
| Skills System | `SKILLS/` | SKILL.md discovery, registration, selection, execution | New |
| Tool System | `TOOLS/` | File, terminal, browser, code engineering tools | New |
| MCP Client | `CONNECTORS/mcp/` | MCP stdio + streamable-HTTP client | New |
| Plugin System | `PLUGINS/` | Manifest-driven skills, MCP servers, apps, hooks | New |
| Connectors | `CONNECTORS/` | Drive, GitHub, Notion, Slack, etc. | `account/drive-storage.js` |
| Memory | `MEMORY/` | Conversation history, project memory, context | New |
| Execution | `EXECUTION/` | Task planner, orchestrator, progress, checkpoint | New |
| Browser Tools | `BROWSER/` | Web navigation, form interaction, scraping | New |
| Computer Use | `COMPUTER_USE/` | Desktop interaction, screenshots, visual understanding | New |
| Code Engineering | `CODE_ENGINEERING/` | Repo analysis, bug detection, refactoring | New |
| Security | `SECURITY/` | Permissions, sandbox, credential isolation | New |
| Testing | `TESTING/` | Unit, integration, workflow tests | New |

---

## 4. Data Flow (Request Lifecycle)

```
User Request
    │
    ▼
[Intent Detection] ──► Classify: explain / research / write / modify / execute
    │
    ▼
[Context Retrieval] ──► Fetch relevant memory, project context, repo context
    │
    ▼
[Tool/Skill Selection] ──► Select relevant tools/skills based on intent
    │
    ▼
[Planning] ──► Decompose task into steps, assign to agent/subagent
    │
    ▼
[Execution] ──► Run steps via selected tools/skills, track progress
    │
    ▼
[Guardian Review] ──► Review output, verify correctness
    │
    ▼
[Result Summarization] ──► Evidence-based response to user
    │
    ▼
[Memory Persistence] ──► Save conversation, context, decisions
```

---

## 5. Integration Points with Existing OPEN-VERSE Assets

| Existing Asset | Integration Point | How CODEX Uses It |
|---------------|-------------------|-------------------|
| `account/auth-core.js` | Authentication/session | CODEX auth uses existing OAuth 2.0, session listeners, token revocation |
| `account/drive-storage.js` | Drive connector | CODEX Drive connector extends existing Drive read/write with MCP wrapper |
| `account/config.js` | Config pattern | CODEX config follows same pattern for feature flags, model selection |
| `account/desktop.js`, `mobile.js`, `web.js` | Platform adapters | CODEX platform support follows same adapter pattern |
| `.github/workflows/build-v1-desktop.yml` | Build execution | CODEX execution engine can trigger desktop builds via agent tasks |
| `.github/workflows/build-v1-mobile.yml` | Build execution | CODEX execution engine can trigger mobile builds via agent tasks |
| `website/vercel.json` | Deployment | CODEX deployment connector references Vercel config |
| `website/latest.json` | Release info | CODEX auto-updater reads from existing latest.json |

---

## 6. Technology Stack

| Layer | Technology | Rationale |
|-------|------------|-----------|
| Runtime | Node.js | Existing repo uses Node.js |
| Language | JavaScript/TypeScript | Existing repo uses JavaScript |
| Config | JSON + TOML | Follows Codex CLI pattern (config.toml) |
| MCP | stdio + streamable-HTTP | Matches Codex MCP client implementation |
| Auth | OAuth 2.0 (Google) | Reuses existing account/auth-core.js |
| Build | GitHub Actions | Existing CI/CD pipelines |
| Deployment | Vercel | Existing website deployment |

---

## 7. Security Boundaries

| Boundary | Enforcement |
|----------|-------------|
| Auth | OAuth 2.0 via existing `account/auth-core.js` |
| Credentials | No hardcoded credentials; per-connector token isolation |
| Permissions | Granular per-tool/per-skill permission model |
| Sandbox | File system and command execution sandboxing |
| Audit | Logging of all agent actions and tool executions |
| Destructive ops | Require explicit user authorization |

---

## 8. Configuration Model

Following Codex CLI pattern (~95 config keys + feature flags):

```json
{
  "model": "gpt-5.4",
  "reasoning_effort": "high",
  "fast_mode": false,
  "mcp_servers": { ... },
  "skills": { ... },
  "plugins": { ... },
  "permissions": { ... },
  "feature_flags": { ... }
}
```

Config scopes (matching Codex SKILL.md discovery):
- **User** — global user preferences
- **Repo** — repository-specific configuration
- **System** — system-wide defaults
- **Admin** — administrative overrides

---

## 9. Interface Contracts

All components communicate via well-defined interfaces:

- **Agent → Tool**: `{ tool: string, args: object, permissions: array }`
- **Tool → Agent**: `{ result: any, evidence: array, error?: string }`
- **Agent → Subagent**: `{ task: string, context: object, timeout: number }`
- **Subagent → Agent**: `{ findings: any, evidence: array, status: string }`
- **Skill → Agent**: `{ skill_id: string, metadata: object, dependencies: array }`

---

## 10. Next Steps

1. **AGENT_ARCHITECTURE.md** — Agent roles, subagents, Guardian, agent bus
2. **SKILL_ARCHITECTURE.md** — SKILL.md format, discovery, registration, execution
3. **TOOL_ARCHITECTURE.md** — Tool schemas, permissions, execution contracts
4. **CONNECTOR_ARCHITECTURE.md** — Connector interface, auth, MCP integration
5. **EXECUTION_ARCHITECTURE.md** — Task planning, orchestration, checkpointing
6. **SECURITY_ARCHITECTURE.md** — Permissions, sandbox, credential isolation
