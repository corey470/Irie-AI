// Verify each product landing page's CTA reaches the builder with the
// right project kind.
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
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500));
    return r.result?.value;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(...a);

const PAGES = [
  { path: '/ai-receptionist-builder', kind: 'agent' },
  { path: '/ai-website-builder', kind: 'website' },
  { path: '/talking-websites', kind: 'both' },
  { path: '/retell-ai-builder', kind: 'agent' },
  { path: '/integrations', kind: 'agent' },
];

async function main() {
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
  await s.send('Network.enable');
  await s.send('Network.clearBrowserCookies');
  await s.send('Storage.clearDataForOrigin', { origin: base, storageTypes: 'all' }).catch(() => {});
  await s.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  let pass = 0;
  let fail = 0;

  for (const page of PAGES) {
    // 1. Find the product's primary CTA link.
    await s.send('Page.navigate', { url: `${base}${page.path}` });
    await sleep(2200);
    const cta = await s.eval(`(() => {
      const a=[...document.querySelectorAll('a')].find(x=>/Start your build|Start free/.test(x.textContent) && x.getAttribute('href')?.includes('kind='));
      return a ? a.getAttribute('href') : null;
    })()`);
    if (!cta) {
      log(`FAIL ${page.path}: no kind-carrying CTA`);
      fail++;
      continue;
    }
    if (!cta.includes(`kind=${page.kind}`)) {
      log(`FAIL ${page.path}: CTA ${cta} expected kind=${page.kind}`);
      fail++;
      continue;
    }

    // 2. Follow it. Anonymous visitors land on signup carrying the kind.
    await s.send('Page.navigate', { url: `${base}${cta}` });
    await sleep(2000);
    const onSignup = await s.eval('location.pathname');
    const signupKind = await s.eval(`new URLSearchParams(location.search).get('kind')`);

    // 3. Sign up and confirm the builder opens on the right kind.
    const email = `pc${Date.now()}${Math.random().toString(36).slice(2, 6)}@studio.com`;
    await s.eval(`(() => {
      const set=(el,v)=>{const p=Object.getOwnPropertyDescriptor(el.constructor.prototype,'value').set;p.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));};
      const i=[...document.querySelectorAll('input')].find(x=>x.type==='email');
      const pw=[...document.querySelectorAll('input')].find(x=>x.type==='password');
      if(i) set(i,${JSON.stringify(email)});
      if(pw) set(pw,'tender-pc-123');
      return 'ok';
    })()`);
    await sleep(200);
    await s.eval(`[...document.querySelectorAll('button')].find(b=>/Create account/.test(b.textContent)).click()`);
    await sleep(2400);

    const newProjectUrl = await s.eval('location.pathname + location.search');
    const preselected = await s.eval(`(() => {
      const btns=[...document.querySelectorAll('button')];
      const pressed=btns.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.textContent.trim().split('\\n')[0]);
      return pressed;
    })()`);

    const expectedLabel =
      page.kind === 'both'
        ? 'A talking website'
        : page.kind === 'website'
          ? 'A website'
          : 'An AI receptionist';
    const ok = preselected.some((p) => p.includes(expectedLabel));
    if (ok) {
      log(`ok   ${page.path.padEnd(26)} CTA=${cta.padEnd(34)} builder kind=${preselected.join('/')}`);
      pass++;
    } else {
      log(`FAIL ${page.path}: expected "${expectedLabel}" pressed, got [${preselected.join(', ')}] (${newProjectUrl})`);
      fail++;
    }
  }

  log(`\n${pass} passed, ${fail} failed`);
  log('console errors:', errors.length ? errors.slice(0, 4) : 'none');
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error('FAILED', e); process.exit(1); });
