import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

// Staging uses a per-application Unix socket. The worker has no TCP listener
// and its only shared directory contains the socket and a rotating local key.
export function reviewSocket(dir) {
  return {socketPath:path.join(dir,'browser.sock'),keyPath:path.join(dir,'access')};
}
export function socketReview(dir,html,target,signal) {
  const {socketPath,keyPath}=reviewSocket(dir);
  const key=fs.readFileSync(keyPath,'utf8');
  if(!/^[a-f0-9]{64}$/.test(key)) throw Error('Invalid worker setup');
  return new Promise((resolve,reject)=>{
    const req=http.request({socketPath,method:'POST',signal,
      path:'/review'+(target?'?component='+encodeURIComponent(target):''),
      headers:{'Content-Type':'text/html','Authorization':'Bearer '+key}},res=>{
      const chunks=[];
      let size=0;
      res.on('error',reject);
      res.on('data',chunk=>{
        size+=chunk.length;
        if(size>16*1024*1024) res.destroy(Error('Review exceeded size limit'));
        else chunks.push(chunk);
      });
      res.on('end',()=>{
        if(res.statusCode!==200) return reject(Error('Review unavailable'));
        try{resolve(JSON.parse(Buffer.concat(chunks)))}catch(e){reject(e)}
      });
    });
    req.on('error',reject);
    req.end(html);
  });
}
