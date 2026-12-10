// Builds the whole site: the latest release at the base, `next` at <base>next/, every other version at <base><version>/.
// Environment: LOOM_DOCS_BASE (the site root, default /), LOOM_DOCS_ORIGIN (https://<owner>.github.io, for the version
// switcher's links; without it the switcher is left out). Output: .vitepress/dist, ready to publish.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, '.vitepress', 'dist');
const versions = JSON.parse(fs.readFileSync(path.join(root, 'versions.json'), 'utf8'));
const builds = [
  {version: versions[0], at: ''},
  {version: 'next', at: 'next/'},
  ...versions.slice(1).map(version => ({version, at: `${version}/`})),
];
fs.rmSync(dist, {recursive: true, force: true});
for (const {version, at} of builds) {
  console.log(`\nbuilding ${version} at /${at}`);
  execFileSync('npx', ['vitepress', 'build'], {
    cwd: root,
    stdio: 'inherit',
    env: {...process.env, LOOM_DOCS_VERSION: version, LOOM_DOCS_PATH: at, LOOM_DOCS_OUT: path.join(dist, at)},
  });
}
