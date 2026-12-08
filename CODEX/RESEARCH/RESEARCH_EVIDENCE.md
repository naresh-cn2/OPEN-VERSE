# Research Evidence

**Generated:** Phase 1 Research — PROJECT CODEX  
**Repository:** OPEN-VERSE

---

## Evidence Source 1: OpenAI Help Center — Using Codex with ChatGPT Plan

**URL:** https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan  
**Retrieved:** Phase 1 Research

### Verified Functionality:
- Codex is OpenAI's coding agent that helps write, review, and ship code
- Codex CLI works from terminal
- Agent view: follow agents and their work
- Multi-agent tools: agents can open, read, or fork other tasks
- Voice input/output
- Worktrees for separate Git worktrees
- Usage stats in CLI
- LaTeX and Mermaid diagram rendering
- WSL distribution selection
- Codex Cloud runs coding tasks on OpenAI-managed computers with reusable cloud environments
- Workspace admins can configure starting model, reasoning level, speed, Fast Mode
- Plugin system: plugins can include skills, apps, and app templates
- VS Code extension compatible

### Observable Behavior:
- Agents work autonomously on coding tasks
- Multi-agent parallel execution
- Cloud environments for task execution

---

## Evidence Source 2: ChatGPT Learn — Customization Overview

**URL:** https://learn.chatgpt.com/docs/customization/overview  
**Retrieved:** Phase 1 Research

### Verified Functionality:
- **Skills**: Reusable workflows and domain expertise; support richer instructions, scripts, and references; loaded and visible to agent metadata; Codex can discover and choose implicitly; can be invoked explicitly
- **MCP (Model Context Protocol)**: Standard way to connect Codex to external tools and context providers; skills define workflows and name MCP tools to use
- **Subagents**: Different agents with different roles; one agent might run testing commands, another fetches production logs; each subagent stays focused and uses right tools

### Observable Behavior:
- Skills are discovered implicitly based on task matching
- Subagents delegate focused work
- MCP connects to external systems

---

## Evidence Source 3: ChatGPT Learn — Codex CLI

**URL:** https://learn.chatgpt.com/docs/codex/cli  
**Retrieved:** Phase 1 Research

### Verified Functionality:
- Inspect, edit, and run code from terminal
- Model and reasoning effort selection
- Work against local repository: inspect files, make edits, run local development tools
- Skills and plugins: package repeatable instructions as skills, add plugins to connect to team tools
- MCP: add local or remote MCP servers, authenticate, inspect available tools
- Permissions system (`/permissions`)
- IDE extension support (VS Code, Cursor, Windsurf)
- Parallel cloud environments
- Image inputs (`codex --image`)
- Subagents for delegating focused work

### Observable Behavior:
- Terminal-based interactive coding agent
- Local repository inspection and editing
- Tool execution from terminal
- Skill/plugin integration
- Visual context (images) in prompts

---

## Evidence Source 4: ZenML LLMOps — Building and Shipping Codex

**URL:** https://www.zenml.io/llmops-database/building-and-shipping-codex-an-ai-powered-coding-agent-platform  
**Retrieved:** Phase 1 Research

### Verified Functionality:
- Multi-model architecture: GPT-5.4 for complex tasks, Codex Spark for rapid iteration (1,200 tokens/second)
- Multi-agent architecture for parallel task execution
- Open-source harness powers CLI, IDE extensions, standalone app
- Sophisticated orchestration: single agent coordinates multiple sub-agents
- Skills system: structured tool integrations for external systems
- Native integrations: Figma (design specs, React components, design variables)
- Deployment skills: Vercel, Cloudflare, Render
- Linear integration: create tasks, implement autonomously, mark complete
- End-to-end autonomous operation (write tasks to Linear, implement overnight)
- Agentic delegation and autonomous operation
- Multi-agent orchestration

### Observable Behavior:
- Agents can deploy to cloud platforms autonomously
- Agents can create and complete project management tasks
- Multi-agent coordination for complex tasks

---

## Evidence Source 5: Agent Harness Anatomy — Codex CLI Analysis

**URL:** https://dpsm.github.io/agent-harness-anatomy/codex/article.md  
**Retrieved:** Phase 1 Research

### Verified Functionality:
- `codex-mcp` is an MCP client runtime (`McpConnectionManager`)
- MCP servers configured in `config.toml` `mcp_servers` (stdio + streamable-HTTP transports)
- Tools wrapped in `McpHandler` (a `CoreToolRuntime`) under sanitized namespaced names
- **Skills are prompt injection, not tools**: `SKILL.md` frontmatter discovery across User/Repo/System/Admin scopes
- Plugins: manifest declares skills, MCP servers, apps, and hooks
- Model tools come from plugin manifest, not direct "plugin tool" API
- Inter-agent communication over `agent_message_board.rs` and `RolloutItem::InterAgentCommunication`
- Subagents get isolated communication channels

### Observable Behavior:
- Skills are discovered via `SKILL.md` frontmatter across multiple scopes
- MCP client connects to external servers
- Plugins declare capabilities via manifest
- Subagents communicate via message board

---

## Evidence Source 6: Codex CLI Architecture Reverse-Engineering

**URL:** https://github.com/castasint/codex-cli-architecture  
**Retrieved:** Phase 1 Research

### Verified Functionality:
- 8-layer logical architecture model
- ~97-crate inventory
- End-to-end request lifecycle
- Agent topology: `multi_agent_v2` spawn, `Collab*` protocol
- Agent roles, Guardian reviewer, personalities
- Memory model
- Safety spine
- Extensibility model
- MCP, Plugins, Skills & Hooks layer
- Hook lifecycle, extensions
- 51 CLI commands
- ~95 config keys + feature flags
- 15 system prompts decoded

### Observable Behavior:
- Layered architecture with clear separation of concerns
- Multi-agent spawning and collaboration protocol
- Guardian review process
- Configurable via ~95 keys and feature flags
- System prompts guide agent behavior

---

## Existing Repository Evidence (OPEN-VERSE)

### File: `account/auth-core.js`
- OAuth 2.0 core auth with Google scopes
- Session lifecycle management (setSession, getCurrentUser, signOut, switchAccount)
- Auth state listeners (authenticated, error, signed-out, account-switched)
- JWT payload decoding
- Token revocation via Google OAuth2 endpoint
- In-memory state only (no persistence)

### File: `account/drive-storage.js`
- Google Drive storage integration
- Basic file read/write operations

### File: `account/desktop.js`, `account/desktop-main.js`, `account/mobile.js`, `account/web.js`
- Platform-specific adapters for auth
- Desktop, mobile, and web platform support

### Directory: `.github/workflows/`
- `build-v1-desktop.yml` — Desktop CI/CD pipeline
- `build-v1-mobile.yml` — Mobile CI/CD pipeline

### Directory: `.github/patches/`
- `desktop/` and `mobile/` subdirectories with patches

### Directory: `website/`
- Static HTML/CSS/JS website on Vercel
- `latest.json` — release version info
- `download.html` — download page
- `releases.html` — release notes with checksums

---

## Research Summary

### Verified Codex Capabilities (from public sources):
1. Multi-agent parallel execution with coordination
2. Skills system with `SKILL.md` frontmatter discovery across scopes
3. MCP client for external tool connections
4. Plugin manifest system (skills, MCP servers, apps, hooks)
5. Subagents with isolated communication
6. Local repository inspection, editing, and tool execution
7. Terminal-based CLI interface
8. Image input support
9. Cloud environment execution
10. Model and reasoning effort selection
11. Autonomous task execution (e.g., Linear task creation + implementation)
12. Deployment to cloud platforms (Vercel, Cloudflare, Render)
13. Guardian reviewer for code review
14. Config via ~95 keys and feature flags
15. System prompts for agent behavior guidance

### Existing Repo Assets That Map to Codex:
1. `account/auth-core.js` → Authentication/session layer
2. `account/drive-storage.js` → External connector template (Drive)
3. `account/{desktop,mobile,web}.js` → Platform adapter pattern
4. `.github/workflows/` → Build/test execution templates
5. `website/vercel.json` → Deployment configuration

### Missing From Existing Repo (all Codex capabilities):
- AI reasoning engine
- Agent framework
- Skills system
- Tool execution engine
- MCP client
- Plugin system
- Browser automation
- Computer use
- Memory/context system
- Execution orchestration
- Code engineering engine
- Connector framework (beyond Google Drive)
