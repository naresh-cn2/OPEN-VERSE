// CODEX Core Configuration System
// Follows Codex CLI pattern (~95 config keys + feature flags)
// Config scopes: User > Repo > System > Admin (highest priority wins)

const fs = require('fs');
const path = require('path');

// Default configuration
const DEFAULT_CONFIG = {
  version: '1.0.0',
  model: 'gpt-5.4',
  reasoningEffort: 'high',
  fastMode: false,
  
  // Agent settings
  agents: {
    defaultPersonality: 'balanced',
    maxSubagents: 5,
    subagentTimeoutMs: 300000,
    guardianEnabled: true,
    autoDelegate: false,
  },
  
  // Tool settings
  tools: {
    defaultTimeoutMs: 30000,
    maxRetries: 3,
    sandboxDefault: 'file_system',
  },
  
  // Skill settings
  skills: {
    discoveryScopes: ['user', 'repo', 'system', 'admin'],
    autoSelect: true,
    minSelectionScore: 0.6,
  },
  
  // MCP settings
  mcp: {
    enabled: true,
    transports: ['stdio', 'streamable-http'],
    defaultTimeoutMs: 10000,
  },
  
  // Execution settings
  execution: {
    maxParallelSteps: 5,
    planTimeoutMs: 600000,
    backgroundTaskTimeoutMs: 3600000,
    checkpointIntervalMs: 60000,
  },
  
  // Memory settings
  memory: {
    retentionDays: 90,
    maxContextItems: 1000,
    compressionEnabled: true,
  },
  
  // Security settings
  security: {
    guardianEnabled: true,
    auditLogging: true,
    sandboxDefault: 'file_system',
    rateLimiting: {
      toolExecutionsPerMinute: 60,
      apiCallsPerMinute: 100,
      authAttemptsPerMinute: 10,
    },
  },
  
  // Feature flags
  featureFlags: {
    autonomousExecution: false,
    multiAgentCoordination: true,
    skillComposition: true,
    backgroundExecution: true,
    checkpointResume: true,
  },
};

class CodexConfig {
  constructor(options = {}) {
    this.repoPath = options.repoPath || process.cwd();
    this.configPath = options.configPath || path.join(this.repoPath, 'CODEX', 'config.json');
    this.userConfigPath = options.userConfigPath || path.join(require('os').homedir(), '.codex', 'config.json');
    this._config = null;
    this._scopes = new Map();
  }

  // Load configuration from all scopes (Admin > System > Repo > User)
  async load() {
    this._scopes.clear();

    // Load in priority order (lowest first, highest last overrides)
    const scopeLoadOrder = [
      { name: 'user', path: this.userConfigPath },
      { name: 'repo', path: this.configPath },
      { name: 'system', path: '/usr/local/share/codex/config.json' },
      { name: 'admin', path: process.env.CODEX_ADMIN_CONFIG },
    ];

    for (const scope of scopeLoadOrder) {
      if (scope.path && fs.existsSync(scope.path)) {
        try {
          const data = JSON.parse(fs.readFileSync(scope.path, 'utf-8'));
          this._scopes.set(scope.name, data);
        } catch (e) {
          // Skip invalid config files
        }
      }
    }

    // Merge all scopes (highest priority wins)
    this._config = { ...DEFAULT_CONFIG };
    for (const [name, data] of this._scopes) {
      this._config = this._deepMerge(this._config, data);
    }

    return this._config;
  }

  // Get a config value by dot-notation path
  get(path, defaultValue = undefined) {
    if (!this._config) {
      return defaultValue;
    }
    const parts = path.split('.');
    let current = this._config;
    for (const part of parts) {
      if (current === null || current === undefined || typeof current !== 'object') {
        return defaultValue;
      }
      current = current[part];
    }
    return current !== undefined ? current : defaultValue;
  }

  // Set a config value
  set(path, value) {
    if (!this._config) {
      this._config = { ...DEFAULT_CONFIG };
    }
    const parts = path.split('.');
    let current = this._config;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!current[parts[i]]) {
        current[parts[i]] = {};
      }
      current = current[parts[i]];
    }
    current[parts[parts.length - 1]] = value;
    return this;
  }

  // Get all config
  all() {
    return this._config || { ...DEFAULT_CONFIG };
  }

  // Save config to repo scope
  async save() {
    const dir = path.dirname(this.configPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.configPath, JSON.stringify(this._config, null, 2));
    return this;
  }

  // Deep merge two objects
  _deepMerge(target, source) {
    const result = { ...target };
    for (const key of Object.keys(source)) {
      if (
        source[key] &&
        typeof source[key] === 'object' &&
        !Array.isArray(source[key]) &&
        result[key] &&
        typeof result[key] === 'object' &&
        !Array.isArray(result[key])
      ) {
        result[key] = this._deepMerge(result[key], source[key]);
      } else {
        result[key] = source[key];
      }
    }
    return result;
  }
}

module.exports = { CodexConfig, DEFAULT_CONFIG };
