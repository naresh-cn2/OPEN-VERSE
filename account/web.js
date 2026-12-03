/**
 * OPEN-VERSE Account Module — Web Adapter
 * Google Identity Services (GSI) OAuth 2.0 integration for browser environments.
 * Used by the OPEN-VERSE website and the Electron desktop renderer.
 */

import {
  GOOGLE_CLIENT_ID,
  GOOGLE_SCOPES,
} from '../account/config.js';

import {
  setSession,
  signOut as coreSignOut,
  switchAccount as coreSwitchAccount,
  isAuthenticated,
  getCurrentUser,
  getAccessToken,
  getIdToken,
  onAuthChange,
} from '../account/auth-core.js';

let gsiLoaded = false;
let initPromise = null;

/**
 * Wait for the Google Identity Services script to load.
 * The <script src="https://accounts.google.com/gsi/client"> tag must be
 * present in the page HTML.
 */
function waitForGSI() {
  if (initPromise) return initPromise;
  initPromise = new Promise((resolve, reject) => {
    const check = () => {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        resolve();
      } else if (Date.now() - start > 10000) {
        reject(new Error('Google Identity Services failed to load'));
      } else {
        setTimeout(check, 50);
      }
    };
    const start = Date.now();
    check();
  });
  return initPromise;
}

/**
 * Initialize Google Identity Services.
 * Must be called after gsi/client script loads.
 */
async function initWebAuth(clientId = GOOGLE_CLIENT_ID) {
  if (!clientId) {
    throw new Error('GOOGLE_CLIENT_ID is not set in account/config.js');
  }

  await waitForGSI();

  if (gsiLoaded) return;
  gsiLoaded = true;

  // Initialize the ID token client (for OpenID Connect user info)
  google.accounts.id.initialize({
    client_id: clientId,
    callback: handleCredentialResponse,
    auto_select: false,
    cancel_on_tap_outside: false,
    context: 'signin',
    ue_mode: 'iframed',
  });

  // Initialize the OAuth2 token client (for Drive API access)
  // This is lazy-initialized on first signIn() call to avoid premature prompts.
  window.__ov_tokenClient = null;
}

/**
 * Handle Google ID token callback from GSI.
 */
function handleCredentialResponse(credentialResponse) {
  const { credential } = credentialResponse;
  const payload = decodeJwtPayload(credential);

  const user = {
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

  // Request access token for Drive API scopes
  getTokenClient().requestAccessToken({ prompt: 'consent' }).then(() => {
    // The token client callback sets the session via the global handler
  });
}

/**
 * Get or create the OAuth2 token client for Drive API access.
 */
function getTokenClient() {
  if (window.__ov_tokenClient) return window.__ov_tokenClient;

  window.__ov_tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_CLIENT_ID,
    scope: GOOGLE_SCOPES.join(' '),
    ue_mode: 'iframed',
    callback: (tokenResponse) => {
      if (tokenResponse.error) {
        console.error('[Account Web] Token error:', tokenResponse.error);
        return;
      }

      // We need the user info from the ID token. If we already have it from
      // handleCredentialResponse, use it; otherwise fetch from UserInfo endpoint.
      const currentUser = getCurrentUser();
      if (currentUser) {
        setSession({
          user: currentUser,
          accessToken: tokenResponse.access_token,
          idToken: currentUser.id_token,
        });
      } else {
        fetchUserInfo(tokenResponse.access_token).then((user) => {
          setSession({
            user,
            accessToken: tokenResponse.access_token,
            idToken: null,
          });
        });
      }
    },
  });

  return window.__ov_tokenClient;
}

/**
 * Decode JWT payload (client-side info only).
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
 * Fetch user info from Google UserInfo endpoint.
 */
async function fetchUserInfo(token) {
  const resp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) throw new Error('Failed to fetch user info');
  return resp.json();
}

/**
 * Trigger Google Sign-In (opens GSI popup / consent).
 */
export function signIn() {
  if (!isAuthenticated()) {
    const client = getTokenClient();
    client.requestAccessToken({ prompt: 'consent' });
  }
}

/**
 * Render the Google Sign-In button into a container element.
 */
export function renderSignInButton(containerId, options = {}) {
  const container = document.getElementById(containerId);
  if (!container) {
    console.error(`[Account Web] Container #${containerId} not found`);
    return;
  }

  google.accounts.id.renderButton(container, {
    theme: 'outline',
    size: 'large',
    width: '100%',
    logo_alignment: 'center',
    text: 'signin_with',
    ...options,
  });
}

/**
 * Sign out — revoke tokens and clear session.
 */
export async function signOut() {
  const idTok = getIdToken();
  if (idTok) {
    try {
      google.accounts.id.revoke(idTok, () => {
        // Revocation callback
      });
    } catch (e) {
      console.warn('[Account Web] GSI revoke failed:', e);
    }
  }
  await coreSignOut();
}

/**
 * Switch account — clear session before new sign-in.
 */
export function switchAccount() {
  coreSwitchAccount();
}

export {
  isAuthenticated,
  getCurrentUser,
  getAccessToken,
  getIdToken,
  onAuthChange,
  initWebAuth,
};
