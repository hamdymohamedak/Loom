// Builds the whole site into .vitepress/dist: the latest release at the base, `next` at <base>next/, every other
// release at <base><version>/. Each release is composed first (website/ plus versioned/<version>/, see
// .vitepress/versions.mjs). LOOM_DOCS_BASE is the site root (default /).
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {compose, loadVersions, root, versionPath} from '../.vitepress/versions.mjs';

const data = loadVersions();
const dist = path.join(root, '.vitepress', 'dist');
const work = path.join(root, '.vitepress', '.versions');
const builds = [data.latest, 'next', ...data.order.filter(v => v !== data.latest)].map(version => ({
  version,
  at: version === 'next' ? 'next/' : versionPath(data, version),
}));
fs.rmSync(dist, {recursive: true, force: true});
for (const {version, at} of builds) {
  console.log(`\nbuilding ${version} at /${at}`);
  const src = path.join(work, version);
  if (version === 'next') {
    compose(data, 'next', src);
  } else {
    compose(data, version, src);
  }
  execFileSync('npx', ['vitepress', 'build'], {
    cwd: root,
    stdio: 'inherit',
    env: {...process.env, LOOM_DOCS_VERSION: version, LOOM_DOCS_PATH: at, LOOM_DOCS_OUT: path.join(dist, at), LOOM_DOCS_SRC: src},
  });
}
fs.rmSync(work, {recursive: true, force: true});
