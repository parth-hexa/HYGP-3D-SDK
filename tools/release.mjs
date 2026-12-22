// Bumps every package to one version, then rebuilds dist, tests and packs.
// Usage: npm run release -- <patch|minor|major|X.Y.Z>
// It never writes to git; it prints the commands to run afterwards.
import { execFileSync, execSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const run = (command) => execSync(command, { stdio: 'inherit' });

const root = read('package.json');
const current = root.version.split('.').map(Number);
const [major, minor, patch] = current;
const input = process.argv[2];
const next =
  {
    major: `${major + 1}.0.0`,
    minor: `${major}.${minor + 1}.0`,
    patch: `${major}.${minor}.${patch + 1}`,
  }[input] ?? input;

if (!/^\d+\.\d+\.\d+$/.test(next ?? ''))
  fail('Usage: npm run release -- <patch|minor|major|X.Y.Z>');
const parts = next.split('.').map(Number);
const difference = parts.map((part, i) => part - current[i]).find(Boolean) ?? 0;
// The current version is allowed so a release that failed part way can be rerun.
if (difference < 0) fail(`${next} is older than ${root.version}`);
if (execFileSync('git', ['tag', '--list', `v${next}`], { encoding: 'utf8' }).trim())
  fail(`v${next} is already tagged; released archives must not change`);
if (!readFileSync('CHANGELOG.md', 'utf8').split(/\r?\n/).some((line) => line.split(' ')[1] === `v${next}`))
  fail(`Add a "## v${next}" entry to CHANGELOG.md first`);

const files = [
  'package.json',
  ...readdirSync('packages').map((name) => `packages/${name}/package.json`),
];
for (const file of files) {
  const json = read(file);
  json.version = next;
  for (const field of ['dependencies', 'peerDependencies', 'devDependencies'])
    for (const name of Object.keys(json[field] ?? {}))
      if (name.startsWith('@hygp/')) json[field][name] = next;
  writeFileSync(file, JSON.stringify(json, null, 2) + '\n');
}

run('npm install --package-lock-only --ignore-scripts');
run('npm test');
run('npm run pack:all');

// Each package is also tagged on its own, with its folder as the root, because
// npm cannot install a subfolder of a git repository.
const names = readdirSync('packages');
const tags = names.map((name) => `${name}-v${next}`);
const split = names
  .map((name, i) => `  git tag ${tags[i]} $(git subtree split --prefix=packages/${name} HEAD)`)
  .join('\n');

console.log(`
v${next} is built. dist is up to date and the archives are in artifacts/.

Commit and tag:
  git add -A
  git commit -m "release(sdk): v${next} - <summary>"
  git tag -a v${next} -m "v${next}"
${split}

Push, so the apps can install it:
  git push origin HEAD v${next} ${tags.join(' ')}
`);
