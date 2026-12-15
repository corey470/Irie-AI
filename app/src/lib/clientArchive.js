import {unzipSync} from 'fflate';

// Accept a static export or one enclosing directory. Never install or run
// a package from a client ZIP. The server validates these files again.
export function clientArchive(bytes) {
  const limit=15*1024*1024;
  const names=new Set();
  let total=0;
  if(bytes.length>limit || bytes.length<22)throw new Error('Choose a static ZIP up to 15 MB.');
  const files=unzipSync(bytes,{filter({name,size,originalSize,compression}){
    if(name.endsWith('/') || name.startsWith('__MACOSX/') || name.split('/').at(-1)==='.DS_Store')return false;
    if(name.length>240 || !name.split('/').every(p=>/^[a-z0-9_][a-z0-9_.-]*$/i.test(p) && p!=='__proto__') ||
       names.has(name) || ![0,8].includes(compression) || !Number.isSafeInteger(originalSize) ||
       originalSize<0 || (compression===0 && size!==originalSize))throw new Error('Unsupported ZIP entry.');
    names.add(name);
    total+=originalSize;
    if(total>limit || names.size>350)throw new Error('Export a built site of at most 350 files and 15 MB.');
    return true;
  }});
  const roots=[...names].filter(name=>/(^|\/)index\.html$/.test(name))
    .map(name=>name.slice(0,-10)).filter(root=>[...names].every(name=>name.startsWith(root)));
  if(roots.length!==1 || !files[roots[0]+'index.html']?.length)throw new Error('Choose a static export containing index.html.');
  return [...names].map(name=>{
    const relative=name.slice(roots[0].length);
    if(/(^|\/)(node_modules|package\.json|package-lock\.json|src|DESIGN\.md)(\/|$)/i.test(relative))
      throw new Error('Choose only the static build. Leave source and design files out.');
    return {name:relative,bytes:files[name]};
  });
}
