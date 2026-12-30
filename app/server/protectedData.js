import fs from 'node:fs';
import path from 'node:path';
import {createCipheriv, createDecipheriv, randomBytes, randomUUID} from 'node:crypto';

// IRIE1 | 96-bit nonce | 128-bit authentication tag | encrypted UTF-8 JSON.
// The relative path binds the ciphertext to its purpose and, for fal, its owner.
const header = Buffer.from('IRIE1');
const root = path.resolve('data');
const fixed = new Set(['db.json', 'llm-settings.json', 'retell-settings.json', 'tts-settings.json',
  'calendar-settings.json', 'transportation-mia.json', 'calendar-sandbox.json', 'retell-pilot.json', 'private-draft-voice.json',
  'private-estimate-requests.json', 'private-draft-invites.json', 'mia-studio.json']);
const protectedName = name => fixed.has(name) || /^mia-clips-prj_[\w-]{12}\.json$/.test(name) || /^calendar-sandbox-[a-f0-9-]{36}\.json$/.test(name)
  || /^fal-connections\/[\w-]+\.json$/.test(name);

function key(value = process.env.IRIE_DATA_KEY) {
  if (value && /^[a-zA-Z0-9+/]{43}=$/.test(value)) {
    const bytes = Buffer.from(value, 'base64');
    if (bytes.toString('base64') === value) return bytes;
  }
  throw Error('Protected storage requires a base64-encoded 32-byte key.');
}

function context(file) {
  const name = path.relative(root, file).split(path.sep).join('/');
  if (!protectedName(name)) throw Error('Unknown protected store.');
  return Buffer.from('irie/data/v1/' + name);
}

function decode(file, raw, secret) {
  try {
    if (!raw.subarray(0,5).equals(header) || raw.length < 35) throw Error();
    const aes = createDecipheriv('aes-256-gcm', secret, raw.subarray(5,17), {authTagLength:16});
    aes.setAAD(context(file));
    aes.setAuthTag(raw.subarray(17,33));
    return Buffer.concat([aes.update(raw.subarray(33)), aes.final()]);
  } catch {
    throw Error('Cannot authenticate protected storage. Check the key, backup and migration status.');
  }
}

function parse(bytes) {
  try {
    const value = JSON.parse(bytes.toString('utf8'));
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch { /* JSON errors may include credentials. */ }
  throw Error('Invalid protected data.');
}

export function readProtected(file, fallback) {
  context(file);
  let raw;
  try { raw = fs.readFileSync(file); }
  catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
  return parse(decode(file, raw, key()));
}

export function writeProtected(file, value) {
  const nonce = randomBytes(12);
  const aes = createCipheriv('aes-256-gcm', key(), nonce);
  aes.setAAD(context(file));
  const encrypted = Buffer.concat([aes.update(JSON.stringify(value), 'utf8'), aes.final()]);
  const dir = path.dirname(file);
  fs.mkdirSync(dir, {recursive:true, mode:0o700});
  const tmp = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(tmp, Buffer.concat([header, nonce, aes.getAuthTag(), encrypted]),
      {flag:'wx', mode:0o600, flush:true});
    fs.renameSync(tmp, file);
    const fd = fs.openSync(dir, 'r');
    try { fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  } finally { fs.rmSync(tmp, {force:true}); }
}

function files() {
  const names = [];
  for (const prefix of ['', 'fal-connections']) {
    const dir = path.join(root, prefix);
    const stat = fs.lstatSync(dir, {throwIfNoEntry:false});
    if (!stat) continue;
    if (!stat.isDirectory()) throw Error('Invalid storage directory.');
    for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
      const name = prefix ? prefix + '/' + entry.name : entry.name;
      if (protectedName(name) && entry.isFile()) names.push(path.join(root,name));
      else if (prefix || protectedName(name.replace(/(?:\.[a-f0-9-]{36})?\.tmp$/, '')))
        throw Error('Resolve unexpected storage files or interrupted writes before continuing.');
    }
  }
  return names;
}

// Startup only accepts the active key. Migration runs offline with the writer stopped.
// Preflight every file before replacing any. A failed run can resume with the same keys.
export function checkStorage({legacy = false, rotate = false, apply = false} = {}) {
  const active = key();
  const previous = rotate && key(process.env.IRIE_PREVIOUS_DATA_KEY || '');
  if (previous && previous.equals(active)) throw Error('Choose a different rotation key.');
  const stores = files();
  const pending = [];
  function inspect(file) {
    const raw = fs.readFileSync(file);
    try { parse(decode(file,raw,active)); return null; }
    catch (error) {
      if (previous) return parse(decode(file,raw,previous));
      if (!legacy || !/^\s*\{/.test(raw.subarray(0,32).toString())) throw error;
      const value = parse(raw);
      const name = path.basename(file);
      const valid = name === 'db.json' ? ['users','projects','sessions'].every(k=>Array.isArray(value[k]))
        : name.startsWith('calendar-sandbox') ? Array.isArray(value.bookings)
        : path.basename(path.dirname(file)) === 'fal-connections' ? typeof value.apiKey === 'string'
        : name === 'transportation-mia.json' ? Boolean(value.agentId)
        : Object.values(value).every(v=>v && typeof v === 'object' && !Array.isArray(v));
      if (!valid) throw Error('Unexpected legacy store structure.');
      return value;
    }
  }
  for (const file of stores) if (inspect(file)) pending.push(file);
  if (apply) for (const file of pending) {
    const value = inspect(file);
    if (!value) continue;
    writeProtected(file,value);
    if (JSON.stringify(readProtected(file)) !== JSON.stringify(value)) throw Error('Migration verification failed.');
  }
  return {checked:stores.length, pending:apply ? 0 : pending.length, rewritten:apply ? pending.length : 0};
}
