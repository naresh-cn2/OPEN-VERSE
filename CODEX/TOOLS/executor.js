// CODEX Tool Executor
// Executes tools with sandbox enforcement, permission checking, and evidence collection

const { EventEmitter } = require('events');
const path = require('path');

const SANDBOX_PROFILES = {
  none: {
    allowFileSystem: true,
    fileSystemPaths: [],
    allowNetwork: true,
    networkDomains: [],
    allowTerminal: true,
    allowSubprocess: true,
  },
  file_system: {
    allowFileSystem: true,
    fileSystemPaths: ['workspace'],
    allowNetwork: false,
    networkDomains: [],
    allowTerminal: false,
    allowSubprocess: false,
  },
  terminal: {
    allowFileSystem: true,
    fileSystemPaths: ['workspace'],
    allowNetwork: false,
    networkDomains: [],
    allowTerminal: true,
    allowSubprocess: true,
  },
  browser: {
    allowFileSystem: false,
    fileSystemPaths: [],
    allowNetwork: true,
    networkDomains: ['*'],
    allowTerminal: false,
    allowSubprocess: false,
  },
  network: {
    allowFileSystem: false,
    fileSystemPaths: [],
    allowNetwork: true,
    networkDomains: ['*'],
    allowTerminal: false,
    allowSubprocess: false,
  },
  mcp: {
    allowFileSystem: true,
    fileSystemPaths: ['configured'],
    allowNetwork: true,
    networkDomains: ['mcp-servers'],
    allowTerminal: false,
    allowSubprocess: false,
  },
};

class ToolExecutor extends EventEmitter {
  constructor(options = {}) {
    super();
    this.workspaceRoot = options.workspaceRoot || process.cwd();
    this.registry = options.registry || null;
    this.permissionChecker = options.permissionChecker || null;
    this._activeExecutions = new Map();
    this._executionHistory = [];
    this._maxHistory = options.maxHistory || 1000;
  }

  // Set the tool registry
  setRegistry(registry) {
    this.registry = registry;
  }

  // Set the permission checker
  setPermissionChecker(checker) {
    this.permissionChecker = checker;
  }

  // Execute a tool
  async execute(params) {
    const {
      tool: toolName,
      input = {},
      permissions = [],
      timeoutMs,
      sandbox,
      context,
    } = params;

    const executionId = `exec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const startTime = Date.now();

    // Look up tool definition
    const tool = this.registry ? this.registry.get(toolName) : null;
    if (!tool) {
      throw new Error(`Tool not found: ${toolName}`);
    }

    // Determine effective sandbox and timeout
    const effectiveSandbox = sandbox || tool.sandbox;
    const effectiveTimeout = timeoutMs || tool.timeoutMs;
    const effectivePermissions = permissions || tool.permissions;

    // Check permissions
    if (this.permissionChecker) {
      for (const perm of effectivePermissions) {
        const granted = await this.permissionChecker.checkPermission(
          context.userId || 'system',
          perm,
          { tool: toolName, input }
        );
        if (!granted) {
          throw new Error(`Permission denied: ${perm}`);
        }
      }
    }

    // Validate sandbox
    const sandboxProfile = SANDBOX_PROFILES[effectiveSandbox];
    if (!sandboxProfile) {
      throw new Error(`Unknown sandbox: ${effectiveSandbox}`);
    }

    // Validate input against schema (basic check)
    this._validateInput(tool, input);

    // Create execution record
    const execution = {
      id: executionId,
      tool: toolName,
      input,
      permissions: effectivePermissions,
      sandbox: effectiveSandbox,
      status: 'running',
      startTime: new Date().toISOString(),
      endTime: null,
      durationMs: null,
      output: null,
      error: null,
      evidence: null,
    };

    this._activeExecutions.set(executionId, execution);
    this.emit('tool_execution_started', { executionId, tool: toolName });

    try {
      // Execute the tool handler with timeout
      const toolContext = {
        workspaceRoot: this.workspaceRoot,
        userId: context.userId || 'system',
        sessionId: context.sessionId || 'default',
        sandbox: effectiveSandbox,
      };

      const output = await this._runWithTimeout(
        () => tool.handler(input, toolContext),
        effectiveTimeout
      );

      execution.status = 'completed';
      execution.output = output;
      execution.endTime = new Date().toISOString();
      execution.durationMs = Date.now() - startTime;
      execution.evidence = {
        tool: toolName,
        input,
        output,
        startTime: execution.startTime,
        endTime: execution.endTime,
        durationMs: execution.durationMs,
        status: 'success',
        sandbox: effectiveSandbox,
        permissions: effectivePermissions,
      };

      this._addToHistory(execution);
      this.emit('tool_execution_completed', { executionId, tool: toolName, result: output });

      return {
        status: 'completed',
        output,
        evidence: execution.evidence,
        durationMs: execution.durationMs,
      };
    } catch (error) {
      execution.status = 'failed';
      execution.endTime = new Date().toISOString();
      execution.durationMs = Date.now() - startTime;
      execution.error = error.message;
      execution.evidence = {
        tool: toolName,
        input,
        output: null,
        startTime: execution.startTime,
        endTime: execution.endTime,
        durationMs: execution.durationMs,
        status: 'failed',
        sandbox: effectiveSandbox,
        permissions: effectivePermissions,
        error: error.message,
      };

      this._addToHistory(execution);
      this.emit('tool_execution_failed', { executionId, tool: toolName, error: error.message });

      return {
        status: 'failed',
        error: error.message,
        evidence: execution.evidence,
        durationMs: execution.durationMs,
      };
    } finally {
      this._activeExecutions.delete(executionId);
    }
  }

  // Validate tool input against schema
  _validateInput(tool, input) {
    if (!tool.inputSchema || tool.inputSchema.type !== 'object') {
      return; // No schema validation needed
    }

    const required = tool.inputSchema.required || [];
    for (const field of required) {
      if (input[field] === undefined || input[field] === null) {
        throw new Error(`Missing required field: ${field}`);
      }
    }
  }

  // Run a function with a timeout
  _runWithTimeout(fn, timeoutMs) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Timeout after ${timeoutMs}ms`));
      }, timeoutMs);

      Promise.resolve()
        .then(() => fn())
        .then(resolve)
        .catch(reject)
        .finally(() => clearTimeout(timer));
    });
  }

  // Add execution to history
  _addToHistory(execution) {
    this._executionHistory.push(execution);
    if (this._executionHistory.length > this._maxHistory) {
      this._executionHistory.shift();
    }
  }

  // Get execution history
  getHistory(limit = 50, toolName = null) {
    let history = this._executionHistory;
    if (toolName) {
      history = history.filter(e => e.tool === toolName);
    }
    return history.slice(-limit);
  }

  // Get active executions
  getActive() {
    return Array.from(this._activeExecutions.values());
  }

  // Cancel an active execution
  cancel(executionId) {
    const execution = this._activeExecutions.get(executionId);
    if (execution) {
      execution.status = 'cancelled';
      execution.endTime = new Date().toISOString();
      this._activeExecutions.delete(executionId);
      this.emit('tool_execution_cancelled', { executionId });
      return true;
    }
    return false;
  }

  // Get executor statistics
  getStats() {
    const statusCounts = {};
    for (const e of this._executionHistory) {
      statusCounts[e.status] = (statusCounts[e.status] || 0) + 1;
    }
    return {
      totalExecutions: this._executionHistory.length,
      activeExecutions: this._activeExecutions.size,
      statusCounts,
      toolsRegistered: this.registry ? this.registry.getStats().totalTools : 0,
    };
  }
}

module.exports = { ToolExecutor, SANDBOX_PROFILES };
