// CODEX Core Context Management System
// Manages conversation history, project context, user preferences, and session continuity

const fs = require('fs');
const path = require('path');

class ContextItem {
  constructor(id, type, content, metadata = {}) {
    this.id = id;
    this.type = type; // 'conversation', 'project', 'user_preference', 'repo_context', 'decision', 'evidence'
    this.content = content;
    this.metadata = metadata;
    this.createdAt = new Date().toISOString();
    this.updatedAt = new Date().toISOString();
    this.accessCount = 0;
    this.lastAccessed = new Date().toISOString();
  }

  touch() {
    this.accessCount += 1;
    this.lastAccessed = new Date().toISOString();
  }
}

class ContextManager {
  constructor(options = {}) {
    this.repoPath = options.repoPath || process.cwd();
    this.storagePath = options.storagePath || path.join(this.repoPath, 'CODEX', 'MEMORY', 'context.json');
    this.maxItems = options.maxItems || 1000;
    this.retentionDays = options.retentionDays || 90;
    this._items = new Map();
    this._indexByType = new Map();
    this._loaded = false;
  }

  async load() {
    if (this._loaded) return;
    try {
      if (fs.existsSync(this.storagePath)) {
        const data = JSON.parse(fs.readFileSync(this.storagePath, 'utf-8'));
        for (const item of data) {
          const ci = new ContextItem(item.id, item.type, item.content, item.metadata);
          ci.createdAt = item.createdAt;
          ci.updatedAt = item.updatedAt;
          ci.accessCount = item.accessCount || 0;
          ci.lastAccessed = item.lastAccessed;
          this._setItem(ci);
        }
      }
    } catch (e) {
      // Start with empty context
    }
    this._loaded = true;
  }

  async save() {
    const dir = path.dirname(this.storagePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const data = Array.from(this._items.values());
    fs.writeFileSync(this.storagePath, JSON.stringify(data, null, 2));
  }

  _setItem(item) {
    this._items.set(item.id, item);
    // Index by type
    if (!this._indexByType.has(item.type)) {
      this._indexByType.set(item.type, new Set());
    }
    this._indexByType.get(item.type).add(item.id);

    // Enforce max items
    if (this._items.size > this.maxItems) {
      this._evictOldest();
    }
  }

  _evictOldest() {
    let oldestId = null;
    let oldestTime = Infinity;
    for (const [id, item] of this._items) {
      const t = new Date(item.lastAccessed).getTime();
      if (t < oldestTime) {
        oldestTime = t;
        oldestId = id;
      }
    }
    if (oldestId) {
      this._removeItem(oldestId);
    }
  }

  _removeItem(id) {
    const item = this._items.get(id);
    if (item) {
      this._items.delete(id);
      const typeSet = this._indexByType.get(item.type);
      if (typeSet) {
        typeSet.delete(id);
        if (typeSet.size === 0) {
          this._indexByType.delete(item.type);
        }
      }
    }
  }

  // Store a context item
  async set(id, type, content, metadata = {}) {
    await this.load();
    const existing = this._items.get(id);
    const item = existing
      ? Object.assign(existing, { content, metadata, updatedAt: new Date().toISOString() })
      : new ContextItem(id, type, content, metadata);
    this._setItem(item);
    await this.save();
    return item;
  }

  // Retrieve a context item
  async get(id) {
    await this.load();
    const item = this._items.get(id);
    if (item) {
      item.touch();
      await this.save();
      return item.content;
    }
    return undefined;
  }

  // Retrieve all items of a type
  async getByType(type) {
    await this.load();
    const ids = this._indexByType.get(type) || new Set();
    const results = [];
    for (const id of ids) {
      const item = this._items.get(id);
      if (item) {
        item.touch();
        results.push({ id: item.id, content: item.content, metadata: item.metadata });
      }
    }
    await this.save();
    return results.sort((a, b) => {
      const aItem = this._items.get(a.id);
      const bItem = this._items.get(b.id);
      return new Date(bItem.updatedAt) - new Date(aItem.updatedAt);
    });
  }

  // Search context items by content match (simple text search)
  async search(query, type = null, limit = 10) {
    await this.load();
    const q = query.toLowerCase();
    const results = [];
    for (const [id, item] of this._items) {
      if (type && item.type !== type) continue;
      const contentStr = JSON.stringify(item.content).toLowerCase();
      if (contentStr.includes(q)) {
        item.touch();
        results.push({
          id: item.id,
          type: item.type,
          content: item.content,
          metadata: item.metadata,
          score: contentStr.split(q).length - 1, // simple frequency score
        });
      }
    }
    await this.save();
    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  // Delete a context item
  async delete(id) {
    await this.load();
    this._removeItem(id);
    await this.save();
  }

  // Clear all context
  async clear() {
    await this.load();
    this._items.clear();
    this._indexByType.clear();
    await this.save();
  }

  // Get context statistics
  async stats() {
    await this.load();
    const typeCounts = {};
    for (const [type, ids] of this._indexByType) {
      typeCounts[type] = ids.size;
    }
    return {
      totalItems: this._items.size,
      typeCounts,
      maxItems: this.maxItems,
      retentionDays: this.retentionDays,
    };
  }
}

module.exports = { ContextManager, ContextItem };
