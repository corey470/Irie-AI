#!/usr/bin/env node
// Check that every literal Tailwind-ish class used in src/ exists in the built stylesheet.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || 'src');
const cssFiles = fs
  .readdirSync(path.join(root, 'styles'))
  .filter((f) => f.endsWith('.css'))
  .map((f) => path.join(root, 'styles', f));
const css = cssFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');

const names = new Set();
for (const m of css.matchAll(/\.((?:[^\s{,:>+~[\]()"'\\]|\\.)+)/g)) {
  const n = m[1].replace(/\\/g, '');
  if (/^[-_a-zA-Z0-9[\]#%().,/:!]+$/.test(n)) names.add(n);
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.jsx?$/.test(e.name)) out.push(p);
  }
  return out;
}

// Pull literal class strings out of JSX className attributes and template literals.
function literalClasses(src) {
  const out = new Set();
  // className="..." (possibly multi-line)
  for (const m of src.matchAll(/className\s*=\s*"([^"]*)"/g)) {
    for (const c of m[1].split(/\s+/)) if (c) out.add(c);
  }
  // className={'...'} and className={"..."}
  for (const m of src.matchAll(/className\s*=\s*\{\s*['"]([^'"]*)['"]\s*\}/g)) {
    for (const c of m[1].split(/\s+/)) if (c) out.add(c);
  }
  // className={`...`} — take literal chunks, drop ${...} expressions
  for (const m of src.matchAll(/className\s*=\s*\{\s*`([^`]*)`\s*\}/g)) {
    const body = m[1].replace(/\$\{[^}]*\}/g, ' ');
    for (const c of body.split(/\s+/)) if (c) out.add(c);
  }
  // Any template literal that looks like a class list: `px-4 py-2`
  for (const m of src.matchAll(/`([a-z0-9:[\]\-\/_. ]+)`/g)) {
    const body = m[1];
    if (!/^[a-z0-9:[\]\-\/_. ]+$/.test(body)) continue;
    for (const c of body.split(/\s+/)) if (c) out.add(c);
  }
  // class names passed through clsx-like helper: cls('a b', cond && 'c')
  for (const m of src.matchAll(/\bcls\w*\(\s*'([^']*)'/g)) {
    for (const c of m[1].split(/\s+/)) if (c) out.add(c);
  }
  return out;
}

const files = walk(root);
const missing = new Map();

for (const file of files) {
  const src = fs.readFileSync(file, 'utf8');
  for (const c of literalClasses(src)) {
    if (!names.has(c)) {
      if (!missing.has(c)) missing.set(c, []);
      missing.get(c).push(path.relative(process.cwd(), file));
    }
  }
}

if (!missing.size) {
  console.log('All literal classes present.');
} else {
  const sorted = [...missing.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  for (const [c, fs_] of sorted) console.log(`${c}  <- ${[...new Set(fs_)].join(', ')}`);
  console.log(`\n${sorted.length} missing class(es).`);
}
