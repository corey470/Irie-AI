// Compare the section rhythm of the original capture and the app homepage.
import fs from 'node:fs';

const port = process.argv[2] || '9333';
const urls = { original: process.argv[3], app: process.argv[4] };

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
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 600));
    return r.result?.value;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PROBE = `(() => {
  const rows = [];
  const main = document.querySelector('main') || document.body;
  for (const sec of main.querySelectorAll(':scope > section, :scope > div > section')) {
    const r = sec.getBoundingClientRect();
    const h = sec.querySelector('h1,h2');
    const p = sec.querySelector('p');
    rows.push({
      y: Math.round(r.top + window.scrollY),
      h: Math.round(r.height),
      head: h ? h.textContent.trim().slice(0, 42) : '',
      lead: p ? p.textContent.trim().slice(0, 42) : '',
    });
  }
  return { pageH: document.body.scrollHeight, rows };
})()`;

async function main() {
  const targets = await getJson('/json/list');
  const target = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  const s = new Session(ws);
  await s.send('Runtime.enable');
  await s.send('Page.enable');
  await s.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  const out = {};
  for (const [name, url] of Object.entries(urls)) {
    await s.send('Page.navigate', { url });
    await sleep(2800);
    out[name] = await s.eval(PROBE);
  }

  for (const [name, data] of Object.entries(out)) {
    console.log(`\n=== ${name.toUpperCase()} (pageH=${data.pageH}) ===`);
    for (const r of data.rows) {
      console.log(`  y=${String(r.y).padStart(5)} h=${String(r.h).padStart(5)}  ${r.head || r.lead}`);
    }
  }
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
