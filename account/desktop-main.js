/**
 * OPEN-VERSE Account Module — Desktop Main-Process OAuth
 *
 * Google's gsi/client script fails in packaged Electron apps running over
 * file://. Instead, this module runs a loopback OAuth 2.0 flow in the
 * Electron main process:
 *
 *   1. Start a local HTTP server on http://127.0.0.1:<port>
 *   2. Open the user's system browser to Google's OAuth consent URL
 *   3. Google redirects the browser back to http://127.0.0.1:<port>/oauth2callback?code=...
 *   4. Exchange the authorization code for access + ID tokens
 *   5. Forward tokens to the renderer via IPC
 *
 * Register the IPC handlers from electron/main.ts:
 *
 *   import { registerOAuthHandlers } from '../../../account/desktop-main.js';
 *   registerOAuthHandlers(ipcMain, mainWindow);
 *
 * The renderer calls signIn() via account/desktop.js, which triggers
 * the openverse:oauth:signin IPC handler.
 */

import { app, BrowserWindow, ipcMain, shell } from 'electron';
import crypto from 'node:crypto';
import http from 'node:http';
import { URL } from 'node:url';

import { DESKTOP_GOOGLE_CLIENT_ID, GOOGLE_SCOPES } from './config.js';

// In-flight OAuth state keyed by a random state string.
// Each entry: { codeVerifier, redirectPort, resolve, reject, mainWindow }
const oauthFlows = new Map();

let oauthServer = null;
let oauthPort = 0;

/**
 * Generate a random state string for CSRF protection.
 */
function generateState() {
  return crypto.randomUUID();
}

/**
 * Generate a PKCE code verifier (RFC 7636).
 * Uses Node's crypto.randomBytes (not browser crypto.subtle) so this works
 * in the Electron main process without a client_secret.
 */
function generateCodeVerifier() {
  const buffer = crypto.randomBytes(32);
  return buffer.toString('base64url');
}

/**
 * Generate a PKCE code challenge (S256) from a verifier.
 * Uses Node's crypto.createHash (not browser crypto.subtle).
 */
function generateCodeChallenge(verifier) {
  const hash = crypto.createHash('sha256').update(verifier).digest();
  return hash.toString('base64url');
}

/**
 * Find a free loopback port.
 */
function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = http.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      server.close(() => resolve(port));
    });
  });
}

/**
 * Ensure the loopback OAuth server is listening.
 */
async function ensureOAuthServer() {
  if (oauthServer && oauthPort > 0) return oauthPort;
  oauthPort = await findFreePort();
  oauthServer = http.createServer((req, res) => {
    const url = new URL(req.url ?? '', `http://127.0.0.1:${oauthPort}`);
    const code = url.searchParams.get('code');
    const error = url.searchParams.get('error');
    const state = url.searchParams.get('state');

    // Always respond with a simple HTML page that closes itself.
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <html><body>
      <script>
        window.opener && window.opener.postMessage({__ov_oauth: true, code: ${JSON.stringify(code)}, error: ${JSON.stringify(error)}, state: ${JSON.stringify(state)}}, '*');
        window.close();
      </script>
      <p>If this window does not close automatically, please close it manually.</p>
      </body></html>
    `);

    if (error || !code || !state) {
      const flow = oauthFlows.get(state ?? '');
      if (flow) {
        oauthFlows.delete(state ?? '');
        flow.reject(new Error(error || 'OAuth callback missing code'));
      }
      return;
    }

    const flow = oauthFlows.get(state);
    if (!flow) return;

    // Exchange the authorization code for tokens.
    exchangeCodeForTokens(flow.codeVerifier, code)
      .then(tokens => {
        oauthFlows.delete(state);
        flow.resolve(tokens);
      })
      .catch(err => {
        oauthFlows.delete(state);
        flow.reject(err);
      });
  });
  await new Promise(resolve => oauthServer.listen(oauthPort, '127.0.0.1', resolve));
  return oauthPort;
}

/**
 * Exchange an authorization code for access + ID tokens.
 */
async function exchangeCodeForTokens(codeVerifier, code) {
  const tokenEndpoint = 'https://oauth2.googleapis.com/token';
  const body = new URLSearchParams();
  body.set('code', code);
  body.set('client_id', DESKTOP_GOOGLE_CLIENT_ID);
  body.set('code_verifier', codeVerifier);
  body.set('grant_type', 'authorization_code');
  body.set('redirect_uri', `http://127.0.0.1:${oauthPort}/oauth2callback`);

  const resp = await fetch(tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Token exchange failed: ${resp.status} ${text}`);
  }

  return resp.json();
}

/**
 * Start the Google OAuth loopback flow for a renderer window.
 * Returns a promise that resolves with { accessToken, idToken, ... }.
 */
export async function startOAuthFlow(mainWindow) {
  await ensureOAuthServer();

  const state = crypto.randomUUID();
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = await generateCodeChallenge(codeVerifier);

  const params = new URLSearchParams();
  params.set('client_id', DESKTOP_GOOGLE_CLIENT_ID);
  params.set('redirect_uri', `http://127.0.0.1:${oauthPort}/oauth2callback`);
  params.set('response_type', 'code');
  params.set('scope', GOOGLE_SCOPES.join(' '));
  params.set('state', state);
  params.set('code_challenge', codeChallenge);
  params.set('code_challenge_method', 'S256');
  params.set('access_type', 'offline');
  params.set('prompt', 'consent');

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

  const flowPromise = new Promise((resolve, reject) => {
    oauthFlows.set(state, {
      codeVerifier,
      redirectPort: oauthPort,
      resolve,
      reject,
      mainWindow,
    });
  });

  // Open the user's system browser for Google Sign-In.
  await shell.openExternal(authUrl);

  return flowPromise;
}

/**
 * Register OAuth IPC handlers on the Electron main process.
 *
 *   ipcMain.handle('openverse:oauth:signin', async (event) => {
 *     const mainWindow = BrowserWindow.fromWebContents(event.sender);
 *     return startOAuthFlow(mainWindow);
 *   });
 *
 *   ipcMain.handle('openverse:oauth:revoke', async (event, token) => { ... });
 */
function registerOAuthHandlers(ipcMainObj, getMainWindow) {
  ipcMainObj.handle('openverse:oauth:signin', async (_event) => {
    const mainWindow = getMainWindow();
    if (!mainWindow) {
      throw new Error('No main window available for OAuth flow');
    }
    return startOAuthFlow(mainWindow);
  });

  ipcMainObj.handle('openverse:oauth:revoke', async (_event, token) => {
    try {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } catch {
      // Ignore revocation failures
    }
  });

  // Cleanup on app quit
  app.on('will-quit', () => {
    if (oauthServer) {
      oauthServer.close();
      oauthServer = null;
      oauthPort = 0;
    }
    oauthFlows.clear();
  });
}

export { ensureOAuthServer, oauthPort };
