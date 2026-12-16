import test from 'node:test';
import assert from 'node:assert/strict';
import {businessBrief} from '../shared/businessBrief.js';
import {briefs} from '../scripts/customerBriefs.mjs';
import {SITE_STARTERS,starterExample} from '../shared/websiteStudio.js';
import {editableSite,editSite} from '../shared/siteEdits.js';
import {designWebsite} from './websiteDesign.js';
import {reviewHtml} from './pageCapture.js';
import {reviewWebsiteFacts} from './websiteFacts.js';

const build=(start,input,opts={})=>designWebsite('qa',input,{
  model:'irie-template',start,animation:1,useTemplatePhoto:true,templateArt:true,...opts
});
test('a business description retains the full story and separates what is offered',async()=>{
  const [name,raw]=briefs.bistro;
  const parsed=businessBrief(raw);
  assert.equal(parsed.description,raw);
  assert.deepEqual(parsed.services,['citrus ricotta pancakes','smoked mushroom toast','fresh grapefruit soda']);
  const site=await build('bistro',reviewWebsiteFacts({...parsed,name}));
  assert.equal(site.design.headline,'Weekend brunch');
  assert.equal(site.sections.find(s=>s.type==='about').body,raw);
  assert.equal(site.design.destination,'services');
  assert.equal(site.design.serviceDetails.length,3);
});
test('lists, single offerings, negations, ambiguous prose and explicit descriptions',async()=>{
  for(const [text,expected] of [
    ['Mowing, Mulching, and edging',['Mowing','Mulching','edging']],
    ['Haircuts\nHaircuts\nColor',['Haircuts','Color']],
    ['We serve fish and chips and lemonade.',['fish and chips','lemonade']],
    ['We help small businesses with bookkeeping and payroll.',['bookkeeping','payroll']],
    ['We provide car detailing, waxing and polishing for local families. We do not offer repairs.',['car detailing','waxing','polishing']],
    ['We don’t sell subscriptions.',[]],
    ['A small shop in St. Petersburg, FL. Our cats supervise the window display.',[]],
    ['Haircuts: wash and dry\nColor: a single shade',['Haircuts: wash and dry','Color: a single shade']],
  ])assert.deepEqual(businessBrief(text).services,expected,text);
  const simple=await build('folio',{name:'Allison',description:'I work from a tiny room above a bookshop.'});
  assert(!simple.sections.some(s=>s.type==='services'));
  assert(simple.sections.some(s=>s.type==='about'));
  const menu=await build('bistro',{name:'Kitchen',services:['Tacos: beans and salsa','Soup — squash']});
  assert.deepEqual(menu.design.serviceDetails,[{name:'Tacos',detail:'beans and salsa'},{name:'Soup',detail:'squash'}]);
});
test('all 23 quick builds preserve the gallery interaction, edited content and approved assets only',async()=>{
  assert.equal(SITE_STARTERS.length,23);
  for(const {id} of SITE_STARTERS){
    const [name,text]=briefs[id];
    const input=reviewWebsiteFacts({name,...businessBrief(text)});
    assert.equal(input.services.length,3,id);
    const page=await build(id,input);
    const sample=starterExample(id);
    const chapter=s=>s.sections.find(b=>b.type==='showcase');
    const work=chapter(page);
    assert(!page.example && work && work.mode===chapter(sample).mode,id);
    assert.equal(work.guide,chapter(sample).guide,id);
    assert.equal(page.design.business.photo || '',sample.design.business.photo || '',id);
    assert(!page.sections.some(s=>['pricing','reviews'].includes(s.type)),id);
    const change=editableSite(page);
    change.sections.find(s=>s.type==='services').items[0].name='New offering';
    const html=reviewHtml(editSite(page,change));
    assert(html.includes('New offering') && html.includes(name),id);
    assert(!html.includes(chapter(sample).items[0].story) && !html.includes('Fictional template example'),id);
    assert(!/<img[^>]*src="\//.test(html),id);
  }
});
test('customer-approved photos take precedence and never mix with template project media',async()=>{
  const image='https://example.org/approved.jpg';
  const site=await build('bistro',{name:'Violet',photo:image,photoApproved:true,services:['Pasta']});
  assert.equal(site.design.business.photo,image);
  assert(!site.sections.some(s=>s.type==='gallery' || s.items?.some(i=>i.image)));
  assert(!site.design.templateArt);
});
