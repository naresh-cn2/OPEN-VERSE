/**
 * OPEN-VERSE Account Module — Drive appDataFolder Storage
 * Platform-agnostic Google Drive API v3 persistence using fetch().
 *
 * Stores chats.json in each user's private, hidden Drive appDataFolder
 * (spaces: "appDataFolder"). No shared database, no public device folders.
 * Local cache scoped strictly by Google user sub ID: chats_cache_<sub_id>.
 */

import {
  DRIVE_API_BASE,
  CHATS_FILENAME,
  APP_DATA_SPACE,
  cacheKeyFor,
} from './config.js';

import { getAccessToken, getCurrentUser, isAuthenticated } from './auth-core.js';

// In-memory scoped cache: Map<cacheKey, { chats, fileId, lastSynced }>
const scopedCache = new Map();

function getCacheKey(subId) {
  return cacheKeyFor(subId);
}

function getScopedCache() {
  const user = getCurrentUser();
  if (!user) return null;
  return scopedCache.get(getCacheKey(user.sub)) || null;
}

function setScopedCache(data) {
  const user = getCurrentUser();
  if (!user) return;
  scopedCache.set(getCacheKey(user.sub), {
    ...data,
    lastSynced: Date.now(),
  });
}

/**
 * Clear scoped cache for a given user sub ID (used on logout / account switch).
 */
export function clearScopedCache(subId) {
  scopedCache.delete(getCacheKey(subId));
}

/**
 * Clear all scoped caches (used on logout).
 */
export function clearAllScopedCaches() {
  scopedCache.clear();
}

/**
 * Make an authenticated Drive API request.
 */
async function driveRequest(method, path, body = null, params = {}) {
  if (!isAuthenticated()) {
    throw new Error('Not authenticated');
  }

  const token = getAccessToken();
  const url = new URL(`${DRIVE_API_BASE}/${path}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  const opts = {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };
  if (body) opts.body = JSON.stringify(body);

  const resp = await fetch(url.toString(), opts);
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Drive API ${method} ${path} failed: ${resp.status} ${errText}`);
  }

  if (resp.status === 204) return null;
  return resp.json();
}

/**
 * List files in appDataFolder to find chats.json.
 */
async function listAppDataFiles() {
  return driveRequest('GET', 'files', null, {
    spaces: APP_DATA_SPACE,
    fields: 'files(id, name, mimeType, modifiedTime, size)',
    q: `name = '${CHATS_FILENAME}' and trashed = false`,
  });
}

/**
 * Create chats.json in appDataFolder with initial content.
 */
async function createChatsFile(initialContent = { chats: [], version: 1 }) {
  const metadata = {
    name: CHATS_FILENAME,
    mimeType: 'application/json',
    parents: [APP_DATA_SPACE],
  };

  const file = await driveRequest('POST', 'files', metadata, {
    fields: 'id',
    supportsAllDrives: true,
  });

  await driveRequest('PATCH', `files/${file.id}`, initialContent, {
    uploadType: 'media',
    fields: 'id',
  });

  return file.id;
}

/**
 * Read chats from appDataFolder. Creates chats.json if missing.
 */
export async function readChats() {
  const user = getCurrentUser();
  if (!user) throw new Error('No authenticated user');

  const cached = getScopedCache();
  if (cached && cached.chats) return cached.chats;

  const listed = await listAppDataFiles();
  const files = listed.files || [];

  if (files.length === 0) {
    const fileId = await createChatsFile();
    const initial = { chats: [], version: 1, owner: user.sub };
    setScopedCache({ chats: [], fileId });
    return [];
  }

  const fileId = files[0].id;
  const content = await driveRequest('GET', `files/${fileId}`, null, {
    alt: 'media',
  });

  const chats = Array.isArray(content) ? content : content.chats || [];
  setScopedCache({ chats, fileId });
  return chats;
}

/**
 * Write chats array to chats.json in appDataFolder.
 */
export async function writeChats(chats) {
  const user = getCurrentUser();
  if (!user) throw new Error('No authenticated user');

  const cached = getScopedCache();
  const fileId = cached ? cached.fileId : null;

  const payload = {
    chats,
    version: 1,
    owner: user.sub,
    updatedAt: new Date().toISOString(),
  };

  if (fileId) {
    await driveRequest('PATCH', `files/${fileId}`, payload, {
      uploadType: 'media',
      fields: 'id, modifiedTime',
    });
  } else {
    await createChatsFile(payload);
  }

  setScopedCache({ chats, fileId });
  return true;
}

/**
 * Append a single chat thread to the store.
 */
export async function appendChat(chatEntry) {
  const chats = await readChats();
  chats.push({
    ...chatEntry,
    id: chatEntry.id || `chat_${Date.now()}`,
    createdAt: chatEntry.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  await writeChats(chats);
  return chatEntry;
}

/**
 * Update an existing chat thread by ID.
 */
export async function updateChat(chatId, updates) {
  const chats = await readChats();
  const idx = chats.findIndex((c) => c.id === chatId);
  if (idx === -1) throw new Error(`Chat ${chatId} not found`);
  chats[idx] = { ...chats[idx], ...updates, updatedAt: new Date().toISOString() };
  await writeChats(chats);
  return chats[idx];
}

/**
 * Delete a chat thread by ID.
 */
export async function deleteChat(chatId) {
  const chats = await readChats();
  const filtered = chats.filter((c) => c.id !== chatId);
  if (filtered.length === chats.length) throw new Error(`Chat ${chatId} not found`);
  await writeChats(filtered);
  return true;
}

/**
 * List all chat threads (metadata only).
 */
export async function listChats() {
  const chats = await readChats();
  return chats.map((c) => ({
    id: c.id,
    title: c.title || 'Untitled',
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    messageCount: c.messages ? c.messages.length : 0,
  }));
}

/**
 * Initialize Drive storage for the current authenticated user.
 */
/**
 * Initialize Drive storage for the current authenticated user.
 */
async function initDriveStorage() {
  const user = getCurrentUser();
  if (!user) return;

  if (!getScopedCache()) {
    await readChats();
  }
}

export {
  DRIVE_API_BASE,
  CHATS_FILENAME,
  APP_DATA_SPACE,
  scopedCache,
  getScopedCache,
  setScopedCache,
  initDriveStorage,
};
