import {unzipSync} from 'fflate';
import {parse} from 'yaml';
import {approvedGuide} from '../../shared/importedGuide.js';
import {clientStyle} from '../../shared/clientStyle.js';

const limit=512*1024;
export async function importGuide(file) {
  if(!file || file.size>16*1024*1024) throw Error('Choose a ZIP up to 16 MB.');
  let bytes=new Uint8Array(await file.arrayBuffer());
  if (/\.zip$/i.test(file.name)) {
    let count=0;
    const files=unzipSync(bytes,{filter({name,originalSize,compression,size}){
      if(!/^(?:[^/\\]+\/)?design\.md$/i.test(name) || name.startsWith('__MACOSX/')) return false;
      if(++count>1 || originalSize>limit || ![0,8].includes(compression) || (!compression && size!==originalSize))
        throw Error('Choose one DESIGN.md up to 512 KB.');
      return true;
    }});
    if(!count) throw Error('This archive needs a DESIGN.md at the top level or one folder down.');
    bytes=Object.values(files)[0];
  }
  if(bytes.length>limit) throw Error('Keep the guide under 512 KB.');
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  if(/\.json$/i.test(file.name)) return clientStyle(JSON.parse(text));
  const header=text.match(/^---\r?\n([\s\S]+?)\r?\n---(?:\r?\n|$)/);
  if(!header) throw Error('Choose a DESIGN.md with a YAML header.');
  const data=parse(header[1],{maxAliasCount:0,schema:'core'});
  const colors=Object.fromEntries(Object.entries(data.colors||{}).filter(([k,v])=>/^[a-z][\w-]{0,45}$/i.test(k)&&typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)).slice(0,32));
  const fonts=Object.fromEntries(Object.entries(data.typography||{}).filter(([,t])=>typeof t?.fontFamily==='string').map(([k,t])=>[k,t.fontFamily]).slice(0,12));
  const lengths=obj=>Object.fromEntries(Object.entries(obj||{}).filter(([,v])=>/^\d+(\.\d+)?(px|rem)$/.test(v)).slice(0,12));
  const spacing=lengths(data.spacing);
  const section=String(data.spacing?.section || data.spacing?.['section-gap'] || '').match(/^(\d+)(?:px| to \d+px)/);
  if(section) spacing.section=section[1]+'px';
  if(Object.keys(colors).length<2) throw Error('This guide needs at least two hex colors.');
  return {colors,fonts,spacing,corners:lengths(data.rounded),display:data.typography?.['display-hero'] || data.typography?.display};
}

export function mapGuide({colors:c,fonts,spacing,corners,display={}}) {
  const fontStack=display.fontFamily || Object.values(fonts)[0] || 'Arial';
  const family=typeof fontStack==='string' ? fontStack.split(',')[0].trim().replace(/^(['"])(.*)\1$/, '$2') : '';
  const face=/(?:^|,\s*)serif$/i.test(fontStack) || /brygada|georgia|garamond|playfair|times/i.test(family)
    ? 'serif' : /condensed|narrow/i.test(family) ? 'condensed' : 'sans';
  const radius=toPixels(corners.sm || corners.small || corners.md) ?? 0;
  return approvedGuide({layout:'auto',face,family,paper:c.canvas || c.background || c.paper,ink:c.ink || c.text,accent:c.accent || c.primary,
    weight:Number(display.fontWeight ?? 600),tracking:/^-?\d+(\.\d+)?em$/.test(display.letterSpacing)?parseFloat(display.letterSpacing):0,
    gap:toPixels(spacing.section) ?? 80,radius});
}

function toPixels(value) {
  const length=String(value ?? '').match(/^(\d+(?:\.\d+)?)(px|rem)?$/);
  return length ? Math.round(Number(length[1]) * (length[2]==='rem' ? 16 : 1)) : undefined;
}
