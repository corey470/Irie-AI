// Manual refresh only. No GitHub or GetDesign requests at render or build time.
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {parse} from 'yaml';

const revision = 'f263c872e7ca1d41581cfee762df0017ce9018cc';
const hashes = {
  airbnb: 'add34130d67209ad105346d60fe2b290728b9711683969db4b7760e29477a5fe',
  apple: '83fbc614443a9b3d7569e9956a43e7b8740f9d0f939f58b8154f7a7cec3002b2',
  figma: '716ce8431f47eb8b8135552710e3c4d538bccccf1202e4ceac5428c9aada9972',
  ibm: '46f6fd65b5e7524fed1133b9b3c0dd619f9a0f145fbb2b87f3675c701a88f3bd',
  'linear.app': '30bd30e72c48a16e4bdbd010f2d1c85fab657c6fae3cc85389399aab10f9cb5f',
  nike: 'd2a3d363665839e2ddc15c91b8a9f3e92b1962ff55a7ca5d964ab3bb88b8186c',
  oura: '8674dbeb48bf7e3ff5271e79a6222084118ba1630db4a2199d1492568850fa08',
};
function pixels(value) {
  if (!/^\d{1,2}px$/.test(value)) throw Error('Invalid spacing');
  return parseInt(value, 10);
}
const profiles = {};
for (const [name, checksum] of Object.entries(hashes)) {
  const url = 'https://raw.githubusercontent.com/VoltAgent/awesome-design-md/'+revision+'/design-md/'+name+'/DESIGN.md';
  const data = process.argv[2] ? await readFile(process.argv[2]+'/'+name+'.md') :
    Buffer.from(await (await fetch(url, {signal:AbortSignal.timeout(15000)})).arrayBuffer());
  if (createHash('sha256').update(data).digest('hex') !== checksum) throw Error('Review upstream changes for '+name);
  const front = parse(data.toString().split('---')[1], {maxAliasCount:0});
  if (front.license) throw Error('Review file license for '+name);
  const {spacing,rounded,typography} = front;
  const {lineHeight} = Object.values(typography)[0];
  if (!Number.isFinite(lineHeight) || lineHeight < .85 || lineHeight > 1.5) throw Error('Invalid display leading');
  profiles[name] = {section: spacing.section ? pixels(spacing.section) : 2*pixels(spacing.xl),
    inset:pixels(spacing.lg), radius:pixels(rounded.md), lineHeight};
}
await writeFile(new URL('../server/openDesignProfiles.json',import.meta.url),
  JSON.stringify({source:'VoltAgent/awesome-design-md',revision,profiles},null,2)+'\n');
