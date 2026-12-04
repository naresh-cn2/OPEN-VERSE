/**
 * OPEN-VERSE Account Module — Desktop Adapter (Electron)
 *
 * Uses an Electron main-process loopback OAuth 2.0 flow instead of the
 * browser-based Google Identity Services script, which fails in packaged
 * Electron apps running over file://.
 *
 * The renderer process:
 *   1. Calls signIn() → IPC: openverse:oauth:signin → main process starts loopback server + opens browser
 *   2. Main process exchanges code for tokens → returns { accessToken, idToken }
 *   3. Renderer calls setSession() with the tokens
 *   4. On sign-out: IPC: openverse:oauth:revoke → revoke access token
 *
 * Register IPC handlers in electron/main.ts via registerOAuthHandlers().
 * Expose OAuth API to renderer via electron/preload.ts contextBridge.
 */

import {
  setSession,
  signOut as coreSignOut,
  switchAccount as coreSwitchAccount,
  isAuthenticated,
  getCurrentUser,
  getAccessToken,
  getIdToken,
  onAuthChange,
} from './auth-core.js';

import {
  readChats,
  writeChats,
  appendChat,
  updateChat,
  deleteChat,
  listChats,
  initDriveStorage,
  clearScopedCache,
  clearAllScopedCaches,
} from './drive-storage.js';

import { DESKTOP_GOOGLE_CLIENT_ID } from './config.js';

let desktopAuthInitialized = false;

/**
 * The renderer-side OAuth API, exposed via contextBridge in preload.ts.
 * Set by the desktop main process integration.
 */
let desktopOAuthApi = null;

/**
 * Set the OAuth API bridge (called from preload.ts or main process setup).
 */
export function setOAuthApi(api) {
  desktopOAuthApi = api;
}

/**
 * Initialize desktop auth. Call once at app startup (renderer process).
 * No gsi/client script needed — the main process handles the OAuth flow.
 */
export async function initDesktopAuth(clientId = DESKTOP_GOOGLE_CLIENT_ID) {
  if (desktopAuthInitialized) return;
  desktopAuthInitialized = true;
}

/**
 * Sign in with Google (desktop).
 * Triggers the main-process loopback OAuth flow via IPC.
 */
export async function signIn() {
  if (isAuthenticated()) return getCurrentUser();

  if (!desktopOAuthApi || !desktopOAuthApi.signIn) {
    throw new Error(
      '[Account Desktop] OAuth API not initialized. ' +
        'Register OAuth IPC handlers in electron/main.ts and expose via preload.ts.',
    );
  }

  const tokens = await desktopOAuthApi.signIn();
  const { accessToken, idToken } = tokens;

  if (!idToken) {
    throw new Error('[Account Desktop] OAuth flow returned no ID token');
  }

  // Decode ID token payload for profile info (client-side only, no verification)
  const payload = decodeJwtPayload(idToken);

  const profile = {
    sub: payload.sub,
    email: payload.email,
    name: payload.name,
    given_name: payload.given_name,
    family_name: payload.family_name,
    picture: payload.picture,
    locale: payload.locale,
    iat: payload.iat,
    exp: payload.exp,
  };

  setSession({
    user: profile,
    accessToken,
    idToken,
  });

  return { user: profile, accessToken, idToken };
}

/**
 * Decode JWT payload (client-side info only, no signature verification).
 */
function decodeJwtPayload(token) {
  const base64Url = token.split('.')[1];
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const jsonPayload = decodeURIComponent(
    atob(base64)
      .split('')
      .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  );
  return JSON.parse(jsonPayload);
}

/**
 * Sign out — revoke tokens via main process, clear core session and Drive cache.
 */
export async function signOut() {
  if (desktopOAuthApi && desktopOAuthApi.revoke) {
    const token = getAccessToken();
    if (token) {
      try {
        await desktopOAuthApi.revoke(token);
      } catch (e) {
        // Revocation may fail if already signed out; continue clearing local state.
      }
    }
  }
  await coreSignOut();
  clearAllScopedCaches();
}

/**
 * Switch account — clear session and Drive cache before new sign-in.
 */
export function switchAccount() {
  coreSwitchAccount();
  clearAllScopedCaches();
}

export {
  isAuthenticated,
  getCurrentUser,
  getAccessToken,
  getIdToken,
  onAuthChange,
  readChats,
  writeChats,
  appendChat,
  updateChat,
  deleteChat,
  listChats,
  initDriveStorage,
  clearScopedCache,
  initDesktopAuth as init,
};
