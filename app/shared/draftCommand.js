import {editableSite} from './siteEdits.js';
import {profileFor} from './rehearsal.js';

// Parse only explicit edits. The owner reviews the result before saving.
export function draftCommand(project, text) {
  const input=text.trim().replace(/^please\s+/i,'');
  const match=input.match(/^(?:(?:change|update|set|replace|make)\s+)?(?:the |my )?(headline|intro(?:duction)?|greeting|agent name|site title)(?:\s+(?:to|with)\s+|:\s*)(.+)$/i);
  if(match) {
    const field=match[1].toLowerCase(), value=match[2].trim().replace(/^["“](.+)["”]$/,'$1');
    if(!value) return;
    if(field==='greeting'||field==='agent name'){
      if(project.kind!=='both'||!project.agent||project.linkedAgent) return;
      const key=field==='greeting'?'greeting':'name';
      const {name,tone,role,note,greeting,appointments,transferTarget,takeMessages}=profileFor(project);
      return {label:field+' → '+value,route:'rehearsal',body:{rehearsal:{name,tone,role,note,greeting,appointments,transferTarget,takeMessages,[key]:value}}};
    }
    const changes=editableSite(project.site);
    if(!changes)return;
    const key=field==='headline'?'headline':field==='site title'?'title':'intro';
    changes[key]=value;
    return {label:field+' → '+value,route:'content',body:{changes}};
  }
  const section=input.match(/^(hide|show) (?:the )?(gallery|faq|services|about|pricing|showcase|reviews)(?: section)?[.!]?$/i);
  if(!section)return;
  const changes=editableSite(project.site);
  const block=changes?.sections.find(s=>s.type===section[2].toLowerCase());
  if(!block || typeof block.hidden!=='boolean')return;
  block.hidden=section[1].toLowerCase()==='hide';
  return {label:input,route:'content',body:{changes}};
}
