/**
 * The production server (server/index.js) serves the SPA from server/public and
 * generates index.html itself, so the built frontend has to be copied there
 * before electron-builder packs the app. Without this the packaged app loads an
 * empty page because /index.js and /index.css are missing.
 *
 * Usage: node scripts/prepare-desktop.js  (also runs automatically before `yarn build:desktop`)
 *
 * This file is ESM because desktop/package.json sets "type": "module".
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const source = path.join(root, 'frontend', 'dist');
const destination = path.join(root, 'server', 'public');

if (!fs.existsSync(path.join(source, 'index.js'))) {
  console.error(
    '[prepare-desktop] frontend/dist/index.js is missing - run `yarn build:frontend` first.'
  );
  process.exit(1);
}

fs.rmSync(destination, { recursive: true, force: true });
fs.cpSync(source, destination, { recursive: true });

const files = fs.readdirSync(destination).length;
console.log(`[prepare-desktop] copied frontend/dist -> server/public (${files} entries)`);
