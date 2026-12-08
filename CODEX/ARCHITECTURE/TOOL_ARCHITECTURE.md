# Tool Architecture

**Project:** CODEX — Codex Capability Reconstruction  
**Phase:** 3 — Architecture Design  
**Repository:** OPEN-VERSE  
**Status:** Draft

---

## 1. Overview

The Tool System provides executable capabilities that the agent can use to perform work. Based on verified Codex capabilities:

- File reading, writing, editing, creation
- Directory management
- Code search, semantic search
- Terminal execution, shell commands
- Python execution, JavaScript execution
- Git operations
- GitHub integration
- Browser automation, web research
- Image understanding, screenshot analysis
- Computer interaction
- Testing, debugging, build systems, package management

Tools have clear schemas, permissions, error handling, and execution contracts.

---

## 2. Tool Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Tool Registry                          │
│  • Discovers tools from tool modules                        │
│  • Registers tools with schemas                             │
│  • Maintains tool index                                     │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     Tool Selector                           │
│  • Matches tools to task requirements                       │
│  • Validates permissions                                    │
│  • Checks sandbox constraints                               │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     Tool Executor                           │
│  • Validates tool input against schema                      │
│  • Executes tool in sandbox                                 │
│  • Captures output and evidence                             │
│  • Handles errors and retries                               │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     Tool Sandbox                            │
│  • File system isolation                                    │
│  • Command execution restrictions                           │
│  • Network access controls                                  │
│  • Resource limits (memory, CPU, time)                      │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Tool Categories

| Category | Tools | Purpose | Example Tools |
|----------|-------|---------|---------------|
| **File Tools** | read, write, edit, create, delete, list | File system operations | `file.read`, `file.write`, `file.edit`, `file.list` |
| **Directory Tools** | create, delete, list, navigate | Directory management | `dir.create`, `dir.list`, `dir.navigate` |
| **Search Tools** | code search, semantic search | Find code and documentation | `search.code`, `search.semantic`, `search.files` |
| **Terminal Tools** | shell, exec | Command execution | `terminal.exec`, `terminal.interactive` |
| **Language Tools** | Python, JavaScript | Code execution | `python.exec`, `javascript.exec` |
| **Version Control** | Git operations | Source control | `git.status`, `git.diff`, `git.commit`, `git.push` |
| **Browser Tools** | navigate, click, type, read, screenshot | Web automation | `browser.navigate`, `browser.click`, `browser.read` |
| **Computer Use** | screenshot, click, type, visual | Desktop interaction | `computer.screenshot`, `computer.click` |
| **Build Tools** | build, test, package | Build and test | `build.run`, `test.run`, `package.install` |
| **Integration Tools** | GitHub, Drive, MCP | External service access | `github.pr.create`, `drive.file.read` |

---

## 4. Tool Schema

Every tool has a JSON Schema defining its interface:

```json
{
  "name": "file.read",
  "version": "1.0.0",
  "category": "file",
  "description": "Read the contents of a file",
  "inputSchema": {
    "type": "object",
    "properties": {
      "path": { "type": "string", "description": "File path to read" },
      "encoding": { "type": "string", "default": "utf-8" },
      "offset": { "type": "number", "default": 0 },
      "limit": { "type": "number", "default": -1 }
    },
    "required": ["path"]
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "content": { "type": "string" },
      "size": { "type": "number" },
      "encoding": { "type": "string" },
      "modifiedAt": { "type": "string" }
    },
    "required": ["content", "size"]
  },
  "permissions": ["file_system.read"],
  "sandbox": "file_system",
  "timeoutMs": 30000,
  "retries": 3,
  "destructive": false,
  "evidence": true
}
```

### Schema Fields

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Unique tool identifier (category.action format) |
| `version` | string | Semantic version |
| `category` | string | Tool category |
| `description` | string | Human-readable description |
| `inputSchema` | object | JSON Schema for tool input validation |
| `outputSchema` | object | JSON Schema for tool output validation |
| `permissions` | array | Required permissions |
| `sandbox` | string | Sandbox profile name |
| `timeoutMs` | number | Maximum execution time in milliseconds |
| `retries` | number | Number of retry attempts on failure |
| `destructive` | boolean | Whether the tool can cause destructive changes |
| `evidence` | boolean | Whether the tool produces execution evidence |

---

## 5. Tool Execution Contract

### Input Validation

Before execution, the tool executor validates input against `inputSchema`:

```typescript
function validateInput(tool: Tool, input: any): ValidationResult {
  const ajv = new Ajv();
  const validate = ajv.compile(tool.inputSchema);
  const valid = validate(input);
  return { valid, errors: validate.errors };
}
```

### Sandbox Enforcement

Each tool runs in a sandbox with restricted access:

| Sandbox | Restrictions |
|---------|-------------|
| `none` | No restrictions (admin-only) |
| `file_system` | File system access only, no network |
| `terminal` | Command execution only, no file system outside workspace |
| `browser` | Web access only, no local file system |
| `network` | Network access only, no local file system |

### Error Handling

```typescript
interface ToolError {
  code: string;
  message: string;
  tool: string;
  input: any;
  retryable: boolean;
  evidence: any[];
}
```

Error categories:
- `VALIDATION_ERROR` — input failed schema validation
- `PERMISSION_ERROR` — missing required permission
- `SANDBOX_ERROR` — sandbox restriction violated
- `EXECUTION_ERROR` — tool execution failed
- `TIMEOUT_ERROR` — execution exceeded timeout
- `NETWORK_ERROR` — network request failed

---

## 6. Tool Permission Model

| Permission | Description | Grantable By |
|------------|-------------|--------------|
| `file_system.read` | Read files | User |
| `file_system.write` | Write files | User |
| `file_system.delete` | Delete files | User |
| `terminal.exec` | Execute terminal commands | User |
| `terminal.interactive` | Interactive terminal session | User |
| `network.access` | Access network | User |
| `web.access` | Access websites | User |
| `credential.access` | Access stored credentials | User (admin approval) |
| `destructive.ops` | Perform destructive operations | User (admin approval) |

Permission grant flow:
1. Tool requires permission
2. User is prompted to grant (if not already granted)
3. Permission is stored in memory system
4. Tool execution proceeds with permission

---

## 7. Tool Evidence Collection

All tool executions produce evidence:

```typescript
interface ToolEvidence {
  tool: string;
  input: any;
  output: any;
  startTime: string;
  endTime: string;
  durationMs: number;
  status: 'success' | 'failed' | 'timeout';
  error?: ToolError;
  sandbox: string;
  permissions: string[];
}
```

Evidence is stored in the memory system and used for:
- Verification before answering
- Guardian review
- Audit logging
- Debugging and troubleshooting

---

## 8. Tool Categories Detail

### File Tools

| Tool | Description | Permissions | Sandbox |
|------|-------------|-------------|---------|
| `file.read` | Read file contents | `file_system.read` | `file_system` |
| `file.write` | Write file contents | `file_system.write` | `file_system` |
| `file.edit` | Edit file (find/replace) | `file_system.write` | `file_system` |
| `file.create` | Create new file | `file_system.write` | `file_system` |
| `file.delete` | Delete file | `file_system.delete` | `file_system` |
| `file.list` | List directory contents | `file_system.read` | `file_system` |

### Terminal Tools

| Tool | Description | Permissions | Sandbox |
|------|-------------|-------------|---------|
| `terminal.exec` | Execute command | `terminal.exec` | `terminal` |
| `terminal.interactive` | Interactive session | `terminal.interactive` | `terminal` |

### Search Tools

| Tool | Description | Permissions | Sandbox |
|------|-------------|-------------|---------|
| `search.code` | Search code in repository | `file_system.read` | `file_system` |
| `search.semantic` | Semantic search | `file_system.read` | `file_system` |
| `search.files` | Search files by name | `file_system.read` | `file_system` |

### Browser Tools

| Tool | Description | Permissions | Sandbox |
|------|-------------|-------------|---------|
| `browser.navigate` | Navigate to URL | `web.access` | `browser` |
| `browser.click` | Click element | `web.access` | `browser` |
| `browser.type` | Type text | `web.access` | `browser` |
| `browser.read` | Read page content | `web.access` | `browser` |
| `browser.screenshot` | Capture screenshot | `web.access` | `browser` |

### Build Tools

| Tool | Description | Permissions | Sandbox |
|------|-------------|-------------|---------|
| `build.run` | Run build | `terminal.exec` | `terminal` |
| `test.run` | Run tests | `terminal.exec` | `terminal` |
| `package.install` | Install package | `terminal.exec` | `terminal` |

---

## 9. Integration with Existing OPEN-VERSE Assets

| Existing Asset | Integration |
|---------------|-------------|
| `.github/workflows/build-v1-desktop.yml` | Build tool can trigger desktop builds |
| `.github/workflows/build-v1-mobile.yml` | Build tool can trigger mobile builds |
| `account/auth-core.js` | Tool permissions check user auth state |
| `account/drive-storage.js` | Drive connector tool wraps existing Drive storage |

---

## 10. Interface Contracts

### Tool Registry
```typescript
interface ToolRegistry {
  register(tool: Tool): void;
  get(toolName: string): Tool | undefined;
  list(): Tool[];
  listByCategory(category: string): Tool[];
  listByPermission(permission: string): Tool[];
}
```

### Tool Execution
```typescript
interface ToolExecutor {
  execute(toolName: string, input: any, context: ExecutionContext): Promise<ToolResult>;
  validate(toolName: string, input: any): Promise<ValidationResult>;
  getEvidence(toolName: string, executionId: string): ToolEvidence[];
}
```

### Tool Result
```typescript
interface ToolResult {
  tool: string;
  executionId: string;
  status: 'success' | 'failed' | 'timeout';
  output: any;
  evidence: ToolEvidence;
  error?: ToolError;
  durationMs: number;
}
```

### Execution Context
```typescript
interface ExecutionContext {
  userId: string;
  sessionId: string;
  permissions: string[];
  sandbox: string;
  timeoutMs: number;
  retries: number;
}
```

---

## 11. Next Steps

1. **CONNECTOR_ARCHITECTURE.md** — Connector interface, auth, MCP integration
2. **EXECUTION_ARCHITECTURE.md** — Task planning, orchestration, checkpointing
3. **SECURITY_ARCHITECTURE.md** — Permissions, sandbox, credential isolation
