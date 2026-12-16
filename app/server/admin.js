import {createHash,randomBytes,randomInt,timingSafeEqual} from 'node:crypto';
import {ownerStripe} from './ownerStripe.js';
import {publicOrigin} from './billing.js';
import {changeAccess,ownerReport} from './ownerControls.js';
import {db_,persistNow} from './store.js';
import {activityReport} from './betaActivity.js';

const hash=value=>createHash('sha256').update(value).digest();
const ticket=()=>randomBytes(32).toString('base64url');
const challenge='__Host-irie_owner_challenge';
const session='__Host-irie_owner';
const cookie={secure:true,httpOnly:true,sameSite:'strict',path:'/'};
const tenMinutes=600000;
const lifetime=8*3600000;

// This mailbox is configured outside the customer store. A signup, customer
// password or existing user session never establishes dashboard access.
async function deliver(email,code) {
  const response=await fetch('https://api.resend.com/emails',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
    headers:{authorization:'Bearer '+process.env.RESEND_API_KEY,'content-type':'application/json'},
    body:JSON.stringify({from:process.env.IRIE_RECOVERY_FROM,to:[email],subject:'IRiE AI dashboard sign-in',
      text:'Your IRiE AI owner code is '+code+'. It expires in 10 minutes. Enter it only in the browser where you requested it. If you did not request this code, ignore this email.'}),
  });
  if (!response.ok) throw Error('Delivery failed');
}

export function adminRoutes(app,{send=deliver,clock=Date.now,store=db_,save=persistNow,stripeClient}={}) {
  const email=process.env.IRIE_ADMIN_EMAIL?.trim().toLowerCase();
  const origin=publicOrigin();
  const stripe=ownerStripe({store,save,clock,actor:email,client:stripeClient});
  const pending=new Map(),sessions=new Map(),attempts=new Map();
  const clearExpired=now=>{
    for (const map of [pending,sessions,attempts])
      for (const [key,item] of map) if (item.until<=now) map.delete(key);
  };
  const allowed=(id,max,now)=>{
    if (attempts.size>=5000 && !attempts.has(id)) return false;
    if (!attempts.has(id)) attempts.set(id,{count:0,until:now+tenMinutes});
    return ++attempts.get(id).count<=max;
  };
  const unavailable=res=>res.status(503).json({error:'Owner sign-in is unavailable.'});
  const expired=res=>res.status(401).json({error:'Request a new code and try again.'});
  const limited=res=>res.status(429).json({error:'Too many attempts. Try again in 10 minutes.'});
  app.use('/api/admin',(req,res,next)=>{
    res.set({'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','X-Frame-Options':'DENY'});
    if (!email || !origin || !process.env.RESEND_API_KEY || !process.env.IRIE_RECOVERY_FROM) return unavailable(res);
    if (req.method!=='POST' || req.get('Origin')!==origin || !req.is('application/json'))
      return res.status(403).json({error:'Open the dashboard on its original site.'});
    clearExpired(clock());
    next();
  });
  app.post('/api/admin/request',async(req,res)=>{
    const now=clock();
    if (!allowed('ip:'+req.ip,8,now)) return limited(res);
    const address=typeof req.body?.email==='string'?req.body.email.trim().toLowerCase():'';
    const key=ticket();
    res.cookie(challenge,key,{...cookie,maxAge:tenMinutes});
    // Never send to the submitted address. Decoys get the same public response.
    if (!timingSafeEqual(hash(address),hash(email)) || !allowed('mail',4,now)) return res.json({ok:true});
    const code=String(randomInt(100000000)).padStart(8,'0');
    const secret=hash(key).toString('hex');
    pending.set(secret,{digest:hash(key+code),tries:0,until:now+tenMinutes});
    try { await send(email,code); }
    catch { pending.delete(secret);return unavailable(res); }
    res.json({ok:true});
  });
  app.post('/api/admin/verify',(req,res)=>{
    const now=clock();
    if (!allowed('verify:'+req.ip,30,now)) return limited(res);
    const key=req.cookies[challenge] || '';
    const secret=hash(key).toString('hex');
    const item=pending.get(secret);
    if (!item) return expired(res);
    const code=typeof req.body?.code==='string'?req.body.code.trim():'';
    if (!/^\d{8}$/.test(code) || !timingSafeEqual(item.digest,hash(key+code))) {
      if (++item.tries>=5) {pending.delete(secret);return expired(res);}
      return res.status(400).json({error:'That code did not match. Check your email.'});
    }
    pending.clear();
    sessions.delete(hash(req.cookies[session]||'').toString('hex'));
    const token=ticket();
    sessions.set(hash(token).toString('hex'),{until:now+lifetime});
    res.clearCookie(challenge,cookie);
    res.cookie(session,token,{...cookie,maxAge:lifetime});
    res.json({ok:true});
  });
  app.post('/api/admin/stripe',async(req,res)=>{
    if (!sessions.has(hash(req.cookies[session]||'').toString('hex'))) return expired(res);
    if(!allowed('owner-stripe',100,clock()))return limited(res);
    const result=await stripe.handle(req.body || {});
    res.status(result.error?result.status:200).json(result);
  });
  app.post(['/api/admin/report','/api/admin/change'],(req,res)=>{
    if (!sessions.has(hash(req.cookies[session]||'').toString('hex'))) return expired(res);
    const db=store(),now=clock(),input=req.body || {};
    if(req.path.replace(/\/$/,'')==='/api/admin/change'){
      if(!allowed('owner-writes',120,now))return limited(res);
      const result=changeAccess(db,input,email,now,save);
      return res.status(result.status || 200).json(result);
    }
    const report=ownerReport(db,activityReport(db,input,now),input);
    report.system.stripeMode=stripe.mode;
    res.json(report);
  });
  app.post('/api/admin/logout',(req,res)=>{
    sessions.delete(hash(req.cookies[session]||'').toString('hex'));
    pending.delete(hash(req.cookies[challenge]||'').toString('hex'));
    res.clearCookie(challenge,cookie);
    res.clearCookie(session,cookie);
    res.json({ok:true});
  });
}
