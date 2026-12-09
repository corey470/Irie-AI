// Render the SVG mark to PNG favicons at exact sizes, using a local Chrome.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || '.');
const publicDir = path.join(root, 'public');
const port = process.argv[3] || '9333';
const base = process.argv[4] || 'http://127.0.0.1:4310';

const targets = [
  { size: 512, file: 'irie-icon.png' },
  { size: 180, file: 'apple-icon.png' },
];

async function getJson(path) {
  const r = await fetch(`http://127.0.0.1:${port}${path}`);
  return r.json();
}

class Session {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

const targets_ = await getJson('/json/list');
const target = targets_.find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
const s = new Session(ws);
await s.send('Page.enable');

for (const t of targets) {
  await s.send('Emulation.setDeviceMetricsOverride', {
    width: t.size,
    height: t.size,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await s.send('Page.navigate', { url: `${base}/__icon.html` });
  await new Promise((r) => setTimeout(r, 1200));
  const shot = await s.send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: false,
    clip: { x: 0, y: 0, width: t.size, height: t.size, scale: 1 },
  });
  const out = path.join(publicDir, t.file);
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log(`${t.file}  ${t.size}×${t.size}  ${fs.statSync(out).size} bytes`);
}

// Clean up the scratch page.
try {
  fs.unlinkSync(path.join(publicDir, '__icon.html'));
} catch {
  /* already gone */
}
process.exit(0);
