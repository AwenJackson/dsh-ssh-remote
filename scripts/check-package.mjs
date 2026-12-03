#!/usr/bin/env node
// Pre-flight checks for shipping dsh-ssh-remote to the DSH plugin market
// (awesome-dsh-plugin). Mirrors the static hard requirements so a submission
// does not fail CI on something checkable locally.
//
// Usage:
//   node scripts/check-package.mjs           # warnings allowed
//   node scripts/check-package.mjs --strict  # warnings are fatal
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const strict = process.argv.includes('--strict');

const failures = [];
const warnings = [];
const fail = (msg) => failures.push(msg);
const warn = (msg) => warnings.push(msg);
const readText = (rel) => readFileSync(join(root, rel), 'utf8');
const exists = (rel) => existsSync(join(root, rel));
const nonEmpty = (rel) => exists(rel) && statSync(join(root, rel)).size > 0;

let pkg;
try {
  pkg = JSON.parse(readText('package.json'));
} catch (error) {
  console.error('[fail] package.json is not valid JSON:', error.message);
  process.exit(1);
}

const repo = pkg.repository?.url?.replace('git+https://github.com/', '').replace('.git', '') ?? '';

// --- identity ---------------------------------------------------------------
if (!/^[a-z0-9][a-z0-9._-]*$/.test(pkg.name ?? '')) fail('package name must be lowercase npm-safe');
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(pkg.version ?? '')) fail('package version must be semver');
if (!pkg.description || pkg.description.length < 40) fail('description should explain what the plugin does');
if (pkg.license !== 'MIT') warn(`license is ${pkg.license ?? 'missing'}`);
if (pkg.private) fail('package.json must not be private for a market listing');

// --- DSH installability (hard requirements of the curated list) -------------
if (!pkg.dsh || typeof pkg.dsh !== 'object') {
  fail('package.json must declare "dsh" (the curated list rejects packages without dsh.bundle)');
} else {
  const patch = pkg.dsh.bundle?.patch;
  if (typeof patch !== 'string' || !patch) fail('dsh.bundle.patch is required; dsh.client alone is not installable');
  else if (!exists(patch)) fail(`dsh.bundle.patch points to a missing file: ${patch}`);
  else if (!readText(patch).includes(pkg.name)) fail(`cordis.patch.yml does not reference ${pkg.name}`);
  if (pkg.dsh.client?.platform !== 'web') warn('dsh.client.platform should be "web"');
  if (!pkg.dsh.compatibility?.dsh) warn('dsh.compatibility.dsh is recommended');
  if (!Array.isArray(pkg.dsh.client?.inject) || pkg.dsh.client.inject.length === 0) fail('dsh.client.inject must list the client packages the bundle uses');
}

if (!Array.isArray(pkg.keywords) || !pkg.keywords.includes('dsh-plugin')) {
  fail('keywords must include "dsh-plugin" (required by the curated list)');
}
if (!pkg.files?.includes('cordis.patch.yml')) fail('files must ship cordis.patch.yml');
if (!pkg.files?.includes('LICENSE')) fail('files should ship LICENSE');

// --- dependency hygiene -----------------------------------------------------
const deps = pkg.dependencies ?? {};
const official = Object.keys(deps).filter((name) => name.startsWith('@deepseek-ai/'));
if (official.length) fail(`official packages must be peerDependencies, not dependencies: ${official.join(', ')}`);

const peers = pkg.peerDependencies ?? {};
for (const name of Object.keys(peers)) {
  if (name.startsWith('@deepseek-ai/') && !peers[name].includes('||')) {
    warn(`peer ${name}: use explicit || branches so rc versions are not silently excluded`);
  }
}

// --- host and client artifacts ---------------------------------------------
for (const entry of ['index.js', 'client.js']) {
  if (!nonEmpty(entry)) fail(`${entry} is missing`);
}
if (pkg.main && !exists(pkg.main)) fail(`main entry does not exist: ${pkg.main}`);
if (!pkg.exports?.['./client']) fail('exports["./client"] must expose the client entry');
if (nonEmpty('client.js')) {
  const bundle = readText('client.js');
  if (!bundle.includes('__ModuleLoader__.load')) fail('client.js is not wrapped in window.__ModuleLoader__.load');
  if (!bundle.includes(pkg.name)) fail(`client.js does not reference the plugin id ${pkg.name}`);
}

// --- market metadata --------------------------------------------------------
if (!repo) fail('repository.url is required so the curated registry can map releases to the repo');
else if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) fail(`repository.url looks unusual: ${pkg.repository.url}`);
if (!pkg.homepage) warn('homepage is missing');
if (!pkg.bugs?.url) warn('bugs.url is missing');

if (!nonEmpty('README.md')) fail('README.md is required for the market listing');
if (!nonEmpty('README.zh.md')) warn('README.zh.md is recommended (Chinese-first users)');
if (!nonEmpty('LICENSE')) fail('LICENSE is required');

const marketDir = 'market';
const marketFile = repo ? join(marketDir, `${repo.replace('/', '__')}.yml`) : null;
if (marketFile && !nonEmpty(marketFile)) fail(`${marketFile} is missing`);
else if (marketFile) {
  const text = readText(marketFile);
  if (!text.includes(`url: https://github.com/${repo}`)) fail('market entry url must be the plain GitHub repository URL');
  if (!text.includes(`name: ${repo}`)) fail('market entry name must be owner/repo');
  if (!/^\s+en: [^\n]+\.\s*$/m.test(text)) fail('market entry description.en must be one line ending with a period');
  if (!text.includes('tarball: https://github.com/')) fail('market entry should point tarball at a GitHub Release asset');
}
if (repo && marketFile) {
  const entry = readText(marketFile);
  if (entry.includes(': ')) {
    // A description value containing ": " must be quoted in YAML.
  }
}

// --- report -----------------------------------------------------------------
for (const msg of warnings) console.log(`[warn] ${msg}`);
for (const msg of failures) console.log(`[fail] ${msg}`);

const fatal = failures.length > 0 || (strict && warnings.length > 0);
if (fatal) {
  console.log(`\ncheck-package: ${failures.length} failure(s), ${warnings.length} warning(s)${strict ? ' (strict)' : ''}`);
  process.exit(1);
}
console.log(`\ncheck-package: ok (${warnings.length} warning(s))`);
