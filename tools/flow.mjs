// End-to-end browser flow: sign up → create project → chat → build → publish → view site.
import fs from 'node:fs';

const port = process.argv[2] || '9333';
const base = process.argv[3] || 'http://localhost:5173';
const email = `flow${Date.now()}@studio.com`;
const password = 'tender-flow-123';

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

  const clickText = async (selector, text) => {
    return s.eval(`(() => {
      const els=[...document.querySelectorAll(${JSON.stringify(selector)})];
      const el=els.find(e=>e.textContent.trim().includes(${JSON.stringify(text)}));
      if(!el) return 'NOT_FOUND:'+${JSON.stringify(text)};
      el.click();
      return 'clicked';
    })()`);
  };

  // 1. Sign up
  await go(`${base}/signup`);
  log('signup page:', await s.eval(`document.querySelector('h1')?.textContent`));
  await s.eval(`(() => {
    const set=(el,v)=>{const s=Object.getOwnPropertyDescriptor(el.constructor.prototype,'value').set;s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));};
    const inputs=[...document.querySelectorAll('input')];
    set(inputs.find(i=>i.type==='email'), ${JSON.stringify(email)});
    set(inputs.find(i=>i.type==='password'), ${JSON.stringify(password)});
    return 'filled';
  })()`);
  await sleep(200);
  await clickText('button', 'Create account');
  await sleep(2200);
  log('after signup url:', await s.eval('location.pathname'), '| h1:', await s.eval(`document.querySelector('h1')?.textContent`));

  // 2. New project
  await go(`${base}/projects/new`, 2000);
  log('new project h1:', await s.eval(`document.querySelector('h1')?.textContent`));
  await s.eval(`(() => {
    const ta=document.querySelector('textarea');
    const s=Object.getOwnPropertyDescriptor(ta.constructor.prototype,'value').set;
    s.call(ta, "Build a receptionist for Bloom Salon in Portland. Warm and friendly.");
    ta.dispatchEvent(new Event('input',{bubbles:true}));
    return 'ok';
  })()`);
  await sleep(200);
  await clickText('button', 'Start building');
  await sleep(2200);
  const builderUrl = await s.eval('location.pathname');
  log('builder url:', builderUrl);
  log('builder tabs:', await s.eval(`[...document.querySelectorAll('header + section button, section button')].slice(0,6).map(b=>b.textContent.trim()).join('|')`));

  // 3. Chat — the prompt from the new-project screen is auto-sent by the builder.
  const typeChat = async (text) => {
    await s.eval(`(() => {
      const ta=[...document.querySelectorAll('textarea')].pop();
      if(!ta) return 'no-textarea';
      const s=Object.getOwnPropertyDescriptor(ta.constructor.prototype,'value').set;
      s.call(ta, ${JSON.stringify(text)});
      ta.dispatchEvent(new Event('input',{bubbles:true}));
      return 'ok';
    })()`);
    await sleep(150);
    await s.eval(`(() => {
      const btns=[...document.querySelectorAll('button')];
      const send=btns.find(b=>b.getAttribute('aria-label')==='Send');
      send.click(); return 'sent';
    })()`);
    await sleep(1200);
  };
  await sleep(1500);
  log('after auto prompt, step:', await s.eval(`(() => {
    const ps=[...document.querySelectorAll('p')].map(p=>p.textContent.trim()).filter(Boolean);
    return ps.slice(-1)[0];
  })()`));
  log('last assistant msg:', await s.eval(`(() => {
    const ps=[...document.querySelectorAll('p')].map(p=>p.textContent.trim()).filter(Boolean);
    return ps[ps.length-1];
  })()`));

  // 4. Answer the follow-ups
  await typeChat("(503) 555-0188");
  await typeChat("Mon-Fri 9-6");
  await typeChat("book,message,log");
  await typeChat("square");
  await typeChat("google-sheets");
  const readyBtn = await s.eval(`(() => {
    const b=[...document.querySelectorAll('button')].find(x=>/Build it/.test(x.textContent));
    if(b){b.click(); return 'building';}
    return 'no-build-button';
  })()`);
  log('build click:', readyBtn);
  await sleep(2500);

  // 5. Check the product pane
  log('details tab:', await s.eval(`(() => {
    const el=[...document.querySelectorAll('h3')].find(h=>/Business/.test(h.textContent));
    return el ? el.parentElement.innerText.slice(0,300) : 'none';
  })()`));

  // 6. Publish (needs a plan)
  await s.eval(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Publish'); b&&b.click(); return 'clicked'; })()`);
  await sleep(1500);
  const toast1 = await s.eval(`document.body.innerText.includes('Publishing needs a plan') ? 'needs-plan' : 'other'`);
  log('publish result:', toast1);
  if (toast1 === 'needs-plan') {
    await go(`${base}/pricing`, 1500);
    log('pricing h1:', await s.eval(`document.querySelector('h1')?.textContent`));
    // Upgrade via API using the session cookie, then return.
    await s.eval(`fetch('/api/plan',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify({plan:'starter'})}).then(r=>r.json())`);
    await go(`${base}/projects`, 1800);
    log('projects h1:', await s.eval(`document.querySelector('h1')?.textContent`));
    log('project cards:', await s.eval(`document.querySelectorAll('article').length`));
    await go(builderUrl.startsWith('http') ? builderUrl : `${base}${builderUrl}`, 2000);
    await s.eval(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Publish'); b&&b.click(); return 'clicked'; })()`);
    await sleep(1800);
  }

  const slug = await s.eval(`fetch('/api/projects').then(r=>r.json()).then(d=>d.projects[0]&&d.projects[0].slug)`);
  log('slug:', slug);

  // 7. Published site
  await go(`${base}/s/${slug}`, 2200);
  log('published site h1:', await s.eval(`document.querySelector('h1')?.textContent`));
  log('site sections:', await s.eval(`document.body.innerText.split('\\n').filter(Boolean).slice(0,10).join(' | ')`));
  log('talk button:', await s.eval(`!![...document.querySelectorAll('button')].find(b=>/Talk/.test(b.textContent))`));
  await s.eval(`(() => { const b=[...document.querySelectorAll('button')].find(x=>/Talk/.test(x.textContent)); b&&b.click(); return 'opened'; })()`);
  await sleep(700);
  log('talk panel:', await s.eval(`(() => { const el=[...document.querySelectorAll('p')].find(p=>/front desk|reaching/i.test(p.textContent)); return el?el.textContent.slice(0,120):'none'; })()`));

  log('console errors:', errors.length ? errors.slice(0, 8) : 'none');
  process.exit(0);
}

main().catch((e) => { console.error('FAILED', e); process.exit(1); });
