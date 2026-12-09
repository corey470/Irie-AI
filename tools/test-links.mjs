// Crawl the site and check every internal link: does the route exist, and
// does an in-page anchor have a matching id?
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
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500));
    return r.result?.value;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROUTES = [
  '/', '/about', '/integrations', '/pricing', '/privacy', '/terms', '/usage',
  '/ai-receptionist-builder', '/ai-website-builder', '/talking-websites',
  '/retell-ai-builder', '/login', '/signup', '/forgot-password', '/reset-password',
  '/projects', '/projects/new', '/projects/templates', '/projects/usage', '/projects/keys',
  '/settings', '/templates', '/templates/new', '/nope',
];

// Routes whose last segment is a runtime id rather than a fixed name.
const DYNAMIC = [
  /^\/projects\/[^/]+$/,
  /^\/s\/[^/]+$/,
  /^\/share\/[^/]+$/,
  /^\/demo\/[^/]+$/,
];
const routeExists = (p) => ROUTES.includes(p) || DYNAMIC.some((re) => re.test(p));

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

  const problems = [];
  let checked = 0;

  for (const route of ROUTES) {
    await s.send('Page.navigate', { url: `${base}${route}` });
    await sleep(1400);

    const links = await s.eval(`(() => [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')))()`);
    for (const href of links || []) {
      if (!href || /^(https?:|mailto:|tel:)/.test(href)) continue;
      checked++;

      const [rawPath, hash] = href.split('#');
      const pathOnly = rawPath.split('?')[0];
      const targetPath = pathOnly || route;

      // Does the route itself exist?
      if (!routeExists(targetPath)) {
        problems.push(`${route} → ${href} (unknown route)`);
        continue;
      }

      // Does the anchor id exist on that route?
      if (hash) {
        await s.send('Page.navigate', { url: `${base}${targetPath}` });
        await sleep(1200);
        const found = await s.eval(`!!document.getElementById(${JSON.stringify(hash)})`);
        if (!found) problems.push(`${route} → ${href} (no #${hash} on ${targetPath})`);
      }
    }
  }

  console.log(`checked ${checked} internal links across ${ROUTES.length} routes`);
  if (problems.length) {
    for (const p of problems) console.log('  BROKEN:', p);
    console.log(`\n${problems.length} broken link(s).`);
    process.exit(1);
  }
  console.log('All internal links and anchors resolve.');
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
