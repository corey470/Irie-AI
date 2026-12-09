// Minimal CDP driver using Node's built-in WebSocket (no deps).
// usage: node tools/cdp.mjs <port> <script.json>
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
  async eval(expression, opts = {}) {
    const r = await this.send('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true, ...opts,
    });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
    return r.result?.value;
  }
}

async function connectToTarget(target) {
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  return new Session(ws);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
  const targets = await getJson('/json/list');
  let target = targets.find((t) => t.type === 'page');
  if (!target) {
    // create one
    await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    const t2 = await getJson('/json/list');
    target = t2.find((t) => t.type === 'page');
  }
  const s = await connectToTarget(target);
  const requests = [];
  s.on((msg) => {
    if (msg.method === 'Network.requestWillBeSent') requests.push(msg.params.request.url);
  });
  await s.send('Network.enable', {});
  await s.send('Page.enable', {});
  await s.send('Runtime.enable', {});
  await s.send('Emulation.setDeviceMetricsOverride', {
    width: plan.width || 1440, height: plan.height || 900, deviceScaleFactor: plan.dpr || 1, mobile: false,
  });
  const out = { steps: [], requests: [] };
  for (const step of plan.steps) {
    try {
      if (step.goto) {
        await s.send('Page.navigate', { url: step.goto });
        await sleep(step.wait ?? 4000);
      } else if (step.eval) {
        const v = await s.eval(step.eval);
        out.steps.push({ eval: step.eval.slice(0, 120), value: v });
      } else if (step.screenshot) {
        const r = await s.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!step.full });
        const dir = step.screenshot.split('/').slice(0, -1).join('/');
        if (dir) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(step.screenshot, Buffer.from(r.data, 'base64'));
        out.steps.push({ screenshot: step.screenshot });
      } else if (step.wait) {
        await sleep(step.wait);
      } else if (step.metrics) {
        await s.send('Emulation.setDeviceMetricsOverride', {
          width: step.metrics.width, height: step.metrics.height, deviceScaleFactor: 1, mobile: !!step.metrics.mobile,
        });
        await sleep(300);
      }
    } catch (e) {
      out.steps.push({ error: String(e).slice(0, 400), step });
    }
  }
  out.requests = [...new Set(requests)];
  fs.writeFileSync(plan.out || '/tmp/cdp-out.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify({ steps: out.steps.length, requests: out.requests.length, out: plan.out }));
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
