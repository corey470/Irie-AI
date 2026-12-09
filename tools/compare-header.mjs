// Side-by-side geometry comparison between the original capture and the app.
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
  const h = document.querySelector('header');
  const rect = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
  const items = [];
  for (const el of h.querySelectorAll('a,button,span')) {
    const t = el.textContent.trim();
    if (!t || t.length > 24) continue;
    if ([...el.children].some((c) => c.textContent.trim() === t)) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    items.push({ t: t.slice(0, 22), ...rect(el), fs: cs.fontSize, pad: cs.paddingLeft });
  }
  const main = document.querySelector('main');
  return {
    headerH: Math.round(h.getBoundingClientRect().height),
    headerPos: getComputedStyle(h).position,
    items: items.sort((a, b) => a.x - b.x),
    mainTop: main ? Math.round(main.getBoundingClientRect().top) : null,
    pageH: document.body.scrollHeight,
  };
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
  await s.send('Network.enable');
  await s.send('Network.clearBrowserCookies');
  await s.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  const out = {};
  for (const [name, url] of Object.entries(urls)) {
    await s.send('Page.navigate', { url });
    await sleep(2800);
    out[name] = await s.eval(PROBE);
  }

  console.log('ORIGINAL header:', out.original.headerH, out.original.headerPos, 'mainTop', out.original.mainTop, 'pageH', out.original.pageH);
  console.log('APP      header:', out.app.headerH, out.app.headerPos, 'mainTop', out.app.mainTop, 'pageH', out.app.pageH);
  console.log('\nORIGINAL items:');
  for (const i of out.original.items) console.log(`  ${i.t.padEnd(24)} x=${String(i.x).padStart(5)} w=${String(i.w).padStart(4)} fs=${i.fs} pad=${i.pad}`);
  console.log('\nAPP items:');
  for (const i of out.app.items) console.log(`  ${i.t.padEnd(24)} x=${String(i.x).padStart(5)} w=${String(i.w).padStart(4)} fs=${i.fs} pad=${i.pad}`);
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
