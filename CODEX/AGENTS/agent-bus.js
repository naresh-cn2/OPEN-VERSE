// CODEX Agent Bus - Inter-Agent Communication System
// Implements the message board pattern for agent-to-agent communication

const { EventEmitter } = require('events');

const MESSAGE_TYPES = {
  TASK_DELEGATION: 'task_delegation',
  TASK_STATUS: 'task_status',
  TASK_COMPLETE: 'task_complete',
  TASK_FAILED: 'task_failed',
  CLARIFICATION_REQUEST: 'clarification_request',
  GUARDIAN_REVIEW_REQUEST: 'guardian_review_request',
  GUARDIAN_REVIEW_RESPONSE: 'guardian_review_response',
  HEARTBEAT: 'heartbeat',
};

const MESSAGE_PRIORITY = {
  LOW: 0,
  NORMAL: 1,
  HIGH: 2,
  CRITICAL: 3,
};

class Message {
  constructor(from, to, type, payload, options = {}) {
    this.id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.from = from;
    this.to = to;
    this.type = type;
    this.payload = payload;
    this.priority = options.priority || MESSAGE_PRIORITY.NORMAL;
    this.timestamp = new Date().toISOString();
    this.acknowledged = false;
    this.replyTo = options.replyTo || null;
    this.expiresAt = options.expiresAt || null;
  }

  toJSON() {
    return {
      id: this.id,
      from: this.from,
      to: this.to,
      type: this.type,
      payload: this.payload,
      priority: this.priority,
      timestamp: this.timestamp,
      acknowledged: this.acknowledged,
      replyTo: this.replyTo,
      expiresAt: this.expiresAt,
    };
  }
}

class AgentBus extends EventEmitter {
  constructor(options = {}) {
    super();
    this.maxHistory = options.maxHistory || 10000;
    this.messageTTL = options.messageTTL || 3600000; // 1 hour
    this._messages = [];
    this._subscribers = new Map(); // agentId -> Set of message types
    this._pendingAcks = new Map(); // messageId -> Message
    this._messageHandlers = new Map(); // message type -> Set of handler callbacks
    this._started = false;
  }

  start() {
    if (this._started) return;
    this._started = true;
    // Start TTL cleanup interval
    this._cleanupInterval = setInterval(() => this._expireOldMessages(), 60000);
  }

  stop() {
    if (this._cleanupInterval) {
      clearInterval(this._cleanupInterval);
      this._cleanupInterval = null;
    }
    this._started = false;
  }

  // Subscribe an agent to specific message types
  subscribe(agentId, messageTypes) {
    if (!this._subscribers.has(agentId)) {
      this._subscribers.set(agentId, new Set());
    }
    const types = Array.isArray(messageTypes) ? messageTypes : [messageTypes];
    for (const type of types) {
      this._subscribers.get(agentId).add(type);
    }
  }

  // Unsubscribe an agent from message types
  unsubscribe(agentId, messageTypes = null) {
    if (!this._subscribers.has(agentId)) return;
    if (messageTypes === null) {
      this._subscribers.delete(agentId);
    } else {
      const types = Array.isArray(messageTypes) ? messageTypes : [messageTypes];
      const typeSet = this._subscribers.get(agentId);
      for (const type of types) {
        typeSet.delete(type);
      }
      if (typeSet.size === 0) {
        this._subscribers.delete(agentId);
      }
    }
  }

  // Register a handler for a message type
  onMessage(type, handler) {
    if (!this._messageHandlers.has(type)) {
      this._messageHandlers.set(type, new Set());
    }
    this._messageHandlers.get(type).add(handler);
  }

  // Remove a handler
  offMessage(type, handler) {
    const handlers = this._messageHandlers.get(type);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  // Publish a message to the bus
  publish(message) {
    if (!(message instanceof Message)) {
      message = new Message(message.from, message.to, message.type, message.payload, message);
    }

    // Store message
    this._messages.push(message);
    if (this._messages.length > this.maxHistory) {
      this._messages.shift();
    }

    // Track pending acknowledgment if required
    if (message.replyTo) {
      this._pendingAcks.set(message.id, message);
    }

    // Notify subscribers
    this._notifySubscribers(message);

    // Notify message-type handlers
    const handlers = this._messageHandlers.get(message.type);
    if (handlers) {
      for (const handler of handlers) {
        try {
          handler(message);
        } catch (e) {
          this.emit('handler_error', { messageId: message.id, error: e.message });
        }
      }
    }

    this.emit('message_published', message);
    return message.id;
  }

  // Send a direct message to a specific agent
  send(to, type, payload, options = {}) {
    const message = new Message('bus', to, type, payload, {
      ...options,
      priority: options.priority || MESSAGE_PRIORITY.NORMAL,
    });
    return this.publish(message);
  }

  // Acknowledge a message
  acknowledge(messageId) {
    const message = this._pendingAcks.get(messageId);
    if (message) {
      message.acknowledged = true;
      this._pendingAcks.delete(messageId);
      this.emit('message_acknowledged', message);
      return true;
    }
    // Check if it's in history
    const histMsg = this._messages.find(m => m.id === messageId);
    if (histMsg) {
      histMsg.acknowledged = true;
      this.emit('message_acknowledged', histMsg);
      return true;
    }
    return false;
  }

  // Get unacknowledged messages for an agent
  getUnacknowledged(agentId) {
    return this._messages.filter(
      m => m.to === agentId && !m.acknowledged
    );
  }

  // Get messages for an agent (by type subscription)
  getMessagesFor(agentId, since = null) {
    const subscribedTypes = this._subscribers.get(agentId) || new Set();
    return this._messages.filter(m => {
      if (m.to !== 'bus' && m.to !== agentId) return false;
      if (subscribedTypes.size > 0 && !subscribedTypes.has(m.type)) return false;
      if (since && new Date(m.timestamp) < new Date(since)) return false;
      return true;
    });
  }

  // Get all messages of a type
  getMessagesByType(type, limit = 100) {
    return this._messages
      .filter(m => m.type === type)
      .slice(-limit);
  }

  // Notify subscribers of a new message
  _notifySubscribers(message) {
    for (const [agentId, types] of this._subscribers) {
      if (types.has(message.type) || message.to === agentId || message.to === 'bus') {
        this.emit('message_for_agent', { agentId, message });
      }
    }
  }

  // Expire old messages
  _expireOldMessages() {
    const now = Date.now();
    const cutoff = now - this.messageTTL;
    const initialLength = this._messages.length;
    this._messages = this._messages.filter(m => new Date(m.timestamp).getTime() > cutoff);
    const expired = initialLength - this._messages.length;
    if (expired > 0) {
      this.emit('messages_expired', { count: expired });
    }
  }

  // Get bus statistics
  getStats() {
    const typeCounts = {};
    for (const m of this._messages) {
      typeCounts[m.type] = (typeCounts[m.type] || 0) + 1;
    }
    return {
      totalMessages: this._messages.length,
      pendingAcks: this._pendingAcks.size,
      subscriberCount: this._subscribers.size,
      typeCounts,
      started: this._started,
    };
  }
}

module.exports = { AgentBus, Message, MESSAGE_TYPES, MESSAGE_PRIORITY };
