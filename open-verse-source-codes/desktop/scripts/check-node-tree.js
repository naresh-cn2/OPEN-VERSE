/**
 * Verifies that every package the app needs at runtime can still resolve its
 * own dependencies.
 *
 * A dependency tree that was pruned or re-linked by hand can silently lose a
 * transitive package. The app then only fails once it reaches the code path
 * that needs it - inside the packaged installer, where the stack trace points
 * at a path nobody has ever seen. This script turns that into a build error
 * that names the missing package and the package that needs it.
 *
 * Only the production graph is walked: it starts at the dependencies of the
 * given package.json and follows them, so development tooling (eslint, jest,
 * ...) is never visited and cannot fail the check.
 *
 * Usage: node scripts/check-node-tree.js [directory ...]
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
function resolvePackageDir(name, fromDir) {
  const candidates = [];
  let current = fromDir;
  while (true) {
    candidates.push(path.join(current, 'node_modules', name));
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, 'package.json'))) return candidate;
  }
  return null;
}

function checkTree(root) {
  const manifest = readManifest(root);
  const problems = [];
  const visited = new Set();

  if (!manifest) {
    console.error(`[check-node-tree] ${root}: no readable package.json`);
    return { root, packages: 0, problems: [{ owner: path.basename(root), dependency: '(root)', range: '' }] };
  }

  const queue = [];
  const rootDeps = Object.assign({}, manifest.dependencies);
  for (const [name, range] of Object.entries(rootDeps)) {
    queue.push({ name, range, owner: path.basename(root), from: root });
  }

  let packages = 0;
  while (queue.length) {
    const { name, range, owner, from } = queue.shift();
    const dir = resolvePackageDir(name, from);
    if (!dir) {
      problems.push({ owner, dependency: name, range });
      continue;
    }
    if (visited.has(dir)) continue;
    visited.add(dir);
    packages++;

    const pkgManifest = readManifest(dir);
    if (!pkgManifest) continue;
    const deps = Object.assign({}, pkgManifest.dependencies);
    for (const [depName, depRange] of Object.entries(deps)) {
      queue.push({
        name: depName,
        range: depRange,
        owner: path.relative(root, dir).split(path.sep).join('/') || path.basename(root),
        from: dir,
      });
    }
  }

  return { root, packages, problems };
}

function main() {
  const targets = process.argv.slice(2);
  const roots = targets.length
    ? targets
    : fs
        .readdirSync(process.cwd(), { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(entry.name, 'package.json')))
        .map((entry) => path.join(process.cwd(), entry.name));

  let failed = 0;
  for (const root of roots) {
    const result = checkTree(root);
    console.log(
      `[check-node-tree] ${path.basename(root)}: ${result.packages} runtime packages, ${result.problems.length} unresolved dependencies`
    );
    const grouped = new Map();
    for (const problem of result.problems) {
      if (!grouped.has(problem.dependency)) grouped.set(problem.dependency, []);
      grouped.get(problem.dependency).push(problem.owner);
    }
    for (const [dependency, owners] of grouped) {
      console.error(
        `[check-node-tree]   missing "${dependency}" - required by ${owners.length} package(s), e.g. ${owners[0]}`
      );
    }
    if (result.problems.length) failed++;
  }

  if (failed) {
    console.error('[check-node-tree] the dependency tree is incomplete');
    process.exit(1);
  }
  console.log('[check-node-tree] every runtime dependency resolves');
}

main();
