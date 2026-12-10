// Keeps a copy of the current docs as a release's docs: node scripts/snapshot-version.mjs <version> [--force]
// <version> is the React Native minor the Loom line is locked to (0.89). The pages go to versioned/<version>/ with
// the sidebar as sidebar.json, and versions.json lists the version (newest first, so the first entry is the latest).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [version, ...flags] = process.argv.slice(2);
if (!version || !/^\d+\.\d+$/.test(version)) {
  console.error('usage: node scripts/snapshot-version.mjs <version, e.g. 0.89> [--force]');
  process.exit(1);
}
const target = path.join(root, 'versioned', version);
if (fs.existsSync(target)) {
  if (!flags.includes('--force')) {
    console.error(`versioned/${version} exists; pass --force to replace it`);
    process.exit(1);
  }
  fs.rmSync(target, {recursive: true});
}
fs.mkdirSync(target, {recursive: true});
for (const entry of ['guide', 'reference', 'architecture', 'benchmarks.md', 'index.md']) {
  fs.cpSync(path.join(root, entry), path.join(target, entry), {recursive: true});
}
const {sidebar} = await import(pathToFileURL(path.join(root, '.vitepress', 'sidebar.mjs')).href);
fs.writeFileSync(path.join(target, 'sidebar.json'), JSON.stringify(sidebar, null, 2) + '\n');

const file = path.join(root, 'versions.json');
const versions = JSON.parse(fs.readFileSync(file, 'utf8')).filter(v => v !== version);
versions.push(version);
versions.sort((a, b) => {
  const [am, an] = a.split('.').map(Number);
  const [bm, bn] = b.split('.').map(Number);
  return bm - am || bn - an;
});
fs.writeFileSync(file, JSON.stringify(versions) + '\n');
console.log(`versioned/${version} written; versions: ${versions.join(', ')}`);
