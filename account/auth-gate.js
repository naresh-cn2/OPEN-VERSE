/**
 * OPEN-VERSE Account Module — Auth Gate (UI Framework Agnostic)
 *
 * Provides auth-gated rendering for any UI framework (React, React Native,
 * vanilla JS, etc.). The caller supplies render functions for the
 * authenticated and unauthenticated states.
 *
 * Usage (React/web):
 *   import { createAuthGate } from '../../account/auth-gate';
 *   const { isAuthenticated, render, signIn, signOut, switchAccount } =
 *     createAuthGate({
 *       onLoginScreen: () => <LoginScreen onSignIn={signIn} />,
 *       onApp: () => <MainApp onSignOut={signOut} onSwitchAccount={switchAccount} />,
 *     });
 */

import {
  isAuthenticated,
  getCurrentUser,
  getAccessToken,
  onAuthChange,
  signOut as coreSignOut,
  switchAccount as coreSwitchAccount,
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

/**
 * Create an auth gate for a UI framework.
 *
 * @param {Object} options
 * @param {Function} options.onLoginScreen - Render function for login screen.
 *   Receives { signIn, user } and should return UI for the unauthenticated state.
 * @param {Function} options.onApp - Render function for authenticated app.
 *   Receives { user, signOut, switchAccount, readChats, ... } and should return
 *   the main app UI.
 * @param {Function} options.onAuthChange - Optional callback when auth state changes.
 *   Receives { authenticated, user }.
 *
 * @returns {Object} { isAuthenticated, getCurrentUser, getAccessToken, signIn,
 *   signOut, switchAccount, readChats, writeChats, appendChat, updateChat,
 *   deleteChat, listChats, initDriveStorage, clearScopedCache,
 *   clearAllScopedCaches, onAuthChange }
 */
export function createAuthGate({ onLoginScreen, onApp, onAuthChange } = {}) {
  let currentRender = null;
  let user = null;

  function updateRender() {
    const authenticated = isAuthenticated();
    user = getCurrentUser();

    if (onAuthChange) {
      try { onAuthChange({ authenticated, user }); } catch (e) {}
    }

    if (authenticated) {
      if (onApp) {
        currentRender = onApp({
          user,
          signOut: signOutGate,
          switchAccount: switchAccountGate,
          readChats,
          writeChats,
          appendChat,
          updateChat,
          deleteChat,
          listChats,
          initDriveStorage,
        });
      }
    } else {
      if (onLoginScreen) {
        currentRender = onLoginScreen({
          signIn: signInGate,
          user: null,
        });
      }
    }

    return currentRender;
  }

  /**
   * Sign in — delegates to the platform adapter (web/desktop/mobile).
   * The platform adapter must call setSession() from auth-core on success.
   */
  async function signInGate() {
    // Platform-specific sign-in is triggered by the caller (e.g. renderSignInButton)
    // The auth-core listener will update state when setSession is called.
    return { authenticated: isAuthenticated(), user };
  }

  /**
   * Sign out — revoke tokens, clear all scoped caches, return to login.
   */
  async function signOutGate() {
    await coreSignOut();
    clearAllScopedCaches();
    updateRender();
    return { authenticated: false, user: null };
  }

  /**
   * Switch account — clear session and caches before new sign-in.
   */
  function switchAccountGate() {
    coreSwitchAccount();
    clearAllScopedCaches();
    updateRender();
    return { authenticated: false, user: null };
  }

  // Subscribe to auth state changes from the platform adapter
  onAuthChange((event) => {
    if (event === 'authenticated' || event === 'signed-out' || event === 'account-switched') {
      updateRender();
    }
  });

  // Initial render
  updateRender();

  return {
    isAuthenticated,
    getCurrentUser,
    getAccessToken,
    signIn: signInGate,
    signOut: signOutGate,
    switchAccount: switchAccountGate,
    readChats,
    writeChats,
    appendChat,
    updateChat,
    deleteChat,
    listChats,
    initDriveStorage,
    clearScopedCache,
    clearAllScopedCaches,
    onAuthChange,
    render: updateRender,
  };
}

export {
  isAuthenticated,
  getCurrentUser,
  getAccessToken,
  coreSignOut,
  coreSwitchAccount,
};
