# Agent Architecture

**Project:** CODEX — Codex Capability Reconstruction  
**Phase:** 3 — Architecture Design  
**Repository:** OPEN-VERSE  
**Status:** Draft

---

## 1. Overview

The Agent Layer is the core execution engine of CODEX. It implements Codex-inspired multi-agent capabilities:

- Main agent for user interaction and task coordination
- Subagents for delegated, specialized work
- Guardian reviewer for code review and verification
- Agent bus for inter-agent communication
- Agent roles and personalities

---

## 2. Agent Topology

```
┌─────────────────────────────────────────────────────────────┐
│                    Main Agent (Primary)                     │
│  • User interaction                                          │
│  • Intent detection coordination                             │
│  • Task decomposition                                        │
│  • Subagent delegation                                       │
│  • Progress communication                                    │
└─────────────────────────────────────────────────────────────┘
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│  Subagent A     │ │  Subagent B     │ │  Subagent C     │
│  (Code Review)  │ │  (Testing)      │ │  (Research)     │
│                 │ │                 │ │                 │
│  Isolated       │  Isolated         │  Isolated         │
│  context        │  context          │  context          │
└─────────────────┘ └─────────────────┘ └─────────────────┘
          │                   │                   │
          └───────────────────┼───────────────────┘
                              ▼
                    ┌─────────────────┐
                    │ Agent Message   │
                    │ Board (Bus)     │
                    │                 │
                    │ • Inter-agent   │
                    │   communication │
                    │ • Message       │
                    │   routing       │
                    │ • Status        │
                    │   tracking      │
                    └─────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │ Guardian        │
                    │ Reviewer        │
                    │                 │
                    │ • Code review   │
                    │ • Verification  │
                    │ • Safety checks │
                    └─────────────────┘
```

---

## 3. Agent Roles

| Role | Responsibility | Tools Allowed | Subagent Capable |
|------|---------------|---------------|------------------|
| **Main Agent** | User interaction, task planning, delegation | All | Yes |
| **Code Reviewer** | Review code changes, identify bugs, suggest fixes | File read, code analysis | Yes |
| **Test Runner** | Execute tests, diagnose failures, report results | Terminal, build tools | Yes |
| **Researcher** | Web research, documentation lookup, synthesis | Browser, search | Yes |
| **Builder** | Create files, modify code, implement features | File write/edit, terminal | Yes |
| **Deployer** | Deploy to platforms, manage releases | CI/CD triggers, connectors | Yes |
| **Guardian** | Safety checks, permission validation, destructive op approval | All (read-only verification) | No |

---

## 4. Subagent Model

Each subagent follows the Codex subagent pattern:

- **Isolated context** — subagents do not share memory with main agent or each other by default
- **Focused task** — each subagent has a single, well-defined objective
- **Right tools** — subagents are given only the tools they need for their task
- **Message board communication** — subagents communicate via the agent bus, not direct calls
- **Result return** — subagents return findings + evidence to the delegating agent

### Subagent Lifecycle

```
Spawn → Configure (role + tools) → Execute → Report Findings → Terminate
```

### Subagent Communication

All inter-agent communication flows through the Agent Message Board:

```
Agent A ──► [Message Board] ──► Agent B
   │                          │
   └────── status update ─────┘
```

Message types:
- `task_delegation` — agent assigns work to subagent
- `task_status` — subagent reports progress
- `task_complete` — subagent returns results + evidence
- `task_failed` — subagent reports failure with error details
- `clarification_request` — agent asks user or another agent for clarification
- `guardian_review_request` — agent requests code review from Guardian

---

## 5. Guardian Reviewer

The Guardian is a specialized reviewer agent that:

- Reviews all code changes before they are applied
- Verifies test results and build outputs
- Performs safety checks on destructive operations
- Validates permission boundaries
- Can veto operations that violate security policies

Guardian review is triggered automatically for:
- File modifications in sensitive directories
- Terminal commands with destructive potential (rm, format, etc.)
- Credential or token access
- External service connections

---

## 6. Agent Personalities

Following Codex's personality system, agents can be configured with different behavioral profiles:

| Personality | Behavior | Use Case |
|-------------|----------|----------|
| **Balanced** | Standard reasoning, moderate autonomy | General tasks |
| **Fast** | Lower reasoning effort, quicker responses | Simple tasks, iterations |
| **Thorough** | Higher reasoning effort, more verification | Complex architecture, security-sensitive |
| **Autonomous** | Higher delegation, less user confirmation | Background workflows |

---

## 7. Agent State Management

Each agent maintains:

| State | Description | Persistence |
|-------|-------------|-------------|
| `currentTask` | The task the agent is working on | In-memory (session) |
| `availableTools` | Tools the agent can use | In-memory (session) |
| `subagents` | Active subagents and their status | In-memory (session) |
| `messageHistory` | Messages sent/received via bus | In-memory (session) |
| `decisions` | Decisions made during task execution | Memory system (persistent) |
| `evidence` | Evidence collected during execution | Memory system (persistent) |

---

## 8. Integration with Existing OPEN-VERSE Assets

| Existing Asset | Integration |
|---------------|-------------|
| `account/auth-core.js` | Agent authentication uses existing OAuth 2.0 session; agents inherit user's auth state |
| `account/drive-storage.js` | Subagents can use Drive connector for file storage/retrieval |
| `.github/workflows/` | Deployer agent triggers desktop/mobile builds via GitHub Actions |

---

## 9. Configuration

Agent configuration follows the CODEX config model (~95 keys + feature flags):

```json
{
  "agents": {
    "default_personality": "balanced",
    "max_subagents": 5,
    "subagent_timeout_ms": 300000,
    "guardian_enabled": true,
    "auto_delegate": false
  },
  "agent_roles": {
    "code_reviewer": { "tools": ["file_read", "code_analysis"], "guardian_required": false },
    "test_runner": { "tools": ["terminal", "build"], "guardian_required": true },
    "researcher": { "tools": ["browser", "search"], "guardian_required": false }
  }
}
```

---

## 10. Interface Contracts

### Agent → Agent Bus
```typescript
interface AgentMessage {
  from: string;
  to: string;
  type: 'task_delegation' | 'task_status' | 'task_complete' | 'task_failed' | 'clarification_request' | 'guardian_review_request';
  payload: any;
  timestamp: string;
  requires_ack: boolean;
}
```

### Main Agent → Subagent
```typescript
interface SubagentTask {
  agentId: string;
  role: string;
  objective: string;
  context: object;
  tools: string[];
  timeoutMs: number;
  guardianReview: boolean;
}
```

### Subagent → Main Agent
```typescript
interface SubagentResult {
  agentId: string;
  status: 'completed' | 'failed' | 'blocked';
  findings: any;
  evidence: Array<{ source: string; content: string; url?: string }>;
  error?: string;
  nextSteps?: string[];
}
```

---

## 11. Error Handling & Recovery

| Failure Mode | Recovery Strategy |
|--------------|-------------------|
| Subagent timeout | Cancel subagent, retry with different tools, escalate to main agent |
| Subagent crash | Restart subagent with same context, report to user |
| Guardian veto | Present veto reason to user, request alternative approach |
| Agent bus failure | Queue messages, retry delivery, fallback to direct calls |
| Tool execution failure | Retry with backoff, try alternative tool, report to user |

---

## 12. Next Steps

1. **SKILL_ARCHITECTURE.md** — SKILL.md format, discovery, registration, execution
2. **TOOL_ARCHITECTURE.md** — Tool schemas, permissions, execution contracts
3. **CONNECTOR_ARCHITECTURE.md** — Connector interface, auth, MCP integration
4. **EXECUTION_ARCHITECTURE.md** — Task planning, orchestration, checkpointing
5. **SECURITY_ARCHITECTURE.md** — Permissions, sandbox, credential isolation
