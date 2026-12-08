// CODEX Execution Orchestrator
// Plans, orchestrates, and executes tasks using agents, tools, and skills

const { EventEmitter } = require('events');
const { Agent, AGENT_ROLES } = require('../AGENTS/agent');
const { AgentBus, Message, MESSAGE_TYPES } = require('../AGENTS/agent-bus');

const EXECUTION_STATUS = {
  QUEUED: 'queued',
  PLANNING: 'planning',
  EXECUTING: 'executing',
  REVIEWING: 'reviewing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  PAUSED: 'paused',
};

class ExecutionOrchestrator extends EventEmitter {
  constructor(options = {}) {
    super();
    this.repoPath = options.repoPath || process.cwd();
    this.config = options.config || null;
    this.context = options.context || null;
    this.intentDetector = options.intentDetector || null;
    this.agentBus = options.agentBus || new AgentBus();
    this.toolExecutor = options.toolExecutor || null;
    this.skillExecutor = options.skillExecutor || null;
    this.guardianReviewer = options.guardianReviewer || null;

    // Execution state
    this.executions = new Map(); // planId -> ExecutionRecord
    this.mainAgent = null;
    this.isRunning = false;

    // Initialize main agent
    this._initializeMainAgent();
  }

  _initializeMainAgent() {
    this.mainAgent = new Agent({
      id: 'main-agent',
      role: AGENT_ROLES.MAIN,
      repoPath: this.repoPath,
      config: this.config,
      context: this.context,
      intentDetector: this.intentDetector,
      executeTool: this.toolExecutor ? (params) => this.toolExecutor.execute(params) : null,
      executeSkill: this.skillExecutor ? (params) => this.skillExecutor.execute(params) : null,
    });

    // Subscribe main agent to bus messages
    this.agentBus.subscribe('main-agent', [
      MESSAGE_TYPES.TASK_COMPLETE,
      MESSAGE_TYPES.TASK_FAILED,
      MESSAGE_TYPES.GUARDIAN_REVIEW_RESPONSE,
    ]);

    // Handle bus messages for main agent
    this.agentBus.on('message_for_agent', ({ agentId, message }) => {
      if (agentId === 'main-agent') {
        this._handleBusMessage(message);
      }
    });
  }

  async start() {
    if (this.isRunning) return;
    await this.mainAgent.initialize();
    this.agentBus.start();
    this.isRunning = true;
    this.emit('started');
  }

  async stop() {
    if (!this.isRunning) return;
    if (this.mainAgent) {
      await this.mainAgent.shutdown();
    }
    this.agentBus.stop();
    this.isRunning = false;
    this.emit('stopped');
  }

  // Process a user request through the full pipeline
  async execute(request, options = {}) {
    if (!this.isRunning) {
      await this.start();
    }

    const executionId = `exec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const record = {
      id: executionId,
      request,
      status: EXECUTION_STATUS.QUEUED,
      options,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      plan: null,
      result: null,
      error: null,
      steps: [],
      guardianApproved: false,
      userApproved: false,
    };

    this.executions.set(executionId, record);
    this.emit('execution_started', record);

    try {
      record.status = EXECUTION_STATUS.PLANNING;
      record.updatedAt = new Date().toISOString();
      this.emit('execution_planning', record);

      // Process through main agent
      const result = await this.mainAgent.processRequest(request, {
        ...options,
        executionId,
      });

      record.status = EXECUTION_STATUS.COMPLETED;
      record.updatedAt = new Date().toISOString();
      record.plan = result.plan || null;
      record.result = result.response;
      record.steps = result.steps || [];
      record.guardianApproved = result.guardianApproved || false;
      record.userApproved = result.userApproved || false;

      this.emit('execution_completed', record);
      return {
        executionId,
        status: record.status,
        result: record.result,
        plan: record.plan,
        steps: record.steps,
        guardianApproved: record.guardianApproved,
      };
    } catch (error) {
      record.status = EXECUTION_STATUS.FAILED;
      record.updatedAt = new Date().toISOString();
      record.error = error.message;
      this.emit('execution_failed', record);
      throw error;
    }
  }

  // Pause an execution
  async pause(executionId) {
    const record = this.executions.get(executionId);
    if (!record) throw new Error(`Execution ${executionId} not found`);
    if (record.status !== EXECUTION_STATUS.EXECUTING) {
      throw new Error(`Cannot pause execution in status: ${record.status}`);
    }
    record.status = EXECUTION_STATUS.PAUSED;
    record.updatedAt = new Date().toISOString();
    this.emit('execution_paused', record);
  }

  // Resume a paused execution
  async resume(executionId) {
    const record = this.executions.get(executionId);
    if (!record) throw new Error(`Execution ${executionId} not found`);
    if (record.status !== EXECUTION_STATUS.PAUSED) {
      throw new Error(`Cannot resume execution in status: ${record.status}`);
    }
    record.status = EXECUTION_STATUS.EXECUTING;
    record.updatedAt = new Date().toISOString();
    this.emit('execution_resumed', record);
  }

  // Cancel an execution
  async cancel(executionId, reason = 'User cancelled') {
    const record = this.executions.get(executionId);
    if (!record) throw new Error(`Execution ${executionId} not found`);
    if (record.status === EXECUTION_STATUS.COMPLETED || record.status === EXECUTION_STATUS.FAILED) {
      throw new Error(`Cannot cancel execution in status: ${record.status}`);
    }
    record.status = EXECUTION_STATUS.CANCELLED;
    record.updatedAt = new Date().toISOString();
    record.cancelReason = reason;
    this.emit('execution_cancelled', record);
  }

  // Get execution status
  getStatus(executionId) {
    const record = this.executions.get(executionId);
    if (!record) return null;
    return {
      id: record.id,
      status: record.status,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      hasPlan: !!record.plan,
      hasResult: !!record.result,
      stepCount: record.steps ? record.steps.length : 0,
      guardianApproved: record.guardianApproved,
      error: record.error,
    };
  }

  // List all executions
  listExecutions(limit = 50) {
    return Array.from(this.executions.values())
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit)
      .map(r => this.getStatus(r.id));
  }

  // Get execution result
  getResult(executionId) {
    const record = this.executions.get(executionId);
    if (!record) return null;
    return {
      id: record.id,
      status: record.status,
      result: record.result,
      plan: record.plan,
      steps: record.steps,
      guardianApproved: record.guardianApproved,
      userApproved: record.userApproved,
      error: record.error,
    };
  }

  // Handle bus messages
  _handleBusMessage(message) {
    switch (message.type) {
      case MESSAGE_TYPES.TASK_COMPLETE:
        this.emit('task_complete', { executionId: message.payload.executionId, result: message.payload.result });
        break;
      case MESSAGE_TYPES.TASK_FAILED:
        this.emit('task_failed', { executionId: message.payload.executionId, error: message.payload.error });
        break;
      case MESSAGE_TYPES.GUARDIAN_REVIEW_RESPONSE:
        this.emit('guardian_review_response', message.payload);
        break;
    }
  }

  // Register a Guardian reviewer
  setGuardianReviewer(reviewer) {
    this.guardianReviewer = reviewer;
    this.mainAgent.guardianEnabled = true;
  }

  // Get orchestrator statistics
  getStats() {
    const statusCounts = {};
    for (const record of this.executions.values()) {
      statusCounts[record.status] = (statusCounts[record.status] || 0) + 1;
    }
    return {
      totalExecutions: this.executions.size,
      statusCounts,
      isRunning: this.isRunning,
      mainAgent: this.mainAgent ? this.mainAgent.getStatus() : null,
      busStats: this.agentBus.getStats(),
    };
  }
}

module.exports = { ExecutionOrchestrator, EXECUTION_STATUS };
