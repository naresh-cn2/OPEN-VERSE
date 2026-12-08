// CODEX - Main Entry Point
// Ties together all core systems: config, context, intent, agents, tools, execution, security

const { CodexConfig } = require('./CORE/config');
const { ContextManager } = require('./CORE/context');
const { IntentDetector } = require('./CORE/intent');
const { AgentBus, Message, MESSAGE_TYPES } = require('./AGENTS/agent-bus');
const { Agent, AGENT_ROLES } = require('./AGENTS/agent');
const { ExecutionOrchestrator, EXECUTION_STATUS } = require('./EXECUTION/orchestrator');
const { ToolRegistry, TOOL_CATEGORIES } = require('./TOOLS/registry');
const { ToolExecutor, SANDBOX_PROFILES } = require('./TOOLS/executor');
const { FILE_TOOLS } = require('./TOOLS/file-tools');
const { TERMINAL_TOOLS } = require('./TOOLS/terminal-tools');
const { PermissionChecker, DEFAULT_PERMISSIONS } = require('./SECURITY/permission-checker');

class Codex {
  constructor(options = {}) {
    this.repoPath = options.repoPath || process.cwd();
    this.userId = options.userId || 'system';

    // Initialize core components
    this.config = new CodexConfig({ repoPath: this.repoPath });
    this.context = new ContextManager({ repoPath: this.repoPath });
    this.intentDetector = new IntentDetector();
    this.agentBus = new AgentBus();

    // Initialize security
    this.permissionChecker = new PermissionChecker({
      repoPath: this.repoPath,
      context: this.context,
      autoGrant: options.autoGrant || false,
    });

    // Initialize tools
    this.toolRegistry = new ToolRegistry();
    this._registerDefaultTools();

    // Initialize tool executor
    this.toolExecutor = new ToolExecutor({
      workspaceRoot: this.repoPath,
      registry: this.toolRegistry,
      permissionChecker: this.permissionChecker,
    });

    // Initialize execution orchestrator
    this.orchestrator = new ExecutionOrchestrator({
      repoPath: this.repoPath,
      config: this.config,
      context: this.context,
      intentDetector: this.intentDetector,
      agentBus: this.agentBus,
      toolExecutor: this.toolExecutor,
      skillExecutor: null, // Skills not yet implemented in Phase 4 P0
      guardianReviewer: null, // Guardian not yet implemented in Phase 4 P0
    });

    this._initialized = false;
  }

  // Register default built-in tools
  _registerDefaultTools() {
    for (const tool of FILE_TOOLS) {
      this.toolRegistry.register(tool);
    }
    for (const tool of TERMINAL_TOOLS) {
      this.toolRegistry.register(tool);
    }
  }

  // Initialize all systems
  async initialize() {
    if (this._initialized) return;

    await this.config.load();
    await this.context.load();
    await this.permissionChecker.initialize();
    await this.orchestrator.start();

    this._initialized = true;
    this.emit('initialized', {
      version: '1.0.0',
      tools: this.toolRegistry.getStats().totalTools,
    });
  }

  // Process a user request through the full CODEX pipeline
  async process(request, options = {}) {
    if (!this._initialized) {
      await this.initialize();
    }

    return await this.orchestrator.execute(request, {
      userId: this.userId,
      ...options,
    });
  }

  // Grant a permission to the user
  async grantPermission(permission, reason = 'User granted') {
    return await this.permissionChecker.grantPermission(this.userId, permission, 'user', reason);
  }

  // Check if user has a permission
  async hasPermission(permission) {
    return await this.permissionChecker.checkPermission(this.userId, permission);
  }

  // Request a permission
  async requestPermission(permission, reason) {
    return await this.permissionChecker.requestPermission(this.userId, permission, reason);
  }

  // Get system status
  getStatus() {
    return {
      initialized: this._initialized,
      version: '1.0.0',
      userId: this.userId,
      repoPath: this.repoPath,
      config: this.config.all(),
      tools: this.toolRegistry.getStats(),
      execution: this.orchestrator.getStats(),
      permissions: this.permissionChecker.getStats(),
    };
  }

  // List all available tools
  listTools() {
    return this.toolRegistry.list().map(t => ({
      name: t.name,
      version: t.version,
      category: t.category,
      description: t.description,
      permissions: t.permissions,
      sandbox: t.sandbox,
    }));
  }

  // Shutdown all systems
  async shutdown() {
    await this.orchestrator.stop();
    await this.context.save();
    await this.config.save();
    this._initialized = false;
  }
}

// Make it EventEmitter-compatible
const { EventEmitter } = require('events');
Object.assign(Codex.prototype, EventEmitter.prototype);

module.exports = { Codex, AgentBus, Message, MESSAGE_TYPES, Agent, AGENT_ROLES, ExecutionOrchestrator, EXECUTION_STATUS, ToolRegistry, TOOL_CATEGORIES, ToolExecutor, SANDBOX_PROFILES, PermissionChecker, DEFAULT_PERMISSIONS };
