// Post-build step: the bundle is IIFE (classic script), but Vite still emits
// <script type="module"> in dist/index.html. A classic script tag is correct
// for an IIFE bundle and is required for the file:// offline asset in the
// Android WebView (module scripts are blocked from file:// in some WebViews)
// and for jsdom headless UI tests. Run via `npm run build`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const htmlPath = path.join(dist, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
const before = html;
html = html.replace(/<script type="module" crossorigin src="/g, '<script src="');
if (html === before) {
  console.error('fix-dist: no <script type="module"> tag found in dist/index.html');
  process.exit(1);
}
fs.writeFileSync(htmlPath, html);
console.log('fix-dist: dist/index.html now loads the bundle as a classic script');
