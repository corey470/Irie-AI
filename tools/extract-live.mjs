#!/usr/bin/env node
// Extract the human-readable copy and section structure from a Next.js RSC
// payload embedded in a captured page.
import fs from 'node:fs';

const file = process.argv[2];
const html = fs.readFileSync(file, 'utf8');

// Pull every "children":"..." string out of the RSC payload.
const texts = [];
const re = /\\"children\\":\\"((?:[^"\\]|\\.)*?)\\"/g;
let m;
while ((m = re.exec(html))) {
  let t = m[1];
  t = t
    .replace(/\\"/g, '"')
    .replace(/\\n/g, '\n')
    .replace(/\\u0026/g, '&')
    .replace(/\\u003c/g, '<')
    .replace(/\\u003e/g, '>')
    .replace(/\\\\/g, '\\');
  if (t && !/^\$/.test(t) && t.length > 1 && !/^[a-zA-Z0-9_/.-]+\$/.test(t)) texts.push(t);
}

// Also grab className groupings to infer structure.
const classes = [];
const cre = /\\"className\\":\\"((?:[^"\\]|\\.)*?)\\"/g;
while ((m = cre.exec(html))) {
  classes.push(m[1].replace(/\\"/g, '"').replace(/\\u0026/g, '&'));
}

const seen = new Set();
const out = [];
for (const t of texts) {
  const k = t.trim();
  if (!k || seen.has(k)) continue;
  seen.add(k);
  out.push(k);
}

console.log('--- COPY ---');
for (const t of out) console.log(t.replace(/\n/g, ' ⏎ '));
console.log('\n--- SECTION CLASSES (unique) ---');
const cseen = new Set();
for (const c of classes) {
  if (cseen.has(c)) continue;
  cseen.add(c);
  console.log(c);
}
