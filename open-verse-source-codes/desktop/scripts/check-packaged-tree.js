/**
 * Verifies that the *packaged* app can still resolve every runtime
 * dependency.
 *
 * The source tree is not enough: electron-builder rewrites the layout while
 * it packs. It drops nested node_modules directories unless
 * `includeSubNodeModules` is set, so a package that carries its own
 * dependency - is-invalid-path needs is-glob@2 while the hoisted one is 4.x -
 * loses it in the installer. The app then only fails once it reaches that
 * code path, inside the packaged app, where the stack trace points at a path
 * nobody has ever seen.
 *
 * This script walks the packaged tree the same way Node resolves modules and
 * names every package that cannot be found, so this becomes a build error
 * instead of a broken download.
 *
 * Usage: node scripts/check-packaged-tree.js [release-dir]
 */
const fs = require('fs');
const path = require('path');

function readManifest(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Resolves a dependency name from a package directory the same way Node does,
 * but returns the directory the package lives in.
 */
function resolvePackageDir(name, fromDir, root) {
  const candidates = [];
  let current = fromDir;
  while (true) {
    candidates.push(path.join(current, 'node_modules', name));
    if (current === root) break;
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, 'package.json'))) return candidate;
  }
  return null;
}

/**
 * Finds the directory the packaged app was unpacked into. electron-builder
 * writes it to a different place on every platform.
 */
function findPackagedApp(releaseDir) {
  const candidates = [];

  // Windows and Linux: release/<platform>-unpacked/resources/app
  for (const entry of safeReaddir(releaseDir)) {
    const unpacked = path.join(releaseDir, entry);
    if (!isDirectory(unpacked)) continue;
    candidates.push(path.join(unpacked, 'resources', 'app'));
    // macOS: release/mac*/OPEN-VERSE.app/Contents/Resources/app
    for (const inner of safeReaddir(unpacked)) {
      if (!inner.endsWith('.app')) continue;
      candidates.push(path.join(unpacked, inner, 'Contents', 'Resources', 'app'));
    }
  }

  for (const candidate of candidates) {
    if (isDirectory(path.join(candidate, 'server')) || isDirectory(path.join(candidate, 'collector'))) {
      return candidate;
    }
  }
  return null;
}

function safeReaddir(dir) {
  try {
    return fs.readdirSync(dir);
  } catch {
    return [];
  }
}

function isDirectory(dir) {
  try {
    return fs.statSync(dir).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Walks the production dependency graph of one packaged workspace and reports
 * every dependency that cannot be resolved inside the package.
 */
function checkWorkspace(appDir, workspace) {
  const root = path.join(appDir, workspace);
  const manifest = readManifest(root);
  const problems = [];
  const visited = new Set();

  if (!manifest) {
    console.error(`[check-packaged-tree] ${workspace}: no readable package.json in the package`);
    return { packages: 0, problems: [{ owner: workspace, dependency: '(root)', range: '' }] };
  }

  const queue = [];
  for (const [name, range] of Object.entries(manifest.dependencies || {})) {
    queue.push({ name, range, owner: workspace, from: root });
  }

  let packages = 0;
  while (queue.length) {
    const { name, range, owner, from } = queue.shift();
    const dir = resolvePackageDir(name, from, appDir);
    if (!dir) {
      problems.push({ owner, dependency: name, range });
      continue;
    }
    if (visited.has(dir)) continue;
    visited.add(dir);
    packages++;

    const pkgManifest = readManifest(dir);
    if (!pkgManifest) continue;
    for (const [depName, depRange] of Object.entries(pkgManifest.dependencies || {})) {
      queue.push({
        name: depName,
        range: depRange,
        owner: path.relative(root, dir).split(path.sep).join('/') || workspace,
        from: dir,
      });
    }
  }

  return { packages, problems };
}

function main() {
  const releaseDir = path.resolve(process.argv[2] || path.join(__dirname, '..', 'release'));
  const appDir = findPackagedApp(releaseDir);

  if (!appDir) {
    console.error(`[check-packaged-tree] no packaged app found in ${releaseDir}`);
    process.exit(1);
  }
  console.log(`[check-packaged-tree] checking ${path.relative(process.cwd(), appDir)}`);

  let failed = 0;
  for (const workspace of ['server', 'collector']) {
    if (!isDirectory(path.join(appDir, workspace))) {
      console.error(`[check-packaged-tree] ${workspace}: not present in the package`);
      failed++;
      continue;
    }
    const result = checkWorkspace(appDir, workspace);
    console.log(
      `[check-packaged-tree] ${workspace}: ${result.packages} runtime packages, ${result.problems.length} unresolved dependencies`
    );

    const grouped = new Map();
    for (const problem of result.problems) {
      if (!grouped.has(problem.dependency)) grouped.set(problem.dependency, []);
      grouped.get(problem.dependency).push(problem.owner);
    }
    for (const [dependency, owners] of grouped) {
      console.error(
        `[check-packaged-tree]   missing "${dependency}" - required by ${owners.length} package(s), e.g. ${owners[0]}`
      );
    }
    if (result.problems.length) failed++;
  }

  if (failed) {
    console.error('[check-packaged-tree] the packaged app cannot resolve all of its runtime dependencies');
    process.exit(1);
  }
  console.log('[check-packaged-tree] every runtime dependency resolves in the package');
}

main();
