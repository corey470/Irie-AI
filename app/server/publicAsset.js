import fs from 'node:fs';
import path from 'node:path';

// Local development can have an older dist/ from another revision.
// The runtime image only contains dist/. Callers must allowlist the asset.
export function publicAsset(relative) {
  const source=new URL('../public/'+relative.replace(/^\//,''),import.meta.url);
  return fs.readFileSync(fs.existsSync(source)?source:path.join(process.cwd(),'dist',relative));
}
