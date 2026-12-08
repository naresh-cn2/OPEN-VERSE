# Execution Architecture

**Project:** CODEX — Codex Capability Reconstruction  
**Phase:** 3 — Architecture Design  
**Repository:** OPEN-VERSE  
**Status:** Draft

---

## 1. Overview

The Execution Layer is responsible for planning, orchestrating, and executing tasks. Based on verified Codex capabilities:

- Task planning and decomposition
- Tool orchestration and skill orchestration
- Parallel tool calls
- Sequential workflows
- Long-running operations
- Background execution
- Progress tracking
- Task cancellation
- Retry policies
- Timeout handling
- Checkpointing
- Recovery
- Final verification

The system must complete complex tasks rather than simply generating instructions.

---

## 2. Execution Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Task Planner                           │
│  • Decompose user request into steps                        │
│  • Estimate step complexity                                 │
│  • Assign steps to agents/tools                             │
│  • Create execution plan                                    │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                      Orchestrator                           │
│  • Execute plan step by step                                │
│  • Manage parallel/sequential execution                     │
│  • Track step status                                        │
│  • Handle step dependencies                                 │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                   Execution Engine                          │
│  • Run tools and skills                                     │
│  • Capture evidence                                         │
│  • Handle errors and retries                                │
│  • Enforce timeouts                                         │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                 Progress Tracker                            │
│  • Track overall task progress                              │
│  • Report step completion                                   │
│  • Notify user of status changes                            │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                   Checkpoint Manager                        │
│  • Save state at checkpoints                                │
│  • Resume from checkpoints                                  │
│  • Handle task cancellation                                 │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Execution Modes

| Mode | Description | Use Case |
|------|-------------|----------|
| **Sequential** | Steps execute one after another | Dependent tasks, ordered workflows |
| **Parallel** | Independent steps execute simultaneously | Independent research, multiple file reads |
| **Mixed** | Combination of sequential and parallel | Complex workflows with dependencies |
| **Background** | Task runs without user interaction | Long-running builds, deployments |
| **Interactive** | User can steer during execution | Complex tasks requiring user input |

---

## 4. Task Planning

### Plan Structure

```typescript
interface ExecutionPlan {
  planId: string;
  userRequest: string;
  intent: string;
  steps: ExecutionStep[];
  estimatedDurationMs: number;
  complexity: 'low' | 'medium' | 'high';
  requiresConfirmation: boolean;
  createdAt: string;
}
```

### Execution Step

```typescript
interface ExecutionStep {
  stepId: string;
  description: string;
  type: 'tool' | 'skill' | 'agent' | 'wait' | 'approval';
  toolName?: string;
  toolInput?: any;
  skillId?: string;
  agentRole?: string;
  dependsOn: string[];  // Step IDs this step depends on
  parallelGroup?: string;  // Group ID for parallel execution
  timeoutMs: number;
  retries: number;
  requiredPermissions: string[];
  guardianReview: boolean;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped' | 'cancelled';
  result?: any;
  evidence?: ToolEvidence[];
  error?: any;
  startedAt?: string;
  completedAt?: string;
}
```

### Planning Algorithm

```
1. Detect user intent
2. Identify required capabilities (tools, skills, agents)
3. Decompose task into atomic steps
4. Determine step dependencies
5. Identify parallelizable steps
6. Assign steps to execution agents
7. Estimate duration and complexity
8. Flag steps requiring user confirmation
9. Create execution plan
```

---

## 5. Orchestration

### Orchestrator Responsibilities

- Execute plan steps in order of dependencies
- Manage parallel execution groups
- Track step status transitions
- Handle step failures (retry, skip, fail plan)
- Coordinate between agents and tools
- Report progress to user

### Execution Flow

```
Start Plan → Evaluate Dependencies → Execute Ready Steps
     │                    │                    │
     ▼                    ▼                    ▼
All Steps → Check Results → Handle Failures → Finalize Plan
     │                                          │
     └──────────── Report Progress ─────────────┘
```

### Parallel Execution

Steps in the same `parallelGroup` with no interdependencies can execute simultaneously:

```
Step A ──┐
         ├─► Parallel Group 1 ──► Step D (depends on A, B)
Step B ──┘         │
         └─► Step C ──┘
```

---

## 6. Execution Engine

### Tool/Skill Execution

```
Step → Validate Permissions → Check Sandbox → Execute Tool/Skill
                                      │
                                      ▼
                              Capture Output & Evidence
                                      │
                                      ▼
                              Validate Output Against Schema
                                      │
                                      ▼
                              Return Result to Orchestrator
```

### Error Handling in Execution

| Error Type | Response |
|------------|----------|
| Validation error | Fail step immediately, no retry |
| Permission error | Request permission from user, pause plan |
| Sandbox violation | Fail step, log security event |
| Execution error | Retry up to `retries` times with backoff |
| Timeout error | Cancel step, mark as failed |
| Network error | Retry with exponential backoff |

---

## 7. Progress Tracking

### Progress States

| State | Description |
|-------|-------------|
| `planning` | Task is being planned |
| `executing` | Steps are being executed |
| `paused` | Plan paused (waiting for user input) |
| `completed` | All steps completed successfully |
| `failed` | One or more steps failed irreversibly |
| `cancelled` | Task cancelled by user |
| `reviewing` | Guardian review in progress |

### Progress Reporting

```typescript
interface ProgressReport {
  planId: string;
  overallProgress: number;  // 0-100
  currentStep?: string;
  completedSteps: number;
  totalSteps: number;
  status: 'planning' | 'executing' | 'paused' | 'completed' | 'failed' | 'cancelled' | 'reviewing';
  estimatedTimeRemainingMs?: number;
  stepResults: Array<{ stepId: string; status: string; result?: any }>;
}
```

---

## 8. Checkpointing

### Checkpoint Points

- After each completed step
- Before user confirmation steps
- Before long-running operations
- At regular intervals for long-running tasks

### Checkpoint Data

```typescript
interface Checkpoint {
  checkpointId: string;
  planId: string;
  stepId: string;
  state: any;  // Serialized execution state
  timestamp: string;
  userId: string;
}
```

### Resume from Checkpoint

```
User Request: "Resume task"
    │
    ▼
[Load Checkpoint] → [Restore State] → [Continue Execution]
```

---

## 9. Long-Running Operations

### Background Execution

Tasks that exceed a configurable threshold (default: 5 minutes) run in background:

```
User Request → Start Background Task → Return Task ID to User
                                    │
                                    ▼
[Task Runs Independently] → [User Can Check Status] → [Task Complete Notification]
```

### Background Task States

| State | Description |
|-------|-------------|
| `queued` | Task waiting for resources |
| `running` | Task actively executing |
| `paused` | Task paused (user or system) |
| `completed` | Task finished successfully |
| `failed` | Task failed |
| `cancelled` | Task cancelled |

---

## 10. Task Cancellation

### Cancellation Points

- After each step completes
- During long-running tool execution (interruptible)
- Between parallel step groups
- Before Guardian review

### Cancellation Flow

```
User Cancels → Mark Plan as Cancelling → Stop New Steps
                                    │
                                    ▼
[Wait for Running Steps] → [Save Checkpoint] → [Mark as Cancelled]
```

---

## 11. Retry Policies

| Policy | Description | Default |
|--------|-------------|---------|
| `fixed` | Fixed delay between retries | 1000ms |
| `exponential` | Exponential backoff | Base 1000ms, multiplier 2x |
| `linear` | Linear backoff | Base 1000ms, increment 1000ms |

Max retries per step: 3  
Max total retries per plan: 10

---

## 12. Timeout Handling

| Timeout Type | Default | Configurable |
|-------------|---------|--------------|
| Step timeout | 30000ms | Yes |
| Tool timeout | 30000ms | Yes |
| Plan timeout | 600000ms | Yes |
| Background task timeout | 3600000ms | Yes |

On timeout: cancel step, mark as failed, report to user.

---

## 13. Final Verification

Before marking a plan as complete:

1. **All steps completed** — every step has status `completed`
2. **Evidence collected** — every tool/skill execution has evidence
3. **Guardian review** — if required, Guardian has approved
4. **Output validation** — final output matches expected schema
5. **User confirmation** — if required, user has approved

Verification result:
- ✅ Plan completed — return result to user
- ❌ Plan failed — return error with evidence
- ⚠️ Plan partially completed — return partial results with warnings

---

## 14. Integration with Existing OPEN-VERSE Assets

| Existing Asset | Integration |
|---------------|-------------|
| `.github/workflows/build-v1-desktop.yml` | Execution engine triggers desktop builds as background tasks |
| `.github/workflows/build-v1-mobile.yml` | Execution engine triggers mobile builds as background tasks |
| `account/auth-core.js` | Execution context includes user auth state for permission checks |
| `account/drive-storage.js` | Long-running operations can store intermediate results to Drive |

---

## 15. Interface Contracts

### Task Planner
```typescript
interface TaskPlanner {
  plan(request: string, context: ExecutionContext): Promise<ExecutionPlan>;
  revise(plan: ExecutionPlan, feedback: string): Promise<ExecutionPlan>;
}
```

### Orchestrator
```typescript
interface Orchestrator {
  execute(plan: ExecutionPlan): Promise<ExecutionResult>;
  pause(planId: string): Promise<void>;
  resume(planId: string): Promise<void>;
  cancel(planId: string): Promise<void>;
  getStatus(planId: string): ProgressReport;
}
```

### Execution Result
```typescript
interface ExecutionResult {
  planId: string;
  status: 'completed' | 'failed' | 'cancelled' | 'partial';
  steps: ExecutionStep[];
  finalOutput: any;
  evidence: ToolEvidence[];
  durationMs: number;
  guardianApproved: boolean;
  userApproved: boolean;
}
```

### Checkpoint Manager
```typescript
interface CheckpointManager {
  save(checkpoint: Checkpoint): Promise<void>;
  load(planId: string): Promise<Checkpoint | undefined>;
  list(planId: string): Checkpoint[];
  delete(checkpointId: string): Promise<void>;
}
```

---

## 16. Next Steps

1. **SECURITY_ARCHITECTURE.md** — Permissions, sandbox, credential isolation
