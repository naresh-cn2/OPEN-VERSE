// CODEX Permission Checker
// Implements granular permission checking for tools, skills, and connectors

const { ContextManager } = require('../CORE/context');

const DEFAULT_PERMISSIONS = {
  'file_system.read': false,
  'file_system.write': false,
  'file_system.delete': false,
  'terminal.exec': false,
  'terminal.interactive': false,
  'network.access': false,
  'web.access': false,
  'credential.access': false,
  'destructive.ops': false,
};

class PermissionChecker {
  constructor(options = {}) {
    this.repoPath = options.repoPath || process.cwd();
    this.context = options.context || new ContextManager({ repoPath: this.repoPath });
    this._permissions = new Map(); // userId -> Map<permission, boolean>
    this._pendingRequests = new Map(); // requestId -> { userId, permission, reason, resolved, reject }
    this._autoGrant = options.autoGrant || false;
    this._requireConfirmation = options.requireConfirmation || {
      'file_system.write': true,
      'terminal.exec': true,
      'network.access': true,
      'credential.access': true,
      'destructive.ops': true,
    };
  }

  async initialize() {
    await this.context.load();
    // Load existing permissions from context
    const stored = await this.context.getByType('permission');
    for (const item of stored) {
      const { userId, permissions } = item.content;
      this._permissions.set(userId, new Map(Object.entries(permissions)));
    }
  }

  // Check if a user has a permission
  async checkPermission(userId, permission, context = {}) {
    const userPerms = this._permissions.get(userId);
    if (!userPerms) {
      return false;
    }

    const granted = userPerms.get(permission);
    return granted === true;
  }

  // Request a permission (may prompt user)
  async requestPermission(userId, permission, reason = 'Required for operation') {
    // Check if already granted
    const hasPermission = await this.checkPermission(userId, permission);
    if (hasPermission) {
      return 'granted';
    }

    // Check if auto-grant is enabled and confirmation not required
    if (this._autoGrant && !this._requireConfirmation[permission]) {
      await this.grantPermission(userId, permission, 'system', 'Auto-granted');
      return 'granted';
    }

    // Create pending request
    const requestId = `perm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const request = {
      id: requestId,
      userId,
      permission,
      reason,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this._pendingRequests.set(requestId, request);

    // Store in context
    await this.context.set(
      requestId,
      'permission_request',
      request,
      { userId, permission, status: 'pending' }
    );

    // Return pending - in production this would prompt the user
    return 'pending';
  }

  // Grant a permission
  async grantPermission(userId, permission, grantedBy = 'user', reason = 'User granted') {
    if (!this._permissions.has(userId)) {
      this._permissions.set(userId, new Map());
    }
    const userPerms = this._permissions.get(userId);
    userPerms.set(permission, true);

    // Persist to context
    await this.context.set(
      `perm-${userId}`,
      'permission',
      { userId, permissions: Object.fromEntries(userPerms) },
      { userId, grantedBy, reason, grantedAt: new Date().toISOString() }
    );

    // Resolve any pending requests
    for (const [reqId, req] of this._pendingRequests) {
      if (req.userId === userId && req.permission === permission && req.status === 'pending') {
        req.status = 'granted';
        req.resolvedAt = new Date().toISOString();
        this._pendingRequests.delete(reqId);
      }
    }

    return true;
  }

  // Revoke a permission
  async revokePermission(userId, permission) {
    const userPerms = this._permissions.get(userId);
    if (userPerms) {
      userPerms.set(permission, false);
      await this.context.set(
        `perm-${userId}`,
        'permission',
        { userId, permissions: Object.fromEntries(userPerms) },
        { userId, revokedAt: new Date().toISOString() }
      );
    }
  }

  // Get all permissions for a user
  getUserPermissions(userId) {
    const userPerms = this._permissions.get(userId);
    if (!userPerms) {
      return {};
    }
    return Object.fromEntries(userPerms);
  }

  // Get pending permission requests
  getPendingRequests(userId = null) {
    const requests = Array.from(this._pendingRequests.values());
    if (userId) {
      return requests.filter(r => r.userId === userId);
    }
    return requests;
  }

  // Resolve a pending request (approve or deny)
  async resolveRequest(requestId, approved, resolvedBy = 'user') {
    const request = this._pendingRequests.get(requestId);
    if (!request) return false;

    request.status = approved ? 'granted' : 'denied';
    request.resolvedAt = new Date().toISOString();
    request.resolvedBy = resolvedBy;

    if (approved) {
      await this.grantPermission(request.userId, request.permission, resolvedBy, 'User approved request');
    }

    this._pendingRequests.delete(requestId);
    return true;
  }

  // Check if confirmation is required for a permission
  requiresConfirmation(permission) {
    return this._requireConfirmation[permission] || false;
  }

  // Set confirmation requirement
  setConfirmationRequired(permission, required) {
    this._requireConfirmation[permission] = required;
  }

  // Get permission statistics
  getStats() {
    const userCount = this._permissions.size;
    const pendingCount = this._pendingRequests.size;
    let totalGrants = 0;
    for (const perms of this._permissions.values()) {
      for (const granted of perms.values()) {
        if (granted) totalGrants++;
      }
    }
    return {
      usersWithPermissions: userCount,
      totalGrants,
      pendingRequests: pendingCount,
    };
  }
}

module.exports = { PermissionChecker, DEFAULT_PERMISSIONS };
