// CODEX Tool System - File System Tools
// Implements file read, write, edit, create, delete, and list operations

const fs = require('fs');
const path = require('path');
const { promisify } = require('util');

const readFile = promisify(fs.readFile);
const writeFile = promisify(fs.writeFile);
const readdir = promisify(fs.readdir);
const stat = promisify(fs.stat);
const unlink = promisify(fs.unlink);
const mkdir = promisify(fs.mkdir);

const { TOOL_CATEGORIES } = require('./registry');

// Helper: Validate path is within workspace
function isPathSafe(filePath, workspaceRoot) {
  const resolved = path.resolve(filePath);
  const root = path.resolve(workspaceRoot);
  return resolved.startsWith(root + path.sep) || resolved === root;
}

// Helper: Read file with offset and limit
async function readFileWithRange(filePath, options = {}) {
  const content = await readFile(filePath, options.encoding || 'utf-8');
  const lines = content.split('\n');
  const offset = options.offset || 0;
  const limit = options.limit === undefined ? lines.length : options.limit;
  const selectedLines = lines.slice(offset, offset + limit);
  return {
    content: selectedLines.join('\n'),
    size: content.length,
    encoding: options.encoding || 'utf-8',
    totalLines: lines.length,
    returnedLines: selectedLines.length,
  };
}

// File Read Tool
const fileReadTool = {
  name: 'file.read',
  version: '1.0.0',
  category: TOOL_CATEGORIES.FILE,
  description: 'Read the contents of a file',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'File path to read' },
      encoding: { type: 'string', default: 'utf-8', description: 'File encoding' },
      offset: { type: 'number', default: 0, description: 'Starting line offset' },
      limit: { type: 'number', description: 'Maximum number of lines to read' },
    },
    required: ['path'],
  },
  outputSchema: {
    type: 'object',
    properties: {
      content: { type: 'string' },
      size: { type: 'number' },
      encoding: { type: 'string' },
      totalLines: { type: 'number' },
      returnedLines: { type: 'number' },
    },
    required: ['content', 'size'],
  },
  permissions: ['file_system.read'],
  sandbox: 'file_system',
  timeoutMs: 10000,
  retries: 2,
  destructive: false,
  evidence: true,
  handler: async ({ path: filePath, encoding = 'utf-8', offset = 0, limit }, context) => {
    const workspaceRoot = context.workspaceRoot || process.cwd();
    
    if (!isPathSafe(filePath, workspaceRoot)) {
      throw new Error(`Path ${filePath} is outside workspace root`);
    }

    const resolvedPath = path.resolve(filePath);
    const fileStat = await stat(resolvedPath);
    
    if (!fileStat.isFile()) {
      throw new Error(`${filePath} is not a file`);
    }

    const result = await readFileWithRange(resolvedPath, { encoding, offset, limit });
    result.modifiedAt = fileStat.mtime.toISOString();
    return result;
  },
};

// File Write Tool
const fileWriteTool = {
  name: 'file.write',
  version: '1.0.0',
  category: TOOL_CATEGORIES.FILE,
  description: 'Write content to a file (creates or overwrites)',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'File path to write' },
      content: { type: 'string', description: 'Content to write' },
      encoding: { type: 'string', default: 'utf-8' },
    },
    required: ['path', 'content'],
  },
  outputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string' },
      size: { type: 'number' },
      bytesWritten: { type: 'number' },
    },
    required: ['path', 'size', 'bytesWritten'],
  },
  permissions: ['file_system.write'],
  sandbox: 'file_system',
  timeoutMs: 10000,
  retries: 2,
  destructive: true,
  evidence: true,
  handler: async ({ path: filePath, content, encoding = 'utf-8' }, context) => {
    const workspaceRoot = context.workspaceRoot || process.cwd();
    
    if (!isPathSafe(filePath, workspaceRoot)) {
      throw new Error(`Path ${filePath} is outside workspace root`);
    }

    const resolvedPath = path.resolve(filePath);
    
    // Create directory if it doesn't exist
    const dir = path.dirname(resolvedPath);
    await mkdir(dir, { recursive: true });

    await writeFile(resolvedPath, content, encoding);
    
    const statResult = await stat(resolvedPath);
    return {
      path: resolvedPath,
      size: statResult.size,
      bytesWritten: Buffer.byteLength(content, encoding),
    };
  },
};

// File Edit Tool (find/replace)
const fileEditTool = {
  name: 'file.edit',
  version: '1.0.0',
  category: TOOL_CATEGORIES.FILE,
  description: 'Edit a file by finding and replacing text',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'File path to edit' },
      oldString: { type: 'string', description: 'Text to find and replace' },
      newString: { type: 'string', description: 'Replacement text' },
      replaceAll: { type: 'boolean', default: false, description: 'Replace all occurrences' },
    },
    required: ['path', 'oldString', 'newString'],
  },
  outputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string' },
      replacementsMade: { type: 'number' },
    },
    required: ['path', 'replacementsMade'],
  },
  permissions: ['file_system.write'],
  sandbox: 'file_system',
  timeoutMs: 10000,
  retries: 2,
  destructive: true,
  evidence: true,
  handler: async ({ path: filePath, oldString, newString, replaceAll = false }, context) => {
    const workspaceRoot = context.workspaceRoot || process.cwd();
    
    if (!isPathSafe(filePath, workspaceRoot)) {
      throw new Error(`Path ${filePath} is outside workspace root`);
    }

    const resolvedPath = path.resolve(filePath);
    const content = await readFile(resolvedPath, 'utf-8');

    let replacementsMade;
    if (replaceAll) {
      const regex = new RegExp(oldString.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
      const newContent = content.replace(regex, newString);
      replacementsMade = (content.match(new RegExp(oldString.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
      await writeFile(resolvedPath, newContent, 'utf-8');
    } else {
      const index = content.indexOf(oldString);
      if (index === -1) {
        throw new Error(`String not found in ${filePath}`);
      }
      const newContent = content.slice(0, index) + newString + content.slice(index + oldString.length);
      replacementsMade = 1;
      await writeFile(resolvedPath, newContent, 'utf-8');
    }

    return { path: resolvedPath, replacementsMade };
  },
};

// File List Tool
const fileListTool = {
  name: 'file.list',
  version: '1.0.0',
  category: TOOL_CATEGORIES.FILE,
  description: 'List contents of a directory',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', default: '.', description: 'Directory path to list' },
      recursive: { type: 'boolean', default: false, description: 'List recursively' },
    },
    required: [],
  },
  outputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string' },
      entries: { type: 'array' },
    },
    required: ['path', 'entries'],
  },
  permissions: ['file_system.read'],
  sandbox: 'file_system',
  timeoutMs: 10000,
  retries: 2,
  destructive: false,
  evidence: true,
  handler: async ({ path: dirPath = '.', recursive = false }, context) => {
    const workspaceRoot = context.workspaceRoot || process.cwd();
    
    if (!isPathSafe(dirPath, workspaceRoot)) {
      throw new Error(`Path ${dirPath} is outside workspace root`);
    }

    const resolvedPath = path.resolve(dirPath);
    const statResult = await stat(resolvedPath);
    
    if (!statResult.isDirectory()) {
      throw new Error(`${dirPath} is not a directory`);
    }

    const entries = await readdir(resolvedPath, { withFileTypes: true });
    const resultEntries = [];

    for (const entry of entries) {
      const entryPath = path.join(resolvedPath, entry.name);
      const entryStat = await stat(entryPath);
      resultEntries.push({
        name: entry.name,
        type: entry.isDirectory() ? 'directory' : 'file',
        size: entryStat.size,
        modifiedAt: entryStat.mtime.toISOString(),
      });
    }

    return { path: resolvedPath, entries: resultEntries };
  },
};

// File Delete Tool
const fileDeleteTool = {
  name: 'file.delete',
  version: '1.0.0',
  category: TOOL_CATEGORIES.FILE,
  description: 'Delete a file',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'File path to delete' },
    },
    required: ['path'],
  },
  outputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string' },
      deleted: { type: 'boolean' },
    },
    required: ['path', 'deleted'],
  },
  permissions: ['file_system.delete'],
  sandbox: 'file_system',
  timeoutMs: 10000,
  retries: 2,
  destructive: true,
  evidence: true,
  handler: async ({ path: filePath }, context) => {
    const workspaceRoot = context.workspaceRoot || process.cwd();
    
    if (!isPathSafe(filePath, workspaceRoot)) {
      throw new Error(`Path ${filePath} is outside workspace root`);
    }

    const resolvedPath = path.resolve(filePath);
    await unlink(resolvedPath);
    return { path: resolvedPath, deleted: true };
  },
};

// Export all file tools
const FILE_TOOLS = [
  fileReadTool,
  fileWriteTool,
  fileEditTool,
  fileListTool,
  fileDeleteTool,
];

module.exports = { FILE_TOOLS, fileReadTool, fileWriteTool, fileEditTool, fileListTool, fileDeleteTool };
