// Render one site per template in the browser and report layout metrics.
import fs from 'node:fs';

const port = process.argv[2] || '9333';
const base = process.argv[3] || 'http://127.0.0.1:4310';

async function getJson(path) {
  const r = await fetch(`http://127.0.0.1:${port}${path}`);
  return r.json();
}

class Session {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = [];
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      } else if (msg.method) for (const h of this.handlers) h(msg);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(fn) { this.handlers.push(fn); }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 600));
    return r.result?.value;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const slugs = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
  const targets = await getJson('/json/list');
  const target = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  const s = new Session(ws);
  const errors = [];
  s.on((msg) => {
    if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(String(msg.params.exceptionDetails?.exception?.description || '').slice(0, 200));
    }
  });
  await s.send('Runtime.enable');
  await s.send('Page.enable');
  await s.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

  for (const { template, slug } of slugs) {
    await s.send('Page.navigate', { url: `${base}/s/${slug}` });
    await sleep(1500);
    const m = await s.eval(`(() => {
      const docW = document.documentElement.clientWidth;
      const over = [...document.querySelectorAll('body *')].filter(el => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed') return false;
        if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') return false;
        let p = el.parentElement, scrollable = false;
        while (p && p !== document.body) { const pc = getComputedStyle(p); if (pc.overflowX === 'auto' || pc.overflowX === 'scroll' || pc.overflowX === 'hidden') { scrollable = true; break; } p = p.parentElement; }
        if (scrollable) return false;
        return r.right > docW + 2 || r.left < -2;
      });
      const h1 = document.querySelector('h1');
      return {
        h1: h1?.textContent?.slice(0,44),
        h1Font: h1 ? getComputedStyle(h1).fontFamily.split(',')[0] : null,
        h1Size: h1 ? getComputedStyle(h1).fontSize : null,
        bg: getComputedStyle(document.body).backgroundColor,
        accent: (() => { const a=[...document.querySelectorAll('*')].map(e=>getComputedStyle(e).backgroundColor).find(c=>c&&c!=='rgba(0, 0, 0, 0)'&&c!=='rgb(251, 251, 251)'); return a; })(),
        sections: document.querySelectorAll('section').length,
        h: document.body.scrollHeight,
        overflow: over.length,
        firstOverflow: over.slice(0,2).map(e=>e.tagName+':'+String(e.className).slice(0,40)),
      };
    })()`);
    console.log(`${template.padEnd(12)} h=${String(m.h).padStart(5)} sec=${String(m.sections).padStart(2)} overflow=${m.overflow} font=${String(m.h1Font).padEnd(20)} bg=${m.bg} accent=${m.accent} h1="${m.h1}"`);
    if (m.overflow) console.log('   ', m.firstOverflow);
  }
  console.log('exceptions:', errors.length ? errors.slice(0, 5) : 'none');
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
