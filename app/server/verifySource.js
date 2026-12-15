import {specialDesign} from '../shared/specialDesign.js';
import {canCompose} from '../shared/components.js';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { unzipSync } from 'fflate';
import { sourceArchive } from './sourceArchive.js';

export const hashHtml = html => createHash('sha256').update(html).digest('hex');

// Only run our own fixed renderer built from trusted server files. There is no
// upload, path, script or arbitrary archive argument. Customer content is JSON.
export async function verifySource(site, html, signal, capture) {
  if ((!canCompose(site) && !specialDesign(site)) || Buffer.byteLength(html) > 24*1024*1024) {
    throw Object.assign(new Error('Choose an editable Studio page with less than 24 MB of embedded content.'),{code:'review_failed'});
  }
  signal?.throwIfAborted();
  const dir = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()),'irie-rebuild-'));
  try {
    const archive=sourceArchive(site,html);
    const files = unzipSync(archive);
    const expected = Buffer.from(html);
    if (!expected.equals(files['index.html'])) throw Error();
    for (const [name,bytes] of Object.entries(files)) {
      if (name === 'index.html') continue; // The build must produce a new document.
      const target = path.resolve(dir,name);
      if (!target.startsWith(dir+path.sep)) throw Error();
      await fs.mkdir(path.dirname(target),{recursive:true});
      await fs.writeFile(target,bytes,{flag:'wx'});
    }
    signal?.throwIfAborted();
    const output = path.join(dir,'index.html');
    await new Promise((resolve,reject)=>{
      const child = execFile(process.execPath,['--permission','--allow-fs-read='+dir,'--allow-fs-write='+output,
        '--max-old-space-size=192','build.mjs'],{cwd:dir,env:{},timeout:12000,maxBuffer:8192,killSignal:'SIGKILL'},
        error=>{ signal?.removeEventListener('abort',stop); error ? reject(error) : resolve(); });
      const stop = () => child.kill('SIGKILL');
      signal?.addEventListener('abort',stop,{once:true});
    });
    if (!expected.equals(await fs.readFile(output))) throw Error();
    capture?.(archive);
    return {sha256:hashHtml(html),bytes:expected.length};
  } catch {
    signal?.throwIfAborted();
    throw Object.assign(new Error('The editable source could not reproduce the page. Your draft is unchanged.'),{code:'review_failed'});
  } finally {
    await fs.rm(dir,{recursive:true,force:true});
  }
}
