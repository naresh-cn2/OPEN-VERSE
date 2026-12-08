# Security Architecture

**Project:** CODEX — Codex Capability Reconstruction  
**Phase:** 3 — Architecture Design  
**Repository:** OPEN-VERSE  
**Status:** Draft

---

## 1. Overview

The Security Architecture defines how CODEX enforces security boundaries, manages permissions, isolates execution, and protects credentials. Based on verified Codex capabilities and existing OPEN-VERSE assets:

- No hardcoded API credentials
- Granular permission model
- Sandboxed tool execution
- Credential isolation per connector
- Audit logging of all agent actions
- Guardian review for destructive operations
- Explicit user authorization for sensitive operations

---

## 2. Security Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Security Layer                         │
│  • Permission Engine                                        │
│  • Sandbox Manager                                          │
│  • Credential Vault                                         │
│  • Audit Logger                                             │
│  • Guardian Review                                          │
│  • Rate Limiter                                             │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    Authentication                           │
│  • OAuth 2.0 (existing account/auth-core.js)                │
│  • Session management                                       │
│  • Token refresh and revocation                             │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    Execution Boundary                       │
│  • Tool sandboxing                                          │
│  • Agent isolation                                          │
│  • Subagent context isolation                               │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Permission Engine

### Permission Model

Permissions are granted per-user, per-connector, per-tool, and per-operation:

| Permission Level | Scope | Description |
|-----------------|-------|-------------|
| **User** | Global | User's overall permissions |
| **Connector** | Per connector | Permissions for a specific external service |
| **Tool** | Per tool | Permissions for a specific tool |
| **Operation** | Per operation | Permissions for a specific operation within a tool |

### Permission States

| State | Description |
|-------|-------------|
| `granted` | Permission is active |
| `denied` | Permission is explicitly denied |
| `pending` | Permission requested, awaiting user decision |
| `revoked` | Permission was granted but later revoked |

### Permission Grant Flow

```
Tool Requires Permission → Check Existing → If Missing, Prompt User
                                │                    │
                                ▼                    ▼
                          Granted → Execute      Denied → Fail Step
                          Tool
```

### Existing Asset Integration

`account/auth-core.js` provides the base authentication and session state. CODEX extends this with:
- Per-tool permission checks
- Per-connector credential isolation
- Operation-level authorization

---

## 4. Sandbox Manager

### Sandbox Profiles

| Profile | File System | Network | Terminal | Subprocess | Description |
|---------|------------|---------|----------|------------|-------------|
| `none` | Full | Full | Full | Full | Admin-only, no restrictions |
| `file_system` | Workspace only | None | None | None | Read/write workspace files only |
| `terminal` | Workspace read | None | Allowed | Allowed | Terminal commands, workspace file read |
| `browser` | None | Web only | None | None | Web browsing only |
| `network` | None | All domains | None | None | Network API calls only |
| `mcp` | Configured paths | MCP server only | None | None | MCP server communication only |

### Sandbox Enforcement

```typescript
interface SandboxProfile {
  name: string;
  allowFileSystem: boolean;
  fileSystemPaths: string[];
  allowNetwork: boolean;
  networkDomains: string[];
  allowTerminal: boolean;
  allowSubprocess: boolean;
  maxMemoryMB: number;
  maxCpuPercent: number;
  maxExecutionTimeMs: number;
}
```

### Sandbox Violations

| Violation | Response |
|-----------|----------|
| File access outside workspace | Block operation, log security event |
| Network access outside allowed domains | Block operation, log security event |
| Terminal command not in allowlist | Block operation, log security event |
| Memory limit exceeded | Terminate process, fail step |
| CPU limit exceeded | Throttle or terminate, fail step |
| Execution timeout | Cancel operation, fail step |

---

## 5. Credential Vault

### Credential Storage

| Storage Location | Contents | Protection |
|-----------------|----------|------------|
| Memory system | OAuth tokens, API keys | In-memory only, cleared on sign-out |
| Environment variables | Client IDs, non-secret config | Not secrets, safe in code |
| User keyring (optional) | Long-term tokens | OS-native encryption |

### Credential Rules

1. **No hardcoded credentials** — API keys, tokens, secrets never in source code
2. **Per-connector isolation** — Connector A cannot access Connector B's credentials
3. **Token refresh** — OAuth tokens auto-refreshed before expiry
4. **Token revocation** — All tokens revoked on sign-out
5. **Credential rotation** — Support for rotating compromised credentials

### Existing Asset Integration

`account/auth-core.js` already implements:
- OAuth 2.0 session management
- Token storage in memory
- Token revocation via Google OAuth2 endpoint
- Session sign-out clearing all state

CODEX extends this to support multiple providers and per-connector isolation.

---

## 6. Guardian Review

### Guardian Responsibilities

The Guardian is a specialized reviewer that:

- Reviews all code changes before application
- Verifies test results and build outputs
- Performs safety checks on destructive operations
- Validates permission boundaries
- Can veto operations violating security policies

### Guardian Review Triggers

| Trigger | Description | Auto-Approve? |
|---------|-------------|---------------|
| File modification in `CODEX/` | Changes to CODEX system files | No |
| File modification in `account/` | Changes to auth/account files | No |
| Terminal `rm`, `format`, `mkfs` | Destructive file operations | No |
| Credential access | Access to stored tokens/keys | No |
| External service connection | New connector authentication | No |
| Code deployment | Deploy to production | No |
| Normal file read | Reading non-sensitive files | Yes |
| Terminal read-only commands | `ls`, `cat`, `grep`, etc. | Yes |

### Guardian Review Flow

```
Step Requires Guardian Review → Submit to Guardian → Guardian Reviews
                                │                    │
                                ▼                    ▼
                          Approved → Execute    Vetoed → Return to User
                          Step                 with Reason
```

---

## 7. Audit Logger

### Audit Events

| Event | Description | Fields |
|-------|-------------|--------|
| `auth.login` | User authenticates | userId, provider, timestamp |
| `auth.logout` | User signs out | userId, timestamp |
| `permission.grant` | Permission granted | userId, permission, grantor |
| `permission.deny` | Permission denied | userId, permission, reason |
| `tool.execute` | Tool executed | userId, tool, input, output, duration |
| `tool.error` | Tool error | userId, tool, error, evidence |
| `agent.delegate` | Task delegated to subagent | userId, subagent, task, tools |
| `guardian.review` | Guardian review | reviewer, action, decision, reason |
| `connector.connect` | Connector connected | userId, connector, authMethod |
| `connector.disconnect` | Connector disconnected | userId, connector |
| `credential.access` | Credential accessed | userId, connector, operation |
| `sandbox.violation` | Sandbox violation | userId, tool, violation, action |
| `task.start` | Task started | userId, planId, intent |
| `task.complete` | Task completed | userId, planId, result |
| `task.fail` | Task failed | userId, planId, error |
| `task.cancel` | Task cancelled | userId, planId, reason |

### Audit Log Storage

- Stored in memory system
- Retained for configurable period (default: 90 days)
- Exportable for compliance review
- Tamper-evident (hash-chained entries)

---

## 8. Rate Limiting

| Rate Limit | Default | Scope |
|------------|---------|-------|
| Tool executions per minute | 60 | Per user |
| API calls per minute | 100 | Per connector |
| Auth attempts per minute | 10 | Per user |
| Background tasks per hour | 20 | Per user |
| Guardian reviews per minute | 30 | Per user |

Rate limit exceeded: reject request, return 429 with retry-after header.

---

## 9. Input Validation & Sanitization

### Validation Layers

1. **Schema validation** — Tool input validated against JSON Schema
2. **Path traversal prevention** — File paths checked for `..` sequences
3. **Command injection prevention** — Terminal commands checked for shell metacharacters
4. **XSS prevention** — Web content sanitized before display
5. **SQL injection prevention** — Database queries use parameterized statements

### Sanitization Rules

| Input Type | Sanitization |
|------------|-------------|
| File paths | Reject `..`, absolute paths outside workspace |
| Terminal commands | Reject `;`, `&`, `|`, `` ` ``, `$(...)`, `>` |
| Web URLs | Validate scheme (http/https only), reject localhost |
| JSON input | Validate against schema, reject nested depth > 10 |
| User-provided text | HTML-escape before display |

---

## 10. Security Boundaries Summary

| Boundary | Enforcement Mechanism | Existing Asset |
|----------|----------------------|----------------|
| Authentication | OAuth 2.0 + session management | `account/auth-core.js` |
| Authorization | Permission engine (per-tool, per-connector) | New |
| Execution isolation | Sandbox profiles | New |
| Credential protection | Memory-only storage, no hardcoded secrets | `account/auth-core.js` |
| Code review | Guardian reviewer | New |
| Audit trail | Audit logger with hash-chained entries | New |
| Rate limiting | Token bucket per user/connector | New |
| Input validation | JSON Schema + sanitization rules | New |

---

## 11. Configuration

```json
{
  "security": {
    "permissionModel": "granular",
    "sandboxDefault": "file_system",
    "guardianEnabled": true,
    "auditLogging": true,
    "auditRetentionDays": 90,
    "rateLimiting": {
      "toolExecutionsPerMinute": 60,
      "apiCallsPerMinute": 100,
      "authAttemptsPerMinute": 10
    },
    "credentialStorage": "memory",
    "tokenRefresh": true,
    "requireConfirmation": {
      "fileWrite": true,
      "terminalExec": true,
      "externalApi": true,
      "connectorConnect": true
    },
    "blockedOperations": [
      "rm -rf",
      "format",
      "mkfs",
      "sudo",
      "su",
      "chmod 777"
    ]
  }
}
```

---

## 12. Interface Contracts

### Permission Engine
```typescript
interface PermissionEngine {
  checkPermission(userId: string, permission: string, context: any): Promise<boolean>;
  requestPermission(userId: string, permission: string, reason: string): Promise<'granted' | 'denied' | 'pending'>;
  revokePermission(userId: string, permission: string): Promise<void>;
  listPermissions(userId: string): Permission[];
}
```

### Sandbox Manager
```typescript
interface SandboxManager {
  executeInSandbox(profile: string, command: () => any): Promise<any>;
  validateAccess(profile: string, path: string): boolean;
  getLimits(profile: string): SandboxLimits;
}
```

### Credential Vault
```typescript
interface CredentialVault {
  store(connectorId: string, credential: Credential): Promise<void>;
  retrieve(connectorId: string): Promise<Credential | undefined>;
  delete(connectorId: string): Promise<void>;
  refresh(connectorId: string): Promise<Credential>;
  revokeAll(userId: string): Promise<void>;
}
```

### Audit Logger
```typescript
interface AuditLogger {
  log(event: AuditEvent): Promise<void>;
  query(filter: AuditFilter): Promise<AuditEvent[]>;
  export(startDate: string, endDate: string): Promise<string>;
}
```

### Guardian Reviewer
```typescript
interface GuardianReviewer {
  review(action: GuardianAction): Promise<'approved' | 'vetoed' | 'pending'>;
  isReviewRequired(action: GuardianAction): boolean;
  getPendingReviews(): GuardianReview[];
}
```

---

## 13. Next Steps

Phase 3 architecture design is complete. All 7 architecture documents created:

1. ✅ SYSTEM_ARCHITECTURE.md
2. ✅ AGENT_ARCHITECTURE.md
3. ✅ SKILL_ARCHITECTURE.md
4. ✅ TOOL_ARCHITECTURE.md
5. ✅ CONNECTOR_ARCHITECTURE.md
6. ✅ EXECUTION_ARCHITECTURE.md
7. ✅ SECURITY_ARCHITECTURE.md

Next: Phase 4 — Implementation (P0 → P7)
