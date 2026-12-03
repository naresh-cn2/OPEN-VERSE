/**
 * OPEN-VERSE Account Module — Mobile Adapter (React Native)
 *
 * Uses @react-native-google-signin/google-signin for the OAuth flow,
 * then calls setSession() from the core with the resulting access token
 * and ID token.
 *
 * Required dependency (already added to mobile/package.json):
 *   @react-native-google-signin/google-signin
 *
 * Native setup:
 *   - Android: google-services.json with the OAuth client ID
 *   - iOS:   GoogleService-Info.plist with the OAuth client ID
 *
 * Import in the mobile app entry (e.g. App.tsx) to gate the app behind sign-in.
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

import {
  ANDROID_WEB_CLIENT_ID,
  IOS_CLIENT_ID,
  GOOGLE_CLIENT_ID,
  GOOGLE_SCOPES,
} from './config.js';

let mobileAuthInitialized = false;

/**
 * Configure @react-native-google-signin/google-signin at app startup.
 * Call once before any signIn() attempt.
 *
 * Example usage in App.tsx:
 *
 *   import { initMobileAuth } from '../../../account/mobile.js';
 *   useEffect(() => {
 *     initMobileAuth().catch(console.error);
 *   }, []);
 */
export async function initMobileAuth() {
  if (mobileAuthInitialized) return;

  // Lazy-import the native module so the file can be type-checked even when
  // the package is not yet installed in every environment.
  // eslint-disable-next-line no-async-promise-executor
  await new Promise((resolve, reject) => {
    try {
      // Dynamic require so metro resolves @react-native-google-signin/google-signin
      // at runtime, not at module load time.
      const mod = require('@react-native-google-signin/google-signin');
      const GoogleSignin = mod.GoogleSignin || mod.default;

      const clientId = ANDROID_WEB_CLIENT_ID || GOOGLE_CLIENT_ID;

      GoogleSignin.configure({
        webClientId: clientId, // server client ID for offline_access / Drive API
        offlineAccess: true,   // required to obtain an access token
        hostedDomain: '',      // optional G Suite domain restriction
        forceCodeForRefreshToken: true,
        iosClientId: IOS_CLIENT_ID,
      });

      mobileAuthInitialized = true;
      resolve();
    } catch (err) {
      reject(
        new Error(
          '[Account Mobile] @react-native-google-signin/google-signin not available. ' +
            'Install it: yarn add @react-native-google-signin/google-signin ' +
            '(and configure google-services.json / GoogleService-Info.plist). ' +
            `Underlying error: ${err.message}`,
        ),
      );
    }
  });
}

/**
 * Sign in with Google (mobile).
 * Opens the native Google Sign-In flow, then calls setSession() with the
 * resulting profile, access token (for Drive API), and ID token.
 */
export async function signIn() {
  if (isAuthenticated()) return getCurrentUser();

  await initMobileAuth();

  const { GoogleSignin } = require('@react-native-google-signin/google-signin');

  const userInfo = await GoogleSignin.signIn();

  // userInfo.shape: { user, email, name, givenName, familyName, photo, idToken, accessToken, serverAuthCode }
  const accessToken = userInfo.accessToken; // for Drive API v3
  const idToken = userInfo.idToken; // OpenID Connect ID token

  if (!idToken) {
    throw new Error('[Account Mobile] Google Sign-In returned no ID token');
  }

  const profile = {
    sub: userInfo.user,
    email: userInfo.email,
    name: userInfo.name,
    given_name: userInfo.givenName,
    family_name: userInfo.familyName,
    picture: userInfo.photo,
    iat: null,
    exp: null,
  };

  setSession({
    user: profile,
    accessToken,
    idToken,
  });

  return { user: profile, accessToken, idToken };
}

/**
 * Sign out — revoke tokens via native SDK, clear core session and Drive cache.
 */
export async function signOut() {
  try {
    const { GoogleSignin } = require('@react-native-google-signin/google-signin');
    await GoogleSignin.signOut();
    await GoogleSignin.revokeAccess();
  } catch (e) {
    // Native revocation may fail if already signed out; continue clearing local state.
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
  initMobileAuth as init,
};
