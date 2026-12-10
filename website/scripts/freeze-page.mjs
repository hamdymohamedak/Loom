// Copies a page's current text into versioned/<version>/ for the versions named, so a change to the page in next does
// not reach them: node scripts/freeze-page.mjs <path under website/, e.g. guide/lists/reorder.md> <version...>
import fs from 'node:fs';
import path from 'node:path';
import {loadVersions, root} from '../.vitepress/versions.mjs';

const [page, ...versions] = process.argv.slice(2);
const data = loadVersions();
if (!page || versions.length === 0 || versions.some(v => !data.versions[v])) {
  console.error(`usage: node scripts/freeze-page.mjs <page.md> <version...>; versions: ${data.order.join(', ')}`);
  process.exit(1);
}
const from = path.join(root, page);
if (!fs.existsSync(from)) {
  console.error(`${page} is not a page of website/`);
  process.exit(1);
}
for (const v of versions) {
  const to = path.join(root, 'versioned', v, page);
  fs.mkdirSync(path.dirname(to), {recursive: true});
  fs.copyFileSync(from, to);
  console.log(`versioned/${v}/${page}`);
}
