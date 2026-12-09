// Layout + style probes for the Tender app, run over CDP.
import fs from 'node:fs';

const port = process.argv[2] || '9333';
const planPath = process.argv[3];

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
      } else if (msg.method) {
        for (const h of this.handlers) h(msg);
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
  on(fn) { this.handlers.push(fn); }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true,
    });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 700));
    return r.result?.value;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const OVERFLOW_PROBE = `(() => {
  const docW = document.documentElement.clientWidth;
  const bad = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > docW + 2 || r.left < -2) {
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') continue;
      bad.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.className && el.className.baseVal !== undefined ? el.className.baseVal : String(el.className || '')).slice(0, 90),
        left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width),
      });
    }
  }
  return { docW, scrollW: document.documentElement.scrollWidth, bad: bad.slice(0, 12), total: bad.length };
})()`;

async function main() {
  const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
  const targets = await getJson('/json/list');
  let target = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  const s = new Session(ws);
  const consoleErrors = [];
  s.on((msg) => {
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push((msg.params.args || []).map((a) => a.value || a.description || '').join(' ').slice(0, 300));
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      consoleErrors.push('EXC ' + JSON.stringify(msg.params.exceptionDetails?.exception?.description || '').slice(0, 300));
    }
  });
  await s.send('Runtime.enable');
  await s.send('Page.enable');

  const results = [];
  for (const step of plan.steps) {
    consoleErrors.length = 0;
    if (step.width) {
      await s.send('Emulation.setDeviceMetricsOverride', {
        width: step.width, height: step.height || 900, deviceScaleFactor: 1, mobile: !!step.mobile,
      });
    }
    if (step.goto) {
      await s.send('Page.navigate', { url: step.goto });
      await sleep(step.wait ?? 2200);
    }
    if (step.eval) {
      const v = await s.eval(step.eval);
      results.push({ step: step.label || step.goto || 'eval', value: v });
    }
    if (step.probe) {
      const v = await s.eval(OVERFLOW_PROBE);
      results.push({ step: step.label || step.goto, overflow: v });
    }
    if (step.wait && !step.goto) await sleep(step.wait);
    if (step.screenshot) {
      const capture = (fromSurface) =>
        s.send('Page.captureScreenshot', {
          format: 'png',
          captureBeyondViewport: !!step.full,
          fromSurface,
        });
      let r = await capture(step.fromSurface !== false);
      // Headless Chrome sometimes hands back a blank surface for pages with
      // composited layers. A flat image means the capture missed the paint,
      // so take it from the renderer instead.
      if (step.fromSurface !== false) {
        const flat = Buffer.from(r.data, 'base64');
        if (flat.length < 12000) {
          const alt = await capture(false);
          if (Buffer.from(alt.data, 'base64').length > flat.length) r = alt;
        }
      }
      const dir = step.screenshot.split('/').slice(0, -1).join('/');
      if (dir) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(step.screenshot, Buffer.from(r.data, 'base64'));
      results.push({ step: step.label || step.goto, screenshot: step.screenshot });
    }
    if (consoleErrors.length) {
      results.push({ step: step.label || step.goto, consoleErrors: [...consoleErrors] });
    }
  }
  console.log(JSON.stringify(results, null, 2));
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
