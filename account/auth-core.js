/**
 * OPEN-VERSE Account Module — Core Auth
 * Platform-agnostic OAuth 2.0 state, listeners, and session lifecycle.
 *
 * Scopes: openid, email, profile, https://www.googleapis.com/auth/drive.appdata
 *
 * The platform adapter (web / desktop / mobile) is responsible for obtaining
 * the OAuth access token and ID token, then calling setSession(). The core
 * handles in-memory state, listeners, scoped cache scoping, and logout.
 */

import {
  GOOGLE_SCOPES,
  cacheKeyFor,
} from './config.js';

// Auth state
let currentUser = null;
let accessToken = null;
let idToken = null;
let authListeners = [];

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
 * Set the authenticated session from a platform adapter.
 * Called after the platform obtains an access token and ID token from Google.
 */
export function setSession({ user, accessToken: token, idToken: idTok }) {
  currentUser = {
    sub: user.sub,
    email: user.email,
    name: user.name,
    given_name: user.given_name,
    family_name: user.family_name,
    picture: user.picture,
    locale: user.locale,
    id_token: idTok,
    issued_at: user.iat,
    expires_at: user.exp,
  };
  accessToken = token;
  idToken = idTok;
  notifyAuthListeners('authenticated', {
    user: currentUser,
    accessToken,
  });
}

/**
 * Get current authenticated user.
 */
export function getCurrentUser() {
  return currentUser;
}

/**
 * Get current access token for Drive API calls.
 */
export function getAccessToken() {
  return accessToken;
}

/**
 * Get ID token.
 */
export function getIdToken() {
  return idToken;
}

/**
 * Check if user is authenticated.
 */
export function isAuthenticated() {
  return !!currentUser && !!accessToken;
}

/**
 * Register auth state change listener.
 * Callback receives (event, data):
 *   - 'authenticated'      { user, accessToken }
 *   - 'error'              { error }
 *   - 'signed-out'         null
 *   - 'account-switched'   null
 *
 * Returns an unsubscribe function.
 */
export function onAuthChange(callback) {
  authListeners.push(callback);
  return () => {
    authListeners = authListeners.filter((cb) => cb !== callback);
  };
}

function notifyAuthListeners(event, data) {
  authListeners.forEach((cb) => {
    try { cb(event, data); } catch (e) { console.error('[Account] Listener error:', e); }
  });
}

/**
 * Revoke Google OAuth tokens and sign out.
 * Clears all in-memory state and returns strictly to login screen.
 */
export async function signOut() {
  const token = accessToken;
  const tokId = idToken;

  // Revoke access token via Google OAuth2 revocation endpoint
  if (token) {
    try {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } catch (e) {
      console.warn('[Account] Token revocation failed:', e);
    }
  }

  // Platform adapters may also revoke via their native SDK
  // (web: gsi revoke, desktop: Electron, mobile: React Native)

  // Clear all in-memory state
  currentUser = null;
  accessToken = null;
  idToken = null;

  notifyAuthListeners('signed-out', null);
}

/**
 * Handle account switch — clear all in-memory state before loading a new account.
 */
export function switchAccount() {
  currentUser = null;
  accessToken = null;
  idToken = null;
  notifyAuthListeners('account-switched', null);
}

export {
  currentUser,
  accessToken,
  idToken,
  GOOGLE_SCOPES,
};
