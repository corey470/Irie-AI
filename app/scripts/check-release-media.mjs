import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { supportEmail, supportLink } from '../src/lib/support.js';

const manifest = JSON.parse(readFileSync(new URL('../../docs/media-manifest.json', import.meta.url)));
const root = process.argv[2] || 'public';
const files = ['site-images','showcase','audio/hero'].flatMap(dir =>
  readdirSync(join(root,dir),{recursive:true,withFileTypes:true})
    .filter(entry=>entry.isFile()).map(entry=>join(entry.parentPath,entry.name).slice(root.length+1)));
const sha = path => createHash('sha256').update(readFileSync(join(root,path))).digest('hex');
const retired = new Set(manifest.files.flatMap(asset => asset.previous ? [asset.previous] : []));
assert.deepEqual(files.sort(),manifest.files.map(asset=>asset.path).sort());
const seen = new Set();
for (const {path, hash, source} of manifest.files) {
  const digest=sha(path);
  assert(!retired.has(digest), 'Prelaunch asset returned at '+path);
  assert.equal(digest,hash,'Update provenance after checking '+path);
  assert(source && !seen.has(digest),'Missing source or duplicate at '+path);
  seen.add(digest);
}
assert.equal(supportEmail,'irieai@irielaunch.com');
assert.equal(supportLink,'mailto:'+supportEmail);
console.log('Verified '+files.length+' distinct demo files and the support address in '+root);
