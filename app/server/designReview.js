import { scratchComposition } from '../shared/getDesignBuildPlan.js';
import {socketReview} from './reviewTransport.js';
import { capturePage, reviewHtml, checkMotion } from './pageCapture.js';
import { captureComponent } from './componentCapture.js';
import { labels } from '../shared/artDirection.js';
import { withCover, inspectVisuals } from './visualReview.js';
import fs from 'node:fs';
import { load } from 'cheerio';
import { chromium } from 'playwright-core';
import { exportSiteHtml } from '../shared/exportSite.js';
import { visibleSite } from '../shared/siteEdits.js';

const screens = [{width:1440,height:900},{width:390,height:844}];
const browserPath = () => [process.env.IRIE_REVIEW_CHROMIUM,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium-browser','/usr/bin/chromium','/usr/bin/google-chrome'].find(file => file && fs.existsSync(file));

function failure(message) { return Object.assign(new Error(message), {code:'review_failed'}); }

// Executed only in a clean, offline Chromium page. Collect dimensions and flags,
// never customer copy, browser identifiers or navigation destinations.
function inspectLayout() {
  const issues = new Set();
  const root = document.documentElement;
  const h1 = document.querySelector('h1');
  if (!h1 || !h1.innerText.trim() || !h1.offsetHeight) issues.add('Missing headline');
  if (h1 && h1.offsetHeight > innerHeight * .57) issues.add('Tall headline');
  if (root.scrollWidth > innerWidth + 1) issues.add('Horizontal overflow');
  const ids = [...document.querySelectorAll('[id]')].map(el => el.id).filter(Boolean);
  if (ids.length !== new Set(ids).size) issues.add('Duplicate anchor');
  const links = [...document.querySelectorAll('a[href]')];
  for (const a of links) {
    const href = a.getAttribute('href').trim();
    if (href.startsWith('#') && !document.getElementById(href.slice(1))) issues.add('Missing target');
    if (!href || !/^(#|https?:|mailto:|tel:|\/)/i.test(href)) issues.add('Invalid link');
    if (a.getClientRects().length && !a.textContent.trim() && !a.getAttribute('aria-label') && !a.querySelector('img[alt]')) issues.add('Unlabeled link');
  }
  const luminance = rgb => {
    const parts = rgb.match(/[\d.]+/g)?.map(Number);
    if (!parts || parts.length !== 3) return null;
    return parts.reduce((sum,n,i) => {
      const c = n/255;
      return sum + [0.2126,0.7152,0.0722][i] * (c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
    },0);
  };
  let contrastChecks = 0;
  for (const el of document.querySelectorAll('.designed-cta')) {
    if (!el.getClientRects().length) continue;
    const style = getComputedStyle(el);
    const fg = luminance(style.color), bg = luminance(style.backgroundColor);
    if (fg !== null && bg !== null && style.backgroundImage === 'none') {
      contrastChecks++;
      if ((Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05) < 4.5) issues.add('Button contrast');
    }
  }
  for (const el of document.querySelectorAll('h1,h2,.designed-cta,.designed-section,.designed-hero-copy,.designed-nav')) {
    if (!el.getClientRects().length) continue;
    const box = el.getBoundingClientRect();
    if (box.left < -2 || box.right > innerWidth + 2 || (el.scrollWidth > el.clientWidth + 2 && !el.matches('body[data-template="open-road"] #wrapper header :is(h1,h2)'))) issues.add('Horizontal overflow');
  }
  const interactions = [];
  const check = (selector, label, test) => {
    const e = document.querySelector(selector);
    if (!e) return;
    interactions.push(label);
    if (!test(e)) issues.add(label + ' failed');
  };
  check('#services details', 'Service details', el => {
    if (el.open) el.querySelector('summary').click();
    el.querySelector('summary').click();
    return el.open && el.querySelector('p')?.offsetHeight > 0;
  });
  check('#faq details', 'FAQ', el => {
    el.querySelector('summary').click();
    return el.open && el.querySelector('p')?.offsetHeight > 0;
  });
  check('.ic-plans', 'Billing switch', el => {
    el.querySelector('[value=Yearly]').click();
    return el.querySelector('.yearly')?.offsetHeight > 0 && !el.querySelector('.monthly')?.offsetHeight;
  });
  check('.ic-collection label:nth-child(2)', 'Gallery selector', el => {
    el.querySelector('input').click();
    return el.querySelector('figure')?.offsetHeight > 0 && !el.previousElementSibling.querySelector('figure')?.offsetHeight;
  });
  check('#showcase .work', 'Interactive showcase', el => {
    const inside=node=>{
      const rect=node.getBoundingClientRect();
      return rect.width>0 && rect.height>0 && rect.left>=-2 && rect.right<=innerWidth+2;
    };
    const options=[...el.querySelectorAll('.work-option input')];
    if (options.length) {
      for (const input of options) {
        input.click();
        const region=document.getElementById(input.getAttribute('aria-controls'));
        if (!input.checked || !region || !inside(region) ||
            [...el.querySelectorAll('.work-view')].filter(node=>node.offsetHeight).length!==1) return false;
      }
      options[0].click();
      return true;
    }
    const cards=[...el.querySelectorAll('.work-open')];
    if (cards.length) return cards.every(button=>{
      const panel=document.getElementById(button.getAttribute('popovertarget'));
      button.click();
      if(!panel || !panel.matches(':popover-open') || !inside(panel))return false;
      panel.querySelector('.work-close')?.click();
      return !panel.matches(':popover-open');
    });
    const boxes=[...el.querySelectorAll('input[type=checkbox]')];
    if(boxes.length) {
      const output=el.querySelector('output');
      boxes.forEach(box=>box.click());
      const complete=output && inside(output);
      boxes.forEach(box=>box.click());
      return complete && !output.offsetHeight;
    }
    const notes=[...el.querySelectorAll('details')];
    return notes.length>0 && notes.every(entry=>{
      const summary=entry.querySelector('summary');
      summary.click();
      const visible=entry.open && inside(entry.querySelector('.work-copy'));
      summary.click();
      return visible && !entry.open;
    });
  });
  if (innerWidth < 720) check('.ic-nav', 'Phone menu', el => {
    el.querySelector('summary').click();
    const menu = el.querySelector('nav')?.getBoundingClientRect();
    return el.open && menu?.height > 0 && menu.left >= 0 && menu.right <= innerWidth;
  });
  return {width:innerWidth, height:innerHeight, links:links.length, contrastChecks, interactions, issues:[...issues]};
}

export function createReviewBrowser() {
  return chromium.launch({executablePath:browserPath(),headless:true,chromiumSandbox:true,timeout:12000});
}

let active = 0;
export async function renderChecks(site, signal, target) {
  const html = target==='page' || site.design?.templateArt || site.design?.sourceTemplate || !site.design?.catalog ? reviewHtml(site) : exportSiteHtml(withCover(visibleSite(site)));
  const origin = process.env.IRIE_REVIEW_ORIGIN;
  const dir=process.env.IRIE_REVIEW_DIRECTORY;
  if (!origin && !dir) return inspectHtml(html, signal, undefined, target);
  const secret = process.env.IRIE_REVIEW_KEY;
  if (!dir && (!secret || secret.length < 32)) throw failure('Configure the private review worker before building.');
  try {
    const timeout=AbortSignal.timeout(30000);
    const deadline=signal?AbortSignal.any([signal,timeout]):timeout;
    let data;
    if(dir) data=await socketReview(dir,html,target,deadline);
    else {
      const url = new URL('/review', origin);
      if (target) url.searchParams.set('component',target);
      if (url.protocol !== 'https:' && !(url.protocol === 'http:' &&
        ['127.0.0.1','localhost','host.docker.internal'].includes(url.hostname))) throw Error();
      const result=await fetch(url,{method:'POST',body:html,redirect:'error',signal:deadline,
        headers:{'Content-Type':'text/html',Authorization:'Bearer '+secret}});
      if(!result.ok) throw Error();
      data=await result.json();
    }
    if (!Array.isArray(data) || data.some(r => !Array.isArray(r.issues) ||
      r.issues.some(issue => typeof issue !== 'string' || issue.length > 100))) throw Error();
    if (site.design?.catalog && data.some(r => !r.visual || !Array.isArray(r.visual.verified))) throw Error();
    return data.map(({width,height,links,contrastChecks,interactions,issues,visual,capture}) => ({
      ...(target && {capture}),
      width,height,links,contrastChecks,interactions,issues,
      visual:visual && {contrast:visual.contrast,photo:visual.photo,verified:visual.verified},
    }));
  } catch {
    signal?.throwIfAborted();
    throw failure('The private review worker could not complete both screen checks.');
  }
}

export async function inspectHtml(source, signal, testBrowser, target) {
  const executablePath = browserPath();
  if (!executablePath) throw failure('Set up Chromium or the private review worker to check this design.');
  if (active >= 2) throw failure('The design checker is busy. Retry in a moment.');
  signal?.throwIfAborted();
  active++;
  let browser, context;
  const stop = () => { browser?.close().catch(()=>{}); };
  try {
    const $ = load(source);
    $('link[rel="stylesheet"]').each((_,el)=>{
      const href=$(el).attr('href');
      if(/^data:text\/css;base64,[a-z0-9+/=]+$/i.test(href)) $(el).replaceWith($('<style>').text(Buffer.from(href.split(',')[1],'base64').toString()));
    });
    $('script,iframe,object,embed,base,link,meta[http-equiv]').remove();
    $('head').prepend('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src data:">');
    const html = $.html();
    browser = testBrowser || await createReviewBrowser();
    signal?.throwIfAborted();
    signal?.addEventListener('abort',stop,{once:true});
    context = await browser.newContext({offline:true,javaScriptEnabled:false,serviceWorkers:'block',reducedMotion:'reduce'});
    await context.route('**/*', route => route.abort());
    const results = [];
    for (const viewport of screens) {
      signal?.throwIfAborted();
      const page = await context.newPage();
      await page.setViewportSize(viewport);
      await page.setContent(html,{waitUntil:'domcontentloaded',timeout:5000});
      const capture = target==='page' ? await capturePage(page) : target && await captureComponent(page,target);
      const visual = await inspectVisuals(page);
      const result = await page.evaluate(inspectLayout);
      if (target==='page') {
        result.issues.push(...capture.issues);
        capture.motion=await checkMotion(page);
        if(!capture.motion.visible) result.issues.push('Motion hid the hero');
      }
      if (capture) result.capture = capture;
      if (!visual && target==='page') result.visual={verified:['Native layout'],photo:capture.unavailable?'offline':'loaded'};
      if (visual) {
        const {issues,...metrics} = visual;
        result.issues.push(...issues);
        result.visual = metrics;
      }
      results.push(result);
      await page.close();
    }
    return results;
  } catch (error) {
    signal?.throwIfAborted();
    throw failure('The offline browser could not verify this design. Check Chromium availability and sandbox support.');
  } finally {
    signal?.removeEventListener('abort',stop);
    try { if (testBrowser) await context?.close(); else await browser?.close(); } finally { active--; }
  }
}

// One bounded correction pass. Never change business facts, invent content,
// invoke a second paid model or promote a candidate with unresolved failures.
export async function reviewDesign(input, { signal, record = () => {}, inspect = renderChecks, repair = true } = {}) {
  const candidate = structuredClone(input);
  const passes = [];
  const repairs = [];
  for (let i=0; i<2; i++) {
    signal?.throwIfAborted();
    record(i ? 'Checking the corrected design' : 'Checking desktop and phone layouts');
    const results = await inspect(candidate, signal);
    signal?.throwIfAborted();
    if (results.length !== screens.length || results.some((r,j) => r.width !== screens[j].width || r.height !== screens[j].height)) throw failure('Both viewport checks are required.');
    for (const [key,label] of Object.entries(labels)) {
      if (!candidate.design?.direction?.[key] || candidate.design?.components?.[key]) continue;
      if (key === 'services' && !candidate.sections.some(s => s.type === 'services' && !s.hidden)) continue;
      for (const result of results) {
        const issue = label + ' mismatch';
        if (!result.visual?.verified?.includes(label) && !result.issues.includes(issue)) result.issues.push(issue);
      }
    }
    passes.push(results);
    const issues = new Set(results.flatMap(r => r.issues));
    for (const r of results) record(r.width + ' px · ' + (r.issues.join(', ') || 'Passed'));
    for (const {width,visual} of results) {
      if (visual?.verified.length) record(width + ' px · Verified ' + visual.verified.join(', '));
      if (visual?.contrast) record(width + ' px · Headline contrast ' + visual.contrast + '∶1');
      if (visual?.photo === 'offline') record(width + ' px · External media needs a live review');
    }
    const controls = [...new Set(results.flatMap(r => r.interactions || []))];
    if (controls.length && !issues.size) record('Tested ' + controls.join(', '));
    if (!issues.size) return { candidate,passes,repairs,passed:true };
    const composition = scratchComposition(candidate);
    if (i || !repair || !candidate.design || !(candidate.design.catalog || composition)) break;
    const d = candidate.design;
    const cover = composition==='field-guide' || (d.direction?.hero || d.layout)==='cover';
    if (issues.has('Headline contrast') && cover && !d.direction?.shade) {
      d.direction = {...d.direction,shade:true};
      repairs.push('Darkened the cover behind the headline');
    }
    if (issues.has('Button contrast') && !d.highContrast) {
      d.highContrast = true;
      repairs.push('Increased button contrast');
    }
    if ((issues.has('Tall headline') || issues.has('Horizontal overflow')) && !d.compact) {
      d.compact = true;
      repairs.push('Reduced headline scale');
    }
    if (!repairs.length) break;
    repairs.forEach(record);
  }
  return { candidate, passes, repairs, passed:false };
}
