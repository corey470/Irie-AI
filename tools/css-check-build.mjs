#!/usr/bin/env node
// Verify that every literal Tailwind class used in src/ exists in the built CSS bundle.
// A class "c" appears in CSS as the selector "." + cssEscape(c).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || 'src');
const dist = path.resolve(process.argv[3] || 'dist');

const cssDir = path.join(dist, 'assets');
const cssFile = fs.readdirSync(cssDir).find((f) => f.endsWith('.css'));
if (!cssFile) {
  console.error('No CSS bundle found in dist/assets — run the build first.');
  process.exit(2);
}
let css = fs.readFileSync(path.join(cssDir, cssFile), 'utf8');

// The motion system ships as a runtime string injected by the renderer, so
// its classes are not in the CSS bundle. It is still shipped CSS — include it.
// shared/ sits beside src/ and dist/ inside the app folder.
const motionModule = path.resolve(path.dirname(dist), 'shared', 'siteMotion.js');
if (fs.existsSync(motionModule)) {
  const source = fs.readFileSync(motionModule, 'utf8');
  const match = source.match(/export const MOTION_CSS = `([\s\S]*?)`;/);
  if (match) css += '\n' + match[1];
}

// CSS.escape for the characters Tailwind emits.
function cssEscape(name) {
  let out = '';
  for (const ch of name) {
    const code = ch.codePointAt(0);
    if (code === 0) out += '�';
    else if (code >= 0x30 && code <= 0x39) out += ch; // 0-9
    else if (code >= 0x41 && code <= 0x5a) out += ch; // A-Z
    else if (code >= 0x61 && code <= 0x7a) out += ch; // a-z
    else if (code >= 0x80 || ch === '-' || ch === '_') out += ch;
    else if (code === 0x00) out += '�';
    else out += '\\' + ch;
  }
  return out;
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.jsx?$/.test(e.name)) out.push(p);
  }
  return out;
}

function literalClasses(src) {
  const out = new Set();
  for (const m of src.matchAll(/className\s*=\s*"([^"]*)"/g)) {
    for (const c of m[1].split(/\s+/)) if (c) out.add(c);
  }
  for (const m of src.matchAll(/className\s*=\s*\{\s*['"]([^'"]*)['"]\s*\}/g)) {
    for (const c of m[1].split(/\s+/)) if (c) out.add(c);
  }
  for (const m of src.matchAll(/className\s*=\s*\{\s*`([^`]*)`\s*\}/g)) {
    const body = m[1].replace(/\$\{[^}]*\}/g, ' ');
    for (const c of body.split(/\s+/)) if (c) out.add(c);
  }
  for (const m of src.matchAll(/`([a-z0-9:[\]\-\/_. ]+)`/g)) {
    if (!/^[a-z0-9:[\]\-\/_. ]+$/.test(m[1])) continue;
    for (const c of m[1].split(/\s+/)) if (c) out.add(c);
  }
  for (const m of src.matchAll(/\bcls\w*\(\s*'([^']*)'/g)) {
    for (const c of m[1].split(/\s+/)) if (c) out.add(c);
  }
  return out;
}

const missing = new Map();
for (const file of walk(root)) {
  const src = fs.readFileSync(file, 'utf8');
  for (const c of literalClasses(src)) {
    const selector = '.' + cssEscape(c);
    if (!css.includes(selector)) {
      if (!missing.has(c)) missing.set(c, []);
      missing.get(c).push(path.relative(process.cwd(), file));
    }
  }
}

if (!missing.size) {
  console.log('All literal classes present in the built CSS.');
} else {
  for (const [c, fs_] of [...missing.entries()].sort()) {
    console.log(`${c}  <- ${[...new Set(fs_)].join(', ')}`);
  }
  console.log(`\n${missing.size} missing class(es).`);
  process.exit(1);
}
