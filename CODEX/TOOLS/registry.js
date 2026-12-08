// CODEX Tool System - Tool Registry
// Registers, discovers, and manages tool execution

const { EventEmitter } = require('events');

const TOOL_CATEGORIES = {
  FILE: 'file',
  DIRECTORY: 'directory',
  SEARCH: 'search',
  TERMINAL: 'terminal',
  LANGUAGE: 'language',
  VERSION_CONTROL: 'version_control',
  BROWSER: 'browser',
  COMPUTER_USE: 'computer_use',
  BUILD: 'build',
  INTEGRATION: 'integration',
};

class ToolRegistry extends EventEmitter {
  constructor(options = {}) {
    super();
    this._tools = new Map();
    this._categories = new Map();
    this._schemas = new Map();
  }

  // Register a tool
  register(toolDefinition) {
    const tool = {
      name: toolDefinition.name,
      version: toolDefinition.version || '1.0.0',
      category: toolDefinition.category || TOOL_CATEGORIES.FILE,
      description: toolDefinition.description || '',
      inputSchema: toolDefinition.inputSchema || { type: 'object', properties: {}, required: [] },
      outputSchema: toolDefinition.outputSchema || { type: 'object', properties: {}, required: [] },
      permissions: toolDefinition.permissions || [],
      sandbox: toolDefinition.sandbox || 'none',
      timeoutMs: toolDefinition.timeoutMs || 30000,
      retries: toolDefinition.retries || 3,
      destructive: toolDefinition.destructive || false,
      evidence: toolDefinition.evidence !== false,
      handler: toolDefinition.handler,
      metadata: toolDefinition.metadata || {},
      registeredAt: new Date().toISOString(),
    };

    if (!tool.handler || typeof tool.handler !== 'function') {
      throw new Error(`Tool ${tool.name} must have a handler function`);
    }

    this._tools.set(tool.name, tool);

    // Index by category
    if (!this._categories.has(tool.category)) {
      this._categories.set(tool.category, new Set());
    }
    this._categories.get(tool.category).add(tool.name);

    // Store schema
    this._schemas.set(tool.name, {
      input: tool.inputSchema,
      output: tool.outputSchema,
    });

    this.emit('tool_registered', tool);
    return tool;
  }

  // Unregister a tool
  unregister(toolName) {
    const tool = this._tools.get(toolName);
    if (!tool) return false;

    this._tools.delete(toolName);
    const categorySet = this._categories.get(tool.category);
    if (categorySet) {
      categorySet.delete(toolName);
      if (categorySet.size === 0) {
        this._categories.delete(tool.category);
      }
    }
    this._schemas.delete(toolName);
    this.emit('tool_unregistered', toolName);
    return true;
  }

  // Get a tool by name
  get(toolName) {
    return this._tools.get(toolName);
  }

  // List all tools
  list() {
    return Array.from(this._tools.values());
  }

  // List tools by category
  listByCategory(category) {
    const names = this._categories.get(category) || new Set();
    return Array.from(names).map(name => this._tools.get(name));
  }

  // List tools by required permission
  listByPermission(permission) {
    return Array.from(this._tools.values()).filter(t =>
      t.permissions.includes(permission)
    );
  }

  // Get tool schema
  getSchema(toolName) {
    return this._schemas.get(toolName);
  }

  // Check if a tool exists
  has(toolName) {
    return this._tools.has(toolName);
  }

  // Get registry statistics
  getStats() {
    const categoryCounts = {};
    for (const [category, names] of this._categories) {
      categoryCounts[category] = names.size;
    }
    return {
      totalTools: this._tools.size,
      categoryCounts,
      categories: Array.from(this._categories.keys()),
    };
  }
}

module.exports = { ToolRegistry, TOOL_CATEGORIES };
