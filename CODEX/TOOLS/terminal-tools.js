// CODEX Tool System - Terminal Tools
// Implements shell command execution with sandboxing

const { exec, spawn } = require('child_process');
const { promisify } = require('util');
const { TOOL_CATEGORIES } = require('./registry');

const execAsync = promisify(exec);

// Blocked commands for safety
const BLOCKED_COMMANDS = [
  /^rm\s+-rf\s+\//i,
  /^rm\s+-rf\s+~$/i,
  /^mkfs/i,
  /^format\s/i,
  /^fdisk/i,
  /^dd\s/i,
  /^shutdown/i,
  /^reboot/i,
  /^halt/i,
  /^init\s/i,
];

function isCommandBlocked(command) {
  return BLOCKED_COMMANDS.some(pattern => pattern.test(command.trim()));
}

// Terminal Execute Tool
const terminalExecTool = {
  name: 'terminal.exec',
  version: '1.0.0',
  category: TOOL_CATEGORIES.TERMINAL,
  description: 'Execute a shell command',
  inputSchema: {
    type: 'object',
    properties: {
      command: { type: 'string', description: 'Shell command to execute' },
      cwd: { type: 'string', description: 'Working directory' },
      timeout: { type: 'number', default: 30000, description: 'Timeout in milliseconds' },
      env: { type: 'object', description: 'Additional environment variables' },
    },
    required: ['command'],
  },
  outputSchema: {
    type: 'object',
    properties: {
      command: { type: 'string' },
      stdout: { type: 'string' },
      stderr: { type: 'string' },
      exitCode: { type: 'number' },
      durationMs: { type: 'number' },
    },
    required: ['command', 'stdout', 'stderr', 'exitCode'],
  },
  permissions: ['terminal.exec'],
  sandbox: 'terminal',
  timeoutMs: 60000,
  retries: 1,
  destructive: false,
  evidence: true,
  handler: async ({ command, cwd = '.', timeout = 30000, env = {} }, context) => {
    const workspaceRoot = context.workspaceRoot || process.cwd();
    
    // Security: Check for blocked commands
    if (isCommandBlocked(command)) {
      throw new Error(`Blocked command: ${command}`);
    }

    // Security: Ensure cwd is within workspace
    const resolvedCwd = path.resolve(cwd);
    const root = path.resolve(workspaceRoot);
    if (!resolvedCwd.startsWith(root + path.sep) && resolvedCwd !== root) {
      throw new Error(`Working directory ${cwd} is outside workspace root`);
    }

    const startTime = Date.now();
    const fullEnv = { ...process.env, ...env };

    try {
      const { stdout, stderr } = await execAsync(command, {
        cwd: resolvedCwd,
        env: fullEnv,
        timeout,
        maxBuffer: 10 * 1024 * 1024, // 10MB max output
      });

      return {
        command,
        stdout: stdout || '',
        stderr: stderr || '',
        exitCode: 0,
        durationMs: Date.now() - startTime,
      };
    } catch (error) {
      return {
        command,
        stdout: error.stdout || '',
        stderr: error.stderr || '',
        exitCode: error.code || -1,
        durationMs: Date.now() - startTime,
      };
    }
  },
};

// Terminal Interactive Tool (spawns a long-running process)
const terminalInteractiveTool = {
  name: 'terminal.interactive',
  version: '1.0.0',
  category: TOOL_CATEGORIES.TERMINAL,
  description: 'Start an interactive terminal session',
  inputSchema: {
    type: 'object',
    properties: {
      command: { type: 'string', description: 'Command to run' },
      cwd: { type: 'string', description: 'Working directory' },
      env: { type: 'object', description: 'Environment variables' },
    },
    required: ['command'],
  },
  outputSchema: {
    type: 'object',
    properties: {
      command: { type: 'string' },
      pid: { type: 'number' },
      started: { type: 'boolean' },
    },
    required: ['command', 'pid', 'started'],
  },
  permissions: ['terminal.interactive'],
  sandbox: 'terminal',
  timeoutMs: 5000,
  retries: 1,
  destructive: false,
  evidence: true,
  handler: async ({ command, cwd = '.', env = {} }, context) => {
    const workspaceRoot = context.workspaceRoot || process.cwd();
    
    if (isCommandBlocked(command)) {
      throw new Error(`Blocked command: ${command}`);
    }

    const resolvedCwd = path.resolve(cwd);
    const root = path.resolve(workspaceRoot);
    if (!resolvedCwd.startsWith(root + path.sep) && resolvedCwd !== root) {
      throw new Error(`Working directory ${cwd} is outside workspace root`);
    }

    const child = spawn(command, [], {
      cwd: resolvedCwd,
      env: { ...process.env, ...env },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    return {
      command,
      pid: child.pid,
      started: true,
    };
  },
};

// Export all terminal tools
const TERMINAL_TOOLS = [
  terminalExecTool,
  terminalInteractiveTool,
];

module.exports = { TERMINAL_TOOLS, terminalExecTool, terminalInteractiveTool };
