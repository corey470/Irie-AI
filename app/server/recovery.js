import {createHash,randomBytes} from 'node:crypto';
import {publicOrigin} from './billing.js';
import {findUserByEmail, db_, persistNow, hashPassword, addEvent} from './store.js';

const digest = value => createHash('sha256').update(value).digest('hex');

export function resetEmail(to, link) {
  return {
    from:process.env.IRIE_RECOVERY_FROM, to:[to], subject:'Reset your Irie AI password',
    text:'Use this link to choose a new password for Irie AI. It expires in one hour and works once.\n\n'+link+
      '\n\nIf you didn’t request a reset, you can ignore this email.',
  };
}

export function recoveryRoutes(app) {
  const origin=publicOrigin();
  const key=process.env.RESEND_API_KEY;
  const limits=new Map();
  const allow=(id,max)=>{
    const now=Date.now();
    if (limits.size>10000) {
      for (const [key,item] of limits) if(item.until<=now) limits.delete(key);
      if(limits.size>10000) return false;
    }
    if (!limits.has(id) || limits.get(id).until<=now) limits.set(id,{until:now+900000,count:0});
    return ++limits.get(id).count<=max;
  };

  app.post('/api/auth/forgot',(req,res)=>{
    if (!key || !origin || !process.env.IRIE_RECOVERY_FROM)
      return res.status(503).json({error:'Password reset email is unavailable. Contact support.'});
    if (!allow('ip:'+req.ip,10)) return res.status(429).json({error:'Try again in 15 minutes.'});
    const email=String(req.body?.email || '').slice(0,320).trim().toLowerCase();
    res.json({sent:true});
    if (!allow('email:'+digest(email),3)) return;
    const user=findUserByEmail(email);
    if (!user) return;
    const token=randomBytes(32).toString('base64url');
    const hash=digest(token);
    delete user.resetToken;
    user.resetHash=hash;
    user.resetExpires=Date.now()+3600000;
    persistNow();
    const link=origin+'/reset-password#token='+token;
    fetch('https://api.resend.com/emails',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
      headers:{authorization:'Bearer '+key,'content-type':'application/json'},
      body:JSON.stringify(resetEmail(user.email,link)),
    }).then(response=>{if (!response.ok) throw Error();}).catch(()=>{
      if (user.resetHash===hash) {
        delete user.resetHash;
        delete user.resetExpires;
        persistNow();
      }
      console.warn('Account recovery email delivery failed.');
    });
  });
  app.post('/api/auth/reset',(req,res)=>{
    const {token,password}=req.body || {};
    if (!allow('reset:'+req.ip,20)) return res.status(429).json({error:'Try again in 15 minutes.'});
    if (typeof password!=='string' || password.length<8 || password.length>1024)
      return res.status(400).json({error:'Use 8 to 1024 characters.'});
    const hash=typeof token==='string' && token.length===43 ? digest(token) : null;
    const user=hash && db_().users.find(u=>u.resetHash===hash);
    if (!user || !(user.resetExpires>Date.now()))
      return res.status(400).json({error:'This link is invalid or expired. Request a new one.'});
    user.password=hashPassword(password);
    delete user.resetToken;
    delete user.resetHash;
    delete user.resetExpires;
    db_().sessions=db_().sessions.filter(s=>s.userId!==user.id);
    addEvent(user.id,'reset-password',{});
    persistNow();
    res.json({ok:true});
  });
}
