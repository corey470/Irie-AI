// Only QuickJS sees the submitted program. This worker has no host callbacks,
// provider configuration, project records, or file paths to pass into the VM.
import {parentPort,workerData} from 'node:worker_threads';
import {getQuickJS} from 'quickjs-emscripten';

const {source,bindings}=workerData;
const engine=await getQuickJS();
const runtime=engine.newRuntime();
runtime.setMemoryLimit(4*1024*1024);
runtime.setMaxStackSize(192*1024);
let deadline=Infinity;
runtime.setInterruptHandler(()=>Date.now()>deadline);
const context=runtime.newContext();
try {
  const js=[
    '"use strict";',
    'const box=(style,...children)=>({style,children});',
    'const stack=(...children)=>box({},...children);',
    'const row=(split,a,b)=>box({split},a,b);',
    'const build=(key,slots)=>{',source,'};',
    'JSON.stringify(Object.entries('+JSON.stringify(bindings)+').map(([key,slots])=>[key,build(key,slots)]))',
  ].join('\n');
  // Keep VM setup and cold starts outside the untrusted program budget.
  deadline=Date.now()+300;
  const result=context.evalCode(js);
  if (result.error) {
    result.error.dispose();
    parentPort.postMessage(null);
  } else {
    const value=result.value;
    const text=context.typeof(value)==='string'?context.getString(value):'';
    value.dispose();
    parentPort.postMessage(text.length<=48000?text:null);
  }
} finally {context.dispose();runtime.dispose()}
