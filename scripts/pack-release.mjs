#!/usr/bin/env node
// Build the version-free release asset `dsh-ssh-remote.tgz` from the package's
// `files` allowlist. Used for the GitHub Release the market entry installs from.
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const asset = 'dsh-ssh-remote.tgz';

execSync('npm pack --silent', { cwd: root, stdio: 'inherit' });

const versioned = `dsh-ssh-remote-${pkg.version}.tgz`;
if (!existsSync(join(root, versioned))) {
  throw new Error(`npm pack did not produce ${versioned}`);
}
const target = join(root, asset);
copyFileSync(join(root, versioned), target);
unlinkSync(join(root, versioned));
console.log(`packed ${asset} (${pkg.name}@${pkg.version})`);
