import {Worker} from 'node:worker_threads';

const rejectPlan=message=>{throw Object.assign(new Error(message),{code:'design_input'})};
const bounds={split:[22,78],gap:[0,80],padding:[0,100],radius:[0,60],columns:[1,4],width:[45,100],line:[0,4]};
const enums={align:['left','center','right'],tone:['paper','ink','accent'],vertical:['start','center','end']};

export function validateTree(tree,slots) {
  const left=new Set(slots);
  let count=0;
  function validate(node,depth) {
    if (++count>48 || depth>8) rejectPlan('The generated section is too complex.');
    if(typeof node==='string'){
      if(!left.delete(node)) rejectPlan('Unknown or repeated content binding.');
      return node;
    }
    if (!node || typeof node!=='object' || !node.style || typeof node.style!=='object' ||
        Array.isArray(node.style) || !Array.isArray(node.children) || !node.children.length ||
        Object.keys(node).some(k=>!['style','children'].includes(k))) rejectPlan('Each layout must return a box with content.');
    const style={};
    for(const [k,v] of Object.entries(node.style)) {
      if(Object.hasOwn(bounds,k)){
        if(!Number.isInteger(v) || v<bounds[k][0] || v>bounds[k][1]) rejectPlan('Check the size or spacing in the layout.');
      } else if(!Object.hasOwn(enums,k) || !enums[k].includes(v)) rejectPlan('The layout uses an unsupported style.');
      style[k]=v;
    }
    if(style.split && (node.children.length!==2 || style.columns)) rejectPlan('A split row needs two children.');
    return {style,children:node.children.map(child=>validate(child,depth+1))};
  }
  const result=validate(tree,0);
  if(left.size || typeof result==='string') rejectPlan('Keep every content binding in its section exactly once.');
  return result;
}

export async function compileLayouts(source,bindings,signal) {
  signal?.throwIfAborted();
  if(typeof source!=='string' || !source.trim() || source.length>8000) rejectPlan('Use a layout function body of 1 to 8,000 characters.');
  const worker=new Worker(new URL('./layoutWorker.js',import.meta.url),{workerData:{source,bindings},env:{},
    execArgv:[],resourceLimits:{maxOldGenerationSizeMb:48,maxYoungGenerationSizeMb:8,stackSizeMb:2}});
  let timer,stop;
  let raw;
  try {
    raw=await new Promise(resolve=>{
      stop=()=>resolve(null);
      timer=setTimeout(stop,8000);
      worker.once('message',resolve);
      worker.once('error',stop);
      worker.once('exit',stop);
      signal?.addEventListener('abort',stop,{once:true});
    });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort',stop);
    await worker.terminate();
  }
  signal?.throwIfAborted();
  let output;
  try {output=JSON.parse(raw);} catch {}
  const keys=Object.keys(bindings);
  if(!Array.isArray(output) || output.length!==keys.length) rejectPlan('Layout code failed or timed out in the isolated renderer.');
  return Object.fromEntries(keys.map((key,i)=>{
    const pair=output[i];
    if(!Array.isArray(pair) || pair[0]!==key) rejectPlan('The program changed its target sections.');
    return [key,validateTree(pair[1],bindings[key])];
  }));
}
