import fs from 'node:fs';
import {randomBytes} from 'node:crypto';
import {reviewSocket} from './reviewTransport.js';
import { validTarget } from './componentCapture.js';
// Separate, private renderer for hosts that cannot start a sandboxed browser
// inside the application container. Never accept URLs or expose browser control.
import { timingSafeEqual } from 'node:crypto';
import express from 'express';
import { inspectHtml } from './designReview.js';

const dir=process.env.IRIE_REVIEW_DIRECTORY;
const key = dir ? randomBytes(32).toString('hex') : process.env.IRIE_REVIEW_KEY;
if (!key || key.length < 32) throw Error('The review worker needs a private key of at least 32 characters.');
const expected = Buffer.from('Bearer ' + key);
const worker = express();
worker.disable('x-powered-by');
worker.post('/review', (req,res,next) => {
  const given = Buffer.from(req.get('authorization') || '');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return res.sendStatus(401);
  next();
}, express.text({type:'text/html',limit:'8mb',inflate:false}),async (req,res) => {
  if (typeof req.body !== 'string') return res.sendStatus(400);
  if (req.query.component !== undefined && req.query.component!=='page' && !validTarget(req.query.component)) return res.sendStatus(400);
  const cancel = new AbortController();
  res.once('close', () => cancel.abort());
  try {
    const results = await inspectHtml(req.body,AbortSignal.any([cancel.signal,AbortSignal.timeout(27000)]),undefined,req.query.component);
    res.setHeader('Cache-Control','no-store');
    res.json(results);
  } catch { if (!res.destroyed) res.sendStatus(503); }
});
worker.use((err,req,res,next) => res.sendStatus(err.status || 400));
if(dir) {
  const {socketPath,keyPath}=reviewSocket(dir);
  process.umask(0o007);
  fs.rmSync(socketPath,{force:true});
  fs.writeFileSync(keyPath,key,{mode:0o640});
  worker.listen(socketPath,()=>console.log('Private review socket ready.'));
} else worker.listen(Number(process.env.IRIE_REVIEW_PORT || 44892),'127.0.0.1',() => console.log('Local review worker ready.'));
