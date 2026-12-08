# Skill Architecture

**Project:** CODEX — Codex Capability Reconstruction  
**Phase:** 3 — Architecture Design  
**Repository:** OPEN-VERSE  
**Status:** Draft

---

## 1. Overview

The Skills System provides reusable, domain-specific workflows that the agent can discover, select, and execute. Based on verified Codex behavior:

- **Skills are prompt injection, not tools** — skills inject instructions and context into the agent's prompt
- **SKILL.md frontmatter discovery** across User/Repo/System/Admin scopes
- Skills support richer instructions, scripts, and references while staying reusable
- Loaded and visible to the agent via metadata
- Codex can discover and choose skills implicitly based on task matching
- Skills can be invoked explicitly by the user

---

## 2. Skill Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Skill Registry                         │
│  • Discovers SKILL.md files across scopes                   │
│  • Registers skills with metadata                           │
│  • Maintains skill index                                    │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     Skill Discovery                         │
│  • User scope: ~/.codex/skills/                             │
│  • Repo scope: CODEX/SKILLS/                                │
│  • System scope: /usr/local/share/codex/skills/             │
│  • Admin scope: enterprise-managed skills                   │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     Skill Selector                          │
│  • Intent-based matching                                    │
│  • Metadata-based filtering                                 │
│  • Dependency resolution                                    │
│  • Permission validation                                    │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     Skill Executor                          │
│  • Injects skill instructions into agent prompt             │
│  • Executes skill scripts                                   │
│  • Tracks skill dependencies                                │
│  • Validates skill outputs                                  │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Skill Scopes (Discovery Order)

| Scope | Location | Priority | Description |
|-------|----------|----------|-------------|
| **Admin** | Enterprise-managed | Highest | Organization-wide skills, admin-controlled |
| **System** | `/usr/local/share/codex/skills/` | High | System-wide default skills |
| **Repo** | `CODEX/SKILLS/` | Medium | Repository-specific skills |
| **User** | `~/.codex/skills/` | Lowest | User's personal skills |

Discovery searches all scopes; skills with the same ID in multiple scopes — the highest-priority scope wins.

---

## 4. SKILL.md Format

Following Codex's SKILL.md frontmatter pattern:

```markdown
---
id: skill.github-issue-research
name: GitHub Issue Research
description: Research GitHub issues related to a codebase problem
version: 1.0.0
author: CODEX
scope: repo
dependencies: []
tools: [browser, search, file_read]
permissions: [web_access, repo_read]
hooks:
  pre: []
  post: []
---

# GitHub Issue Research

This skill helps the agent research GitHub issues related to a codebase problem.

## Instructions

When a user reports a bug or issue:
1. Search GitHub issues for the repository
2. Find related issues with similar error messages
3. Read the issue discussions and resolutions
4. Synthesize findings into a report

## Scripts

### research-issues.js
```javascript
// Skill script for automated issue research
```

## References

- https://docs.github.com/en/issues
```

### Frontmatter Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Unique skill identifier (reverse-domain format) |
| `name` | string | Yes | Human-readable skill name |
| `description` | string | Yes | Brief description of skill purpose |
| `version` | string | Yes | Semantic version |
| `author` | string | Yes | Skill author |
| `scope` | string | No | Discovery scope (user/repo/system/admin) |
| `dependencies` | array | No | List of skill IDs this skill depends on |
| `tools` | array | No | Tools required by this skill |
| `permissions` | array | No | Permissions required by this skill |
| `hooks.pre` | array | No | Scripts to run before skill execution |
| `hooks.post` | array | No | Scripts to run after skill execution |

---

## 5. Skill Discovery Process

```
1. Scan all scopes for SKILL.md files
2. Parse frontmatter from each SKILL.md
3. Validate frontmatter (required fields present)
4. Resolve conflicts (same ID in multiple scopes → highest priority wins)
5. Resolve dependencies (ensure all dependencies are available)
6. Register skills in Skill Registry with metadata
7. Expose skill metadata to agent for implicit selection
```

### Discovery Triggers

- **Startup** — scan all scopes on agent initialization
- **Manual refresh** — user requests skill re-discovery
- **File watcher** — optional watch for SKILL.md changes in repo scope

---

## 6. Skill Selection

The agent selects skills based on:

1. **Intent matching** — user request intent matches skill description
2. **Metadata matching** — skill tags, tools, permissions match task requirements
3. **Context matching** — skill scope matches current context (repo, user, system)
4. **Dependency availability** — all skill dependencies are satisfied
5. **Permission validation** — user has granted required permissions

### Selection Algorithm

```
score(skill, task) = intent_match(weight: 0.4) +
                     metadata_match(weight: 0.3) +
                     context_match(weight: 0.2) +
                     dependency_score(weight: 0.1)

Select skills with score > 0.6
```

---

## 7. Skill Execution

Skills are executed by injecting their instructions into the agent's prompt, not by calling them as tools:

```
Agent Prompt = System Prompt +
               Selected Skill Instructions +
               User Request +
               Available Tools +
               Context
```

### Skill Scripts

Skills may include executable scripts that run before or after the agent processes the skill:

- **Pre-execution scripts** (`hooks.pre`) — prepare context, fetch data
- **Post-execution scripts** (`hooks.post`) — process results, validate outputs

Scripts run in a sandboxed environment with access only to declared tools and permissions.

---

## 8. Skill Composition & Chaining

Skills can be composed together for complex workflows:

```
Skill A (research) → Skill B (analyze) → Skill C (implement)
```

### Composition Rules

- A skill can declare dependencies on other skills
- Dependent skills are executed in order
- Output of one skill feeds into the next
- Circular dependencies are rejected
- Maximum chain depth: 5 skills

---

## 9. Skill Permissions

| Permission | Description | Default |
|------------|-------------|---------|
| `web_access` | Access to web browsing | Denied |
| `repo_read` | Read repository files | Denied |
| `repo_write` | Write repository files | Denied |
| `terminal_exec` | Execute terminal commands | Denied |
| `external_api` | Call external APIs | Denied |
| `file_system` | Read/write local files | Denied |
| `credential_access` | Access stored credentials | Denied |

Users must explicitly grant permissions before a skill can use them.

---

## 10. Skill Versioning

- Skills follow semantic versioning (semver)
- Breaking changes require major version bump
- Agent can specify minimum version requirement
- Multiple versions of the same skill can coexist
- Default: use highest compatible version

---

## 11. Integration with Existing OPEN-VERSE Assets

| Existing Asset | Integration |
|---------------|-------------|
| `account/auth-core.js` | Skill permissions reference the user's auth state |
| `account/drive-storage.js` | Drive-related skills can use existing Drive storage |
| `.github/workflows/` | CI/CD-related skills can trigger builds |
| `CODEX/SKILLS/` | Repository-level skills stored here |

---

## 12. Example Skills (Planned)

| Skill ID | Purpose | Tools | Permissions |
|----------|---------|-------|-------------|
| `skill.github-issue-research` | Research GitHub issues | browser, search, file_read | web_access, repo_read |
| `skill.code-review` | Review code changes | file_read, code_analysis | repo_read |
| `skill.bug-investigation` | Find root cause of bugs | terminal, file_read, search | repo_read, terminal_exec |
| `skill.implement-feature` | Implement new feature | file_write, terminal | repo_write, terminal_exec |
| `skill.run-tests` | Execute test suite | terminal, build | terminal_exec |
| `skill.deploy-vercel` | Deploy to Vercel | connector, build | external_api |

---

## 13. Interface Contracts

### Skill Registry
```typescript
interface SkillRegistry {
  discover(): Promise<Skill[]>;
  register(skill: Skill): void;
  get(skillId: string): Skill | undefined;
  list(): Skill[];
  resolveDependencies(skillId: string): Promise<Skill[]>;
}
```

### Skill Metadata
```typescript
interface Skill {
  id: string;
  name: string;
  description: string;
  version: string;
  author: string;
  scope: 'user' | 'repo' | 'system' | 'admin';
  dependencies: string[];
  tools: string[];
  permissions: string[];
  hooks: { pre: string[]; post: string[] };
  instructions: string;
  scripts: Record<string, string>;
}
```

### Skill Selection Result
```typescript
interface SkillSelection {
  selected: Skill[];
  scores: Record<string, number>;
  reasoning: string;
}
```

---

## 14. Next Steps

1. **TOOL_ARCHITECTURE.md** — Tool schemas, permissions, execution contracts
2. **CONNECTOR_ARCHITECTURE.md** — Connector interface, auth, MCP integration
3. **EXECUTION_ARCHITECTURE.md** — Task planning, orchestration, checkpointing
4. **SECURITY_ARCHITECTURE.md** — Permissions, sandbox, credential isolation
