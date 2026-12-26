import {test} from 'node:test';
import assert from 'node:assert/strict';
import {visitorNextStep,guideTurn,startsGuide} from '../shared/visitorNextStep.js';
import {previewProfile,reply} from '../shared/rehearsal.js';
import {designWebsite} from './websiteDesign.js';
import {exportSiteHtml} from '../shared/exportSite.js';

for (const [name,description,services,phrase,subject,expected] of [
  ['Press','Screen printing',['Gig posters','Tour shirts'],'I need a print quote','Gig posters',/how many/i],
  ['Apiary','Beekeeping',['Swarm rescue','Hive relocation'],'I need help with a hive','Swarm rescue',/safe distance/i],
  ['Clay','Pottery studio',['Stoneware tableware','Glaze workshops','Kiln hire'],'How do I book a workshop?','Glaze workshops',/people/i],
]) {
  test(name+' routes Mia by business and keeps the checklist without an agent',async()=>{
    const site=await designWebsite('qa',{name,services,description},{model:'irie-template',start:'original',animation:1});
    const action=visitorNextStep(site);
    assert.deepEqual(action.offerings,services);
    assert.match(guideTurn(action,subject).second,expected);
    assert.equal(guideTurn(action,'Unsupported'),null);
    const profile=previewProfile({name:'Mia',business:name,services:services.join('\n')},site);
    assert.equal(reply(profile,'Tell me about '+action.label),action.first);
    assert.ok(startsGuide(action,phrase));
    assert.equal(startsGuide(action,'What are your hours?'),false);
    assert.ok(exportSiteHtml(site).includes(action.label));
    const hidden={...site,sections:site.sections.filter(s=>s.type!=='services')};
    assert.equal(visitorNextStep(hidden).offerings,undefined);
  });
}
