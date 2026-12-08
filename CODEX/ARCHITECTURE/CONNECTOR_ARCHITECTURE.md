# Connector Architecture

**Project:** CODEX — Codex Capability Reconstruction  
**Phase:** 3 — Architecture Design  
**Repository:** OPEN-VERSE  
**Status:** Draft

---

## 1. Overview

The Connector System enables CODEX to connect to external tools, services, and data providers. Based on verified Codex capabilities:

- **MCP (Model Context Protocol)** is the standard way to connect to external tools
- **MCP client** — not a server; connects to external MCP servers
- **Plugin manifest** declares skills, MCP servers, apps, and hooks
- **Connector discovery** — find available connectors
- **Authentication** — OAuth 2.0, API credentials, token management
- **Connection management** — lifecycle, reconnection, error handling
- **No hardcoded credentials** — credentials stored securely, never in code

---

## 2. Connector Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Connector Registry                       │
│  • Discovers available connectors                           │
│  • Registers connector instances                            │
│  • Maintains connector metadata                             │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     Connector Factory                       │
│  • Instantiates connectors from config                      │
│  • Applies connector-specific configuration                 │
│  • Handles connector lifecycle                              │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    Authentication Layer                     │
│  • OAuth 2.0 (Google, GitHub, etc.)                         │
│  • API key management                                       │
│  • Token storage and refresh                                │
│  • Credential isolation per connector                       │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     MCP Client                              │
│  • McpConnectionManager                                     │
│  • stdio + streamable-HTTP transports                       │
│  • Tool wrapping (McpHandler → CoreToolRuntime)             │
│  • Namespaced tool names (<namespace>.<tool>)               │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     Connector Instances                     │
│  • Google Drive • GitHub • Notion • Slack • MCP servers     │
│  • Microsoft services • Databases • Cloud platforms         │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Connector Categories

| Category | Connectors | Purpose | Example |
|----------|-----------|---------|---------|
| **Cloud Storage** | Google Drive, Dropbox, OneDrive | File storage access | Google Drive |
| **Code Hosting** | GitHub, GitLab | Repository management | GitHub |
| **Project Management** | Notion, Linear, Slack | Task and team management | Notion, Linear |
| **Communication** | Gmail, Outlook, Slack | Messaging | Gmail |
| **Databases** | PostgreSQL, MongoDB, MySQL | Data storage | PostgreSQL |
| **Cloud Platforms** | Vercel, AWS, Cloudflare, Render | Deployment | Vercel |
| **MCP Servers** | Any MCP-compliant server | External tool access | Custom MCP servers |
| **Design Tools** | Figma | Design specs, components | Figma |

---

## 4. Connector Interface

Every connector implements a standard interface:

```typescript
interface Connector {
  id: string;
  name: string;
  type: 'storage' | 'code' | 'project' | 'communication' | 'database' | 'cloud' | 'mcp';
  
  // Connection lifecycle
  connect(config: ConnectorConfig): Promise<Connection>;
  disconnect(connectionId: string): Promise<void>;
  isConnected(connectionId: string): boolean;
  
  // Authentication
  authenticate(credentials: AuthCredentials): Promise<AuthResult>;
  refreshToken(connectionId: string): Promise<AuthResult>;
  revoke(connectionId: string): Promise<void>;
  
  // Operations
  read(connectionId: string, resource: string): Promise<any>;
  write(connectionId: string, resource: string, data: any): Promise<any>;
  delete(connectionId: string, resource: string): Promise<void>;
  list(connectionId: string, resource: string): Promise<any[]>;
  
  // Capabilities
  getCapabilities(): ConnectorCapabilities;
  getTools(): Tool[];  // Expose connector capabilities as tools
  
  // Error handling
  onError(handler: ErrorHandler): void;
  onReconnect(handler: ReconnectHandler): void;
}
```

### Connector Configuration

```json
{
  "connectors": {
    "google-drive": {
      "enabled": true,
      "auth": "oauth2",
      "scopes": ["https://www.googleapis.com/auth/drive.appdata"],
      "credentials": {
        "clientId": "${GOOGLE_CLIENT_ID}",
        "clientSecret": "${GOOGLE_CLIENT_SECRET}"
      }
    },
    "github": {
      "enabled": true,
      "auth": "oauth2",
      "scopes": ["repo", "issues"],
      "credentials": {
        "clientId": "${GITHUB_CLIENT_ID}",
        "clientSecret": "${GITHUB_CLIENT_SECRET}"
      }
    },
    "mcp-servers": {
      "local-filesystem": {
        "command": "npx",
        "args": ["@modelcontextprotocol/server-filesystem", "/workspace"],
        "transport": "stdio"
      },
      "remote-github": {
        "url": "https://api.github.com/mcp",
        "transport": "streamable-http",
        "auth": "bearer"
      }
    }
  }
}
```

---

## 5. Authentication Layer

### Supported Auth Methods

| Method | Description | Used By |
|--------|-------------|---------|
| **OAuth 2.0** | Authorization code flow | Google, GitHub, Notion, Slack |
| **API Key** | Static API key | Databases, some cloud platforms |
| **Bearer Token** | JWT or access token | MCP servers, custom APIs |
| **Basic Auth** | Username/password | Legacy systems |

### Token Management

```
Token Lifecycle:
  Obtain → Store → Use → Refresh → Revoke
```

- Tokens are stored in the memory system, never in code
- Token refresh is automatic before expiry
- Token revocation on sign-out or connector disconnect
- Per-connector credential isolation (no cross-connector leakage)

### Existing Asset Integration

`account/auth-core.js` provides:
- OAuth 2.0 state management
- Session lifecycle (setSession, signOut, switchAccount)
- Auth state listeners
- Token revocation via Google OAuth2 endpoint

CODEX Connector Architecture extends this to support multiple providers beyond Google.

---

## 6. MCP Client Implementation

Based on verified Codex architecture:

- **McpConnectionManager** — manages MCP server connections
- **Transports**: stdio (local processes) + streamable-HTTP (remote servers)
- **McpHandler** — wraps MCP tools in `CoreToolRuntime`
- **Namespaced tool names** — `<namespace>.<tool>` format (e.g., `filesystem.read`)
- **Tool inspection** — inspect available tools before use
- **Authentication** — authenticate when needed per MCP server

### MCP Server Configuration

```json
{
  "mcp_servers": {
    "filesystem": {
      "transport": "stdio",
      "command": "npx",
      "args": ["@modelcontextprotocol/server-filesystem", "/workspace"]
    },
    "github": {
      "transport": "streamable-http",
      "url": "https://api.github.com/mcp",
      "auth": {
        "type": "bearer",
        "token": "${GITHUB_MCP_TOKEN}"
      }
    }
  }
}
```

---

## 7. Plugin System

Plugins are manifests that declare capabilities:

```json
{
  "id": "plugin.github-integration",
  "name": "GitHub Integration Plugin",
  "version": "1.0.0",
  "skills": ["skill.github-issue-research", "skill.code-review"],
  "mcpServers": ["github"],
  "apps": [],
  "hooks": {
    "preTool": [],
    "postTool": []
  }
}
```

### Plugin Manifest Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Unique plugin identifier |
| `name` | string | Yes | Human-readable name |
| `version` | string | Yes | Semantic version |
| `skills` | array | No | Skill IDs included in plugin |
| `mcpServers` | array | No | MCP server IDs included |
| `apps` | array | No | App IDs included |
| `hooks` | object | No | Hook definitions |

Plugins do NOT provide a direct "plugin tool" API — model tools come from skills and MCP servers declared in the plugin manifest.

---

## 8. Connector Discovery

```
1. Scan connector configurations
2. Validate connector credentials
3. Test connections (health check)
4. Register healthy connectors
5. Expose connector tools to tool system
6. Expose connector capabilities to agent
```

### Health Check

Each connector implements a health check:
- **Storage connectors** — list root directory
- **Code connectors** — list repositories
- **API connectors** — call a lightweight endpoint
- **MCP servers** — list available tools

Unhealthy connectors are marked as unavailable and retried on next cycle.

---

## 9. Error Handling & Recovery

| Failure Mode | Recovery Strategy |
|--------------|-------------------|
| Auth token expired | Auto-refresh token, retry operation |
| Auth token revoked | Prompt user to re-authenticate |
| Connection timeout | Retry with exponential backoff |
| Service unavailable | Mark connector unhealthy, queue operations |
| Permission denied | Request additional permissions from user |
| Rate limited | Respect rate limits, queue and retry |
| Network failure | Retry with backoff, cache results locally |

---

## 10. Interface Contracts

### Connector Config
```typescript
interface ConnectorConfig {
  id: string;
  type: string;
  auth: 'oauth2' | 'api_key' | 'bearer' | 'basic';
  credentials: Record<string, string>;
  scopes?: string[];
  enabled: boolean;
}
```

### Connection
```typescript
interface Connection {
  id: string;
  connectorId: string;
  status: 'connected' | 'disconnected' | 'error' | 'reconnecting';
  connectedAt: string;
  lastHealthCheck: string;
  capabilities: ConnectorCapabilities;
}
```

### Connector Capabilities
```typescript
interface ConnectorCapabilities {
  read: boolean;
  write: boolean;
  delete: boolean;
  list: boolean;
  search: boolean;
  resources: string[];
}
```

### Auth Result
```typescript
interface AuthResult {
  success: boolean;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
  error?: string;
}
```

---

## 11. Integration with Existing OPEN-VERSE Assets

| Existing Asset | Integration |
|---------------|-------------|
| `account/auth-core.js` | Base auth layer; CODEX extends to support multiple OAuth providers |
| `account/drive-storage.js` | Google Drive connector wraps existing Drive read/write |
| `.github/workflows/` | GitHub connector can trigger CI/CD builds |
| `website/vercel.json` | Vercel connector references existing deployment config |

---

## 12. Security Boundaries

| Boundary | Enforcement |
|----------|-------------|
| Credential isolation | Per-connector credential storage; no cross-connector access |
| Token storage | Memory system only; never in code or config files |
| OAuth scopes | Minimal scopes requested per connector |
| Permission granularity | Per-connector, per-operation permissions |
| Audit logging | All connector operations logged with user, connector, action |
| Credential rotation | Support for token refresh and rotation |

---

## 13. Next Steps

1. **EXECUTION_ARCHITECTURE.md** — Task planning, orchestration, checkpointing
2. **SECURITY_ARCHITECTURE.md** — Permissions, sandbox, credential isolation
