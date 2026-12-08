// CODEX Agent System - Base Agent Class
// Implements the core agent with intent detection, context management,
// tool/skill selection, planning, and execution coordination.

const { EventEmitter } = require('events');
const { CodexConfig } = require('../CORE/config');
const { IntentDetector, INTENT_CATEGORIES } = require('../CORE/intent');
const { ContextManager } = require('../CORE/context');

const AGENT_STATES = {
  IDLE: 'idle',
  THINKING: 'thinking',
  PLANNING: 'planning',
  EXECUTING: 'executing',
  REVIEWING: 'reviewing',
  WAITING: 'waiting',
  COMPLETED: 'completed',
  ERROR: 'error',
};

const AGENT_ROLES = {
  MAIN: 'main',
  CODE_REVIEWER: 'code_reviewer',
  TEST_RUNNER: 'test_runner',
  RESEARCHER: 'researcher',
  BUILDER: 'builder',
  DEPLOYER: 'deployer',
  GUARDIAN: 'guardian',
};

const AGENT_PERSONALITIES = {
  BALANCED: 'balanced',
  FAST: 'fast',
  THOROUGH: 'thorough',
  AUTONOMOUS: 'autonomous',
};

class Agent extends EventEmitter {
  constructor(options = {}) {
    super();
    this.id = options.id || `agent-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.role = options.role || AGENT_ROLES.MAIN;
    this.personality = options.personality || AGENT_PERSONALITIES.BALANCED;
    this.repoPath = options.repoPath || process.cwd();
    this.config = options.config || new CodexConfig({ repoPath: this.repoPath });
    this.context = options.context || new ContextManager({ repoPath: this.repoPath });
    this.intentDetector = options.intentDetector || new IntentDetector();
    
    // Agent state
    this.state = AGENT_STATES.IDLE;
    this.currentTask = null;
    this.availableTools = options.availableTools || [];
    this.availableSkills = options.availableSkills || [];
    this.subagents = new Map();
    this.messageHistory = [];
    this.decisions = [];
    this.evidence = [];
    
    // Capabilities
    this.guardianEnabled = this.config.get('agents.guardianEnabled', true);
    this.maxSubagents = this.config.get('agents.maxSubagents', 5);
    this.autoDelegate = this.config.get('agents.autoDelegate', false);
    this.permissionChecker = options.permissionChecker || null;
    
    // Callback for external tool/skill execution
    this.executeTool = options.executeTool || null;
    this.executeSkill = options.executeSkill || null;
    
    this._initialized = false;
  }

  async initialize() {
    if (this._initialized) return;
    await this.config.load();
    await this.context.load();
    this._initialized = true;
    this.emit('initialized', { agentId: this.id, role: this.role });
  }

  // Process a user request end-to-end
  async processRequest(request, options = {}) {
    await this.initialize();
    
    this._setState(AGENT_STATES.THINKING);
    
    // 1. Detect intent
    const intent = this.intentDetector.detect(request);
    this.emit('intent_detected', { agentId: this.id, intent });

    // 2. Retrieve relevant context
    const context = await this._retrieveContext(request, intent);
    this.emit('context_retrieved', { agentId: this.id, contextSize: context.length });

    // 3. Decide approach based on intent
    if (intent.needsPlanning) {
      return await this._handleComplexRequest(request, intent, context, options);
    } else {
      return await this._handleSimpleRequest(request, intent, context, options);
    }
  }

  // Handle simple requests (explain, research - single step)
  async _handleSimpleRequest(request, intent, context, options) {
    this._setState(AGENT_STATES.EXECUTING);
    
    const result = {
      agentId: this.id,
      intent,
      context,
      response: null,
      evidence: [],
      actions: [],
      requiresFollowup: false,
    };

    // Store conversation in context
    await this.context.set(
      `conv-${Date.now()}`,
      'conversation',
      { user: request, agent: this.role, timestamp: new Date().toISOString() },
      { intent: intent.category }
    );

    // If we have an executeTool callback, use it for execution-type requests
    if (intent.category === INTENT_CATEGORIES.EXECUTE && this.executeTool) {
      const toolResult = await this.executeTool({
        tool: 'terminal.exec',
        input: { command: request },
        permissions: options.permissions || [],
      });
      result.actions.push({ type: 'tool_execution', tool: 'terminal.exec', result: toolResult });
      result.evidence.push(toolResult.evidence || {});
    }

    // Generate response
    result.response = await this._generateResponse(request, intent, context, result.actions);
    
    this._setState(AGENT_STATES.COMPLETED);
    this.emit('request_completed', { agentId: this.id, result });
    return result;
  }

  // Handle complex requests (modify, write, execute, multi_step)
  async _handleComplexRequest(request, intent, context, options) {
    this._setState(AGENT_STATES.PLANNING);

    // Create execution plan
    const plan = await this._createPlan(request, intent, context, options);
    this.emit('plan_created', { agentId: this.id, plan });

    // Check if Guardian review is needed
    if (intent.needsGuardian && this.guardianEnabled) {
      this._setState(AGENT_STATES.REVIEWING);
      const guardianDecision = await this._requestGuardianReview(plan);
      if (!guardianDecision.approved) {
        this._setState(AGENT_STATES.ERROR);
        return {
          agentId: this.id,
          intent,
          plan,
          response: `Guardian review rejected: ${guardianDecision.reason}`,
          evidence: [],
          actions: [],
          guardianVetoed: true,
        };
      }
    }

    // Execute the plan
    this._setState(AGENT_STATES.EXECUTING);
    const executionResult = await this._executePlan(plan, options);
    
    this._setState(AGENT_STATES.COMPLETED);
    
    const result = {
      agentId: this.id,
      intent,
      plan,
      ...executionResult,
    };

    this.emit('request_completed', { agentId: this.id, result });
    return result;
  }

  // Create an execution plan from intent
  async _createPlan(request, intent, context, options) {
    const steps = [];
    const stepId = () => `step-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`;

    // Determine steps based on intent category
    switch (intent.category) {
      case INTENT_CATEGORIES.MODIFY:
        steps.push({
          stepId: stepId(),
          description: 'Read and analyze existing code',
          type: 'tool',
          toolName: 'file.read',
          toolInput: { path: '.', recursive: true },
          dependsOn: [],
          timeoutMs: 30000,
          retries: 3,
          requiredPermissions: ['file_system.read'],
          guardianReview: false,
        });
        steps.push({
          stepId: stepId(),
          description: 'Identify changes needed',
          type: 'agent',
          agentRole: 'code_reviewer',
          dependsOn: [steps[steps.length - 1].stepId],
          timeoutMs: 60000,
          retries: 2,
          requiredPermissions: [],
          guardianReview: false,
        });
        steps.push({
          stepId: stepId(),
          description: 'Apply code changes',
          type: 'tool',
          toolName: 'file.edit',
          dependsOn: [steps[steps.length - 1].stepId],
          timeoutMs: 30000,
          retries: 3,
          requiredPermissions: ['file_system.write'],
          guardianReview: true,
        });
        break;

      case INTENT_CATEGORIES.WRITE:
        steps.push({
          stepId: stepId(),
          description: 'Plan file structure',
          type: 'agent',
          agentRole: 'builder',
          dependsOn: [],
          timeoutMs: 30000,
          retries: 2,
          requiredPermissions: [],
          guardianReview: false,
        });
        steps.push({
          stepId: stepId(),
          description: 'Create files',
          type: 'tool',
          toolName: 'file.create',
          dependsOn: [steps[steps.length - 1].stepId],
          timeoutMs: 30000,
          retries: 3,
          requiredPermissions: ['file_system.write'],
          guardianReview: true,
        });
        break;

      case INTENT_CATEGORIES.EXECUTE:
        steps.push({
          stepId: stepId(),
          description: 'Execute command',
          type: 'tool',
          toolName: 'terminal.exec',
          toolInput: { command: request },
          dependsOn: [],
          timeoutMs: 60000,
          retries: 2,
          requiredPermissions: ['terminal.exec'],
          guardianReview: true,
        });
        break;

      case INTENT_CATEGORIES.MULTI_STEP:
        // Delegate to subagents for complex multi-step tasks
        steps.push({
          stepId: stepId(),
          description: 'Decompose task and delegate to subagents',
          type: 'agent',
          agentRole: 'main',
          dependsOn: [],
          timeoutMs: 60000,
          retries: 2,
          requiredPermissions: [],
          guardianReview: false,
        });
        break;

      default:
        steps.push({
          stepId: stepId(),
          description: 'Process request',
          type: 'agent',
          agentRole: this.role,
          dependsOn: [],
          timeoutMs: 30000,
          retries: 2,
          requiredPermissions: [],
          guardianReview: false,
        });
    }

    return {
      planId: `plan-${Date.now()}`,
      userRequest: request,
      intent: intent.category,
      steps,
      estimatedDurationMs: steps.reduce((sum, s) => sum + s.timeoutMs, 0),
      complexity: steps.length > 3 ? 'high' : steps.length > 1 ? 'medium' : 'low',
      requiresConfirmation: intent.needsGuardian,
      createdAt: new Date().toISOString(),
    };
  }

  // Execute a plan step by step
  async _executePlan(plan, options) {
    const results = [];
    const completedSteps = new Set();
    const stepResults = new Map();

    // Execute steps respecting dependencies
    let remainingSteps = [...plan.steps];
    let maxIterations = plan.steps.length * 2 + 5;
    let iteration = 0;

    while (remainingSteps.length > 0 && iteration < maxIterations) {
      iteration++;
      const readySteps = remainingSteps.filter(s =>
        s.dependsOn.every(depId => completedSteps.has(depId))
      );

      if (readySteps.length === 0) {
        // Circular dependency or unresolved dependency
        break;
      }

      // Execute ready steps (can parallelize steps without dependencies on each other)
      const stepPromises = readySteps.map(step => this._executeStep(step, stepResults, options));
      const stepOutcomes = await Promise.all(stepPromises);

      for (const outcome of stepOutcomes) {
        completedSteps.add(outcome.stepId);
        stepResults.set(outcome.stepId, outcome);
        results.push(outcome);

        if (outcome.status === 'failed' && !outcome.step.guardianReview) {
          // Non-critical failure, continue
          this.emit('step_failed', { agentId: this.id, step: outcome.step, error: outcome.error });
        }
      }

      // Remove completed steps
      remainingSteps = remainingSteps.filter(s => !completedSteps.has(s.stepId));
    }

    const allCompleted = completedSteps.size === plan.steps.length;

    return {
      status: allCompleted ? 'completed' : 'partial',
      steps: results,
      stepResults: Object.fromEntries(stepResults),
      allCompleted,
      iterations: iteration,
    };
  }

  // Execute a single step
  async _executeStep(step, stepResults, options) {
    const startTime = Date.now();
    try {
      this.emit('step_started', { agentId: this.id, step });

      let result;
      if (step.type === 'tool' && this.executeTool) {
        result = await this.executeTool({
          tool: step.toolName,
          input: step.toolInput || {},
          permissions: step.requiredPermissions || [],
          timeoutMs: step.timeoutMs,
          context: {
            userId: 'system',
            sessionId: this.id,
            workspaceRoot: this.repoPath,
            sandbox: step.sandbox || 'file_system',
          },
        });
      } else if (step.type === 'agent') {
        result = await this._delegateToSubagent(step, options);
      } else if (step.type === 'skill' && this.executeSkill) {
        result = await this.executeSkill({
          skillId: step.skillId,
          input: step.toolInput || {},
          permissions: step.requiredPermissions || [],
        });
      } else {
        result = { status: 'skipped', reason: `Unknown step type: ${step.type}` };
      }

      const duration = Date.now() - startTime;
      this.emit('step_completed', { agentId: this.id, step, result, duration });

      return {
        stepId: step.stepId,
        step,
        status: result.status || 'completed',
        result,
        durationMs: duration,
        evidence: result.evidence || {},
        error: result.error || null,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      this.emit('step_error', { agentId: this.id, step, error: error.message });

      return {
        stepId: step.stepId,
        step,
        status: 'failed',
        result: null,
        durationMs: duration,
        evidence: {},
        error: error.message,
      };
    }
  }

  // Delegate work to a subagent
  async _delegateToSubagent(step, options) {
    if (this.subagents.size >= this.maxSubagents) {
      throw new Error(`Maximum subagents (${this.maxSubagents}) reached`);
    }

    const subagentId = `subagent-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    
    // Create a lightweight subagent
    const subagent = new Agent({
      id: subagentId,
      role: step.agentRole || AGENT_ROLES.MAIN,
      personality: this.personality,
      repoPath: this.repoPath,
      config: this.config,
      context: this.context,
      intentDetector: this.intentDetector,
      permissionChecker: this.permissionChecker,
      executeTool: this.executeTool,
      executeSkill: this.executeSkill,
    });
    await subagent.initialize();

    this.subagents.set(subagentId, subagent);

    const result = await subagent.processRequest(
      `Execute step: ${step.description}`,
      { parentAgentId: this.id, step, ...options }
    );

    // Clean up subagent after completion
    this.subagents.delete(subagentId);

    return {
      status: result.status || 'completed',
      result: result.response,
      evidence: result.evidence || [],
      actions: result.actions || [],
    };
  }

  // Request Guardian review
  async _requestGuardianReview(plan) {
    // Emit event for external Guardian to review
    this.emit('guardian_review_requested', { agentId: this.id, plan });

    // For now, auto-approve if guardian is not strictly enforced
    // In production, this would wait for an external Guardian decision
    if (!this.guardianEnabled) {
      return { approved: true, reason: 'Guardian disabled' };
    }

    // Check if any step requires destructive operations
    const destructiveSteps = plan.steps.filter(s =>
      s.requiredPermissions.includes('file_system.write') ||
      s.requiredPermissions.includes('terminal.exec') ||
      s.guardianReview
    );

    if (destructiveSteps.length > 0) {
      // Check if all required permissions are already granted
      const permissionChecks = destructiveSteps.flatMap(s => s.requiredPermissions);
      const uniquePermissions = [...new Set(permissionChecks)];
      const results = await Promise.all(
        uniquePermissions.map(p => this.permissionChecker.checkPermission('system', p))
      );
      const allGranted = results.every(r => r === true);

      if (allGranted) {
        return { approved: true, reason: 'All required permissions already granted' };
      }

      // Require explicit approval - return pending
      return {
        approved: false,
        reason: 'Guardian review required for destructive operations',
        pending: true,
        stepsRequiringReview: destructiveSteps.map(s => s.stepId),
      };
    }

    return { approved: true, reason: 'No destructive operations detected' };
  }

  // Retrieve relevant context for a request
  async _retrieveContext(request, intent) {
    const context = [];
    
    // Search conversation history
    const conversations = await this.context.getByType('conversation');
    context.push(...conversations.slice(0, 5).map(c => ({
      type: 'conversation',
      content: c.content,
      metadata: c.metadata,
    })));

    // Search for relevant decisions
    const decisions = await this.context.getByType('decision');
    context.push(...decisions.slice(0, 3).map(d => ({
      type: 'decision',
      content: d.content,
      metadata: d.metadata,
    })));

    // Search for relevant evidence
    const evidence = await this.context.search(request, 'evidence', 5);
    context.push(...evidence.map(e => ({
      type: 'evidence',
      content: e.content,
      metadata: e.metadata,
    })));

    return context;
  }

  // Generate a response based on intent, context, and actions
  async _generateResponse(request, intent, context, actions) {
    const parts = [];

    // Acknowledge the request
    parts.push(`I've processed your request: "${request}"`);
    parts.push(`Detected intent: ${intent.category} (confidence: ${(intent.confidence * 100).toFixed(0)}%)`);

    // Summarize actions taken
    if (actions.length > 0) {
      parts.push('\nActions taken:');
      for (const action of actions) {
        parts.push(`- ${action.type}: ${action.tool || action.skillId || 'N/A'}`);
      }
    }

    // Summarize context used
    if (context.length > 0) {
      parts.push(`\nContext used: ${context.length} items from previous conversations and decisions.`);
    }

    // Next steps
    if (intent.needsPlanning) {
      parts.push('\nThis request required planning and execution. Check the plan details above.');
    }

    return parts.join('\n');
  }

  // Record a decision
  async recordDecision(decisionId, description, rationale, options = {}) {
    await this.context.set(
      decisionId,
      'decision',
      { description, rationale, timestamp: new Date().toISOString(), ...options },
      { agentId: this.id, role: this.role }
    );
    this.decisions.push({ id: decisionId, description, rationale, timestamp: new Date().toISOString() });
    this.emit('decision_recorded', { agentId: this.id, decisionId });
  }

  // Record evidence
  async recordEvidence(evidenceId, source, content, url = null) {
    await this.context.set(
      evidenceId,
      'evidence',
      { source, content, url, timestamp: new Date().toISOString() },
      { agentId: this.id }
    );
    this.evidence.push({ id: evidenceId, source, content, url, timestamp: new Date().toISOString() });
    this.emit('evidence_recorded', { agentId: this.id, evidenceId });
  }

  // Set agent state
  _setState(state) {
    this.state = state;
    this.emit('state_changed', { agentId: this.id, state });
  }

  // Get agent status
  getStatus() {
    return {
      id: this.id,
      role: this.role,
      personality: this.personality,
      state: this.state,
      currentTask: this.currentTask,
      availableTools: this.availableTools,
      availableSkills: this.availableSkills,
      subagentCount: this.subagents.size,
      decisionCount: this.decisions.length,
      evidenceCount: this.evidence.length,
      guardianEnabled: this.guardianEnabled,
    };
  }

  // Shutdown agent
  async shutdown() {
    this._setState(AGENT_STATES.IDLE);
    for (const [id, subagent] of this.subagents) {
      await subagent.shutdown();
    }
    this.subagents.clear();
    this.emit('shutdown', { agentId: this.id });
    this.removeAllListeners();
  }
}

module.exports = { Agent, AGENT_STATES, AGENT_ROLES, AGENT_PERSONALITIES };
