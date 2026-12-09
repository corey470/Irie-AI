// Compare the live app's homepage geometry against the original capture.
import fs from 'node:fs';

const port = process.argv[2] || '9333';
const live = process.argv[3] || 'http://127.0.0.1:4310';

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
  const pick = (el) => {
    if (!el) return null;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { text: el.textContent.trim().slice(0, 50), size: cs.fontSize, weight: cs.fontWeight, lh: cs.lineHeight, tracking: cs.letterSpacing, color: cs.color, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
  };
  const h1 = document.querySelector('h1');
  const header = document.querySelector('header');
  const logo = header && header.querySelector('span.text-heading, .text-heading');
  const navBtn = [...document.querySelectorAll('header button, header nav a')].find(b => /Products/.test(b.textContent));
  const signup = [...document.querySelectorAll('header a, header button')].find(b => /Sign up|Log in/.test(b.textContent));
  const composer = document.querySelector('.r-composer');
  const h2s = [...document.querySelectorAll('h2')].map(pick);
  return {
    h1: pick(h1),
    logo: pick(logo),
    navBtn: pick(navBtn),
    signup: pick(signup),
    composer: composer ? { x: Math.round(composer.getBoundingClientRect().left), w: Math.round(composer.getBoundingClientRect().width), h: Math.round(composer.getBoundingClientRect().height) } : null,
    headerH: header ? Math.round(header.getBoundingClientRect().height) : null,
    h2s: h2s.slice(0, 6),
    bodyFont: getComputedStyle(document.body).fontFamily.split(',')[0],
    bodyBg: getComputedStyle(document.body).backgroundColor,
    maxWidth: (() => { const m = document.querySelector('.max-w-\\\\[1304px\\\\]'); return m ? Math.round(m.getBoundingClientRect().width) : null; })(),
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
  await s.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await s.send('Page.navigate', { url: live });
  await sleep(2500);
  const out = await s.eval(PROBE);
  console.log(JSON.stringify(out, null, 2));
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
