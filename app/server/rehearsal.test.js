import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanProfile,profileFor,welcome,reply} from '../shared/rehearsal.js';
const input={name:'June',role:'assistant',tone:'Warm',business:'Iris Studio',hours:'Monday 10–6',
  services:'Haircuts\nColor',note:'Use the side entrance.',activation:true,model:'remote'};

test('draft input never applies live controls or changes the website facts',()=>{
  const {profile,business}=cleanProfile(input,true);
  assert.equal(profile.activation,undefined);
  assert.equal(profile.model,undefined);
  assert.deepEqual(business.services,['Haircuts','Color']);
  assert.equal(cleanProfile(input,false).business,undefined);
  assert.equal(cleanProfile({...input,role:'owner'},true),null);
  assert.equal(cleanProfile({...input,services:'x'.repeat(101)},true),null);
  assert.equal(cleanProfile({...input,business:''},true),null);
});
test('rehearsals use owner facts, decline unsupported questions and respect the role',()=>{
  const {profile,business}=cleanProfile(input,true);
  const p=profileFor({rehearsal:profile,business});
  assert.match(welcome(p),/June from Iris Studio/);
  assert.equal(reply(p,'When are you open?'),input.hours);
  assert.equal(reply(p,'What should I know?'),input.note);
  assert.match(reply(p,'Book a visit'),/don’t book/);
  assert.match(reply(p,'Do you have discounts?'),/don’t have/);
  assert.match(reply({...p,role:'receptionist'},'Book a visit'),/sample time/);
});
