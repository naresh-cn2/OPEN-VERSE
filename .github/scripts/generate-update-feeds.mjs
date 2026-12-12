#!/usr/bin/env node
/**
 * Writes the electron-updater feed files for the OPEN-VERSE release:
 * latest.yml (Windows), latest-mac.yml (macOS) and latest-linux.yml (Linux).
 *
 * The desktop app's updater resolves these files against the flat release
 * directory (https://github.com/cn2-dev/open-verse-releases/releases/download/v2.0.0),
 * where the installers sit next to them. electron-builder writes the same
 * files when it publishes; the release pipeline builds them with --publish
 * never and uploads the result, so the feed and the installers are always
 * generated from the very bytes that shipped.
 *
 * Usage: node .github/scripts/generate-update-feeds.mjs <directory with the binaries>
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const VERSION = '2.0.0'

const feeds = [
  { feed: 'latest.yml', candidates: [`OPEN-VERSE-${VERSION}-win64-setup.exe`] },
  { feed: 'latest-mac.yml', candidates: [`OPEN-VERSE-${VERSION}-arm64.zip`, `OPEN-VERSE-${VERSION}-arm64.dmg`] },
  { feed: 'latest-linux.yml', candidates: [`OPEN-VERSE-${VERSION}.AppImage`] }
]

const dir = process.argv[2] || process.cwd()
const releaseDate = new Date().toISOString()

/**
 * @param {string} file
 * @returns {{ sha512: string, size: number }}
 */
function digest(file) {
  const data = fs.readFileSync(file)
  return {
    sha512: crypto.createHash('sha512').update(data).digest('base64'),
    size: data.length
  }
}

let written = 0
for (const { feed, candidates } of feeds) {
  const target = path.join(dir, feed)
  if (fs.existsSync(target)) {
    console.log(`[update-feed] ${feed} already exists (electron-builder wrote it) - kept`)
    continue
  }
  const name = candidates.find(candidate => fs.existsSync(path.join(dir, candidate)))
  if (!name) {
    console.log(`[update-feed] no installer for ${feed} (looked for ${candidates.join(', ')}) - skipped`)
    continue
  }
  const { sha512, size } = digest(path.join(dir, name))
  const yaml = [
    `version: ${VERSION}`,
    'files:',
    `  - url: ${name}`,
    `    sha512: ${sha512}`,
    `    size: ${size}`,
    `path: ${name}`,
    `sha512: ${sha512}`,
    `releaseDate: '${releaseDate}'`,
    ''
  ].join('\n')
  fs.writeFileSync(target, yaml)
  written += 1
  console.log(`[update-feed] wrote ${target} (${name}, ${size} bytes)`)
}
console.log(`[update-feed] ${written} feed file(s) written`)
