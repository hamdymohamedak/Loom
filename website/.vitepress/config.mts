import fs from 'node:fs';
import path from 'node:path';
import {defineConfig} from 'vitepress';
import {sourceLinks} from './sourceLinks.mts';
import {sidebar as nextSidebar} from './sidebar.mjs';

// Served from https://streetwriters.github.io/<repository>/ on GitHub Pages (docs.yml sets the base from the repository name); `/` for local dev and preview.
const siteBase = process.env.LOOM_DOCS_BASE ?? '/';

// Versions: `main`'s pages are the unreleased docs ("next"); a release keeps a snapshot in versioned/<version>/
// (scripts/snapshot-version.mjs) and versions.json lists them newest first. scripts/build-versions.mjs builds each one
// (LOOM_DOCS_VERSION) under its own path (LOOM_DOCS_PATH); without them this is the plain `next` site at the base.
const root = path.resolve(__dirname, '..');
const versions: string[] = JSON.parse(fs.readFileSync(path.join(root, 'versions.json'), 'utf8'));
const version = process.env.LOOM_DOCS_VERSION ?? 'next';
const base = siteBase + (process.env.LOOM_DOCS_PATH ?? '');
const origin = process.env.LOOM_DOCS_ORIGIN ?? '';
const snapshot = version !== 'next';
const sidebar = snapshot
  ? JSON.parse(fs.readFileSync(path.join(root, 'versioned', version, 'sidebar.json'), 'utf8'))
  : nextSidebar;
const versionItems = [
  {text: 'next (unreleased)', link: `${origin}${siteBase}next/`},
  ...versions.map((v, i) => ({text: i === 0 ? `${v} (latest)` : v, link: `${origin}${siteBase}${i === 0 ? '' : v + '/'}`})),
];

export default defineConfig({
  base,
  srcDir: snapshot ? `versioned/${version}` : '.',
  srcExclude: ['versioned/**'],
  outDir: process.env.LOOM_DOCS_OUT ?? '.vitepress/dist',
  // Snapshots share the site's public files (the logo, favicon and images).
  vite: {publicDir: path.join(root, 'public')},
  title: 'Loom',
  description: 'A faster renderer for React Native: instant updates, unchanged libraries, and JavaScript on the thread you choose.',
  cleanUrls: true,
  markdown: {config: md => sourceLinks(md)},
  lastUpdated: true,
  head: [
    ['link', {rel: 'preconnect', href: 'https://fonts.googleapis.com'}],
    ['link', {rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: ''}],
    ['link', {rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Geist:wght@400..900&family=Geist+Mono:wght@400..700&display=swap'}],
    ['link', {rel: 'icon', type: 'image/png', href: `${base}favicon.png`}],
    ['meta', {property: 'og:image', content: `${base}social-preview.png`}],
    ['meta', {name: 'theme-color', content: '#61DAFB'}],
  ],
  themeConfig: {
    logo: '/logo.svg',
    siteTitle: 'Loom',
    nav: [
      {text: 'Docs', link: '/guide/start/what-is-loom'},
      {text: 'API Reference', link: '/reference/configuration'},
      {text: 'Architecture', link: '/architecture/overview'},
      {text: 'Benchmarks', link: '/benchmarks'},
      ...(origin !== '' ? [{text: version, items: versionItems}] : []),
    ],
    socialLinks: [{icon: 'github', link: 'https://github.com/streetwriters/Loom'}],
    sidebar,
    search: {provider: 'local'},
    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Loom is not affiliated with Meta. React Native is a trademark of Meta Platforms, Inc.',
    },
  },
});