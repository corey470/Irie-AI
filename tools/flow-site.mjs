// Flow: create a "both" project (website + agent), build, publish, open the site.
import fs from 'node:fs';

const port = process.argv[2] || '9333';
const base = process.argv[3] || 'http://localhost:5173';
const template = process.argv[4] || 'auralink';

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
const log = (...a) => console.log(...a);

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
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push((msg.params.args || []).map((a) => a.value || a.description || '').join(' ').slice(0, 300));
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      errors.push('EXC ' + String(msg.params.exceptionDetails?.exception?.description || '').slice(0, 300));
    }
  });
  await s.send('Runtime.enable');
  await s.send('Page.enable');
  await s.send('Network.enable');
  await s.send('Network.clearBrowserCookies');
  await s.send('Storage.clearDataForOrigin', { origin: base, storageTypes: 'all' }).catch(() => {});
  await s.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  const go = async (url, wait = 1800) => {
    await s.send('Page.navigate', { url });
    await sleep(wait);
  };

  // Sign up
  const email = `site${Date.now()}@studio.com`;
  await go(`${base}/signup`);
  await s.eval(`(() => {
    const set=(el,v)=>{const s=Object.getOwnPropertyDescriptor(el.constructor.prototype,'value').set;s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));};
    const i=[...document.querySelectorAll('input')].find(x=>x.type==='email');
    const p=[...document.querySelectorAll('input')].find(x=>x.type==='password');
    set(i,${JSON.stringify(email)}); set(p,'tender-site-123');
    return 'ok';
  })()`);
  await sleep(200);
  await s.eval(`[...document.querySelectorAll('button')].find(b=>/Create account/.test(b.textContent)).click()`);
  await sleep(2200);

  // New project → Both + template + prompt
  await go(`${base}/projects/new`, 1800);
  await s.eval(`(() => {
    const both=[...document.querySelectorAll('button')].find(b=>/talking website/i.test(b.textContent.trim()));
    both.click(); return 'talking';
  })()`);
  await sleep(400);
  const tplClicked = await s.eval(`(() => {
    const t=document.querySelector('[data-template-id=${JSON.stringify(template)}]');
    if(!t) return 'no-template';
    t.click(); return 'template:'+t.textContent.trim().split('\\n')[0];
  })()`);
  log('template:', tplClicked);
  await s.eval(`(() => {
    const ta=document.querySelector('textarea');
    const s=Object.getOwnPropertyDescriptor(ta.constructor.prototype,'value').set;
    s.call(ta, "Build a website and receptionist for Reyes & Co. Law in Denver. Premium, takes new cases after hours.");
    ta.dispatchEvent(new Event('input',{bubbles:true}));
    return 'ok';
  })()`);
  await sleep(200);
  await s.eval(`[...document.querySelectorAll('button')].find(b=>/Start building/.test(b.textContent)).click()`);
  await sleep(2500);
  const builderUrl = await s.eval('location.pathname');
  log('builder:', builderUrl);

  // Answer the flow
  const typeChat = async (text) => {
    await s.eval(`(() => {
      const ta=[...document.querySelectorAll('textarea')].pop();
      const s=Object.getOwnPropertyDescriptor(ta.constructor.prototype,'value').set;
      s.call(ta, ${JSON.stringify(text)}); ta.dispatchEvent(new Event('input',{bubbles:true})); return 'ok';
    })()`);
    await sleep(120);
    await s.eval(`[...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Send').click()`);
    await sleep(1100);
  };
  await sleep(1200);
  for (const a of ['(303) 555-0117', 'Mon-Fri 9-5', 'premium', 'book,transfer,log', 'square', 'hubspot']) {
    await typeChat(a);
  }
  await s.eval(`(() => { const b=[...document.querySelectorAll('button')].find(x=>/Build it/.test(x.textContent)); b&&b.click(); return 'build'; })()`);
  await sleep(2600);

  const details = await s.eval(`(() => {
    const el=[...document.querySelectorAll('h3')].find(h=>/Business/.test(h.textContent));
    return el ? el.parentElement.innerText.slice(0,400) : 'none';
  })()`);
  log('details:', details.replace(/\n/g, ' | '));

  // Check the site preview rendered inside the builder
  const preview = await s.eval(`(() => {
    const frames=[...document.querySelectorAll('div[style*="scale"]')];
    return frames.length ? frames[0].innerText.slice(0,260).replace(/\\n/g,' | ') : 'no-preview';
  })()`);
  log('builder site preview:', preview);

  // Upgrade and publish
  await s.eval(`fetch('/api/plan',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify({plan:'pro'})}).then(r=>r.json())`);
  await s.eval(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Publish'); b&&b.click(); return 'pub'; })()`);
  await sleep(2200);
  const slug = await s.eval(`fetch('/api/projects').then(r=>r.json()).then(d=>d.projects[0].slug)`);
  log('slug:', slug);

  // Open the published site
  await go(`${base}/s/${slug}`, 2400);
  const site = await s.eval(`(() => ({
    h1: document.querySelector('h1')?.textContent,
    bg: getComputedStyle(document.body).backgroundColor,
    sections: document.querySelectorAll('section, header, footer').length,
    text: document.body.innerText.split('\\n').filter(Boolean).slice(0,18).join(' | '),
    talk: !![...document.querySelectorAll('button')].find(b=>/Talk/.test(b.textContent)),
    scrollH: document.body.scrollHeight,
  }))()`);
  log('published site:', JSON.stringify(site, null, 2));

  // Talk widget
  await s.eval(`(() => { const b=[...document.querySelectorAll('button')].find(x=>/Talk/.test(x.textContent)); b&&b.click(); return 'open'; })()`);
  await sleep(700);
  const talk = await s.eval(`(() => {
    const el=[...document.querySelectorAll('p')].find(p=>/Thanks for calling|you have reached|front desk/i.test(p.textContent));
    return el ? el.textContent.slice(0,140) : 'no-greeting';
  })()`);
  log('talk greeting:', talk);

  // Ask a question
  await s.eval(`(() => {
    const i=[...document.querySelectorAll('input')].find(x=>/Ask a question/.test(x.getAttribute('placeholder')||''));
    const s=Object.getOwnPropertyDescriptor(i.constructor.prototype,'value').set;
    s.call(i,'Do you take new patients?'); i.dispatchEvent(new Event('input',{bubbles:true})); return 'ok';
  })()`);
  await sleep(200);
  await s.eval(`[...document.querySelectorAll('form button')].pop().click()`);
  // A local model can take a few seconds; poll for the reply rather than
  // guessing a fixed wait.
  let replies = [];
  for (let i = 0; i < 30; i++) {
    await sleep(1000);
    replies = await s.eval(`(() => {
      const ps=[...document.querySelectorAll('p')].map(p=>p.textContent.trim());
      return ps.slice(-3).join(' || ');
    })()`);
    if (replies.split(' || ').length >= 3 && !/^Do you/.test(replies.split(' || ').slice(-1)[0])) break;
  }
  log('talk replies:', replies);

  log('console errors:', errors.length ? errors.slice(0, 6) : 'none');
  process.exit(0);
}

main().catch((e) => { console.error('FAILED', e); process.exit(1); });
