#!/usr/bin/env node
/* Build the native app bundle (www/) for Capacitor — works on Windows,
   macOS and Linux (the old `mkdir -p && cp …` script failed in cmd.exe).

   Copies exactly the files the app references, preserving their paths, then
   VERIFIES that every local reference in index.html, sw.js and the manifest
   resolves inside www/. If anything is missing it fails loudly — e.g. the
   old script put the Amiri fonts in www/fonts/ while index.html loads them
   from ./assets/fonts/, so the store apps would have shown the Qur'an in a
   fallback system font. */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'www');

const FILES = [
  'index.html', 'privacy.html', 'sw.js', 'manifest.webmanifest', 'styles.css',
  'vendor/vue.global.prod.js',
  'assets/fonts/amiri-400.ttf', 'assets/fonts/amiri-700.ttf', 'assets/fonts/amiri-quran.ttf',
  'assets/icon.png', 'assets/adaptive-icon.png', 'assets/favicon.png',
  'assets/makers-mark.png', 'assets/splash-icon.png',
  'apple-touch-icon.png', 'apple-touch-icon-precomposed.png', 'favicon.png',
];

fs.rmSync(OUT, { recursive: true, force: true });
for (const f of FILES) {
  const src = path.join(ROOT, f);
  if (!fs.existsSync(src)) { console.error('MISSING SOURCE FILE: ' + f); process.exit(1); }
  const dst = path.join(OUT, f);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

// Every local path the app references must exist inside www/.
const refs = new Set();
const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
const htmlRef = /(?:src|href)=["']\.\/([^"'#?]+)["']|url\(['"]?\.\/([^'")?#]+)/g;
for (const m of html.matchAll(htmlRef)) refs.add(m[1] || m[2]);
const sw = fs.readFileSync(path.join(OUT, 'sw.js'), 'utf8');
for (const m of sw.matchAll(/'\.\/([^']+)'/g)) refs.add(m[1]);
const manifest = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.webmanifest'), 'utf8'));
for (const icon of manifest.icons || []) refs.add(icon.src.replace(/^\.\//, ''));

const missing = [...refs].filter((r) => r && !fs.existsSync(path.join(OUT, r)));
if (missing.length) {
  console.error('www/ is missing files the app references:\n  ' + missing.join('\n  '));
  process.exit(1);
}
const kb = FILES.reduce((n, f) => n + fs.statSync(path.join(OUT, f)).size, 0) / 1024;
console.log('www/ built: ' + FILES.length + ' files, ' + Math.round(kb) + ' KB. All ' + refs.size + ' local references resolve.');
