// Keep the full hold set during the beta. Removing the beta flag or deploying
// the previous image restores the original holding page.
export const freeBeta = process.env.IRIE_FREE_BETA === '1';
export const customerWorkspace = freeBeta || process.env.IRIE_V1_WORKSPACE === '1';

const publicApi = /^\/(?:health|session|usage|admin\/(?:request|verify|report|change|logout)|auth\/(?:signup|login|logout|forgot|reset)|starters\/[\w-]+|preview\/[\w-]+|templates|projects)\/?$/;
const draftApi = /^\/projects\/prj_[\w-]{12}(?:\/(?:draft|content|web-agent|rehearsal|studio|facts|story|share|export|duplicate|appointment-test|call-rehearsal|design-activity|design-site(?:\/stop)?|check-design|redesign(?:\/[\w-]+(?:\/screens\/\d+\/[\w-]+)?)?|reviews\/[\w-]+\/[\w.-]+|design-history\/[\w-]+\/copy))?\/?$/;
const stagingHost = 'stage-irie-ai.coreysteward.com';
const stagingMiaRoutes = [
  [/^\/projects\/(prj_[\w-]{12})\/mia-embed\/?$/, ['GET','HEAD','PUT','DELETE']],
  [/^\/mia\/private\/(prj_[\w-]{12})(?:\/call|\/booking\/[\w-]{1,100})?\/?$/, ['GET','HEAD','POST']],
  [/^\/mia\/agents\/(prj_[\w-]{12})\/tools\/(?:times|book|status|prepare_staff_message|save_staff_message)\/?$/, ['POST']],
];

export function isStagingMiaRehearsal(req, now = Date.now()) {
  if (req.hostname !== stagingHost || process.env.IRIE_PUBLIC_ORIGIN?.replace(/\/$/,'') !== `https://${stagingHost}`) return false;
  const match = /^(prj_[\w-]{12}):(\d{13})$/.exec(process.env.IRIE_STAGING_MIA_REHEARSAL || '');
  if (!match) return false;
  const [, project, expiry] = match;
  const deadline = Number(expiry);
  if (deadline <= now || deadline - now > 2 * 60 * 60_000) return false;
  return stagingMiaRoutes.some(([path, methods]) => methods.includes(req.method) && path.exec(req.path)?.[1] === project);
}

export function paused(res) {
  return res.status(503).json({code:'free_beta',error:'This action is paused. Website drafts and private agent rehearsals are available.'});
}

export function installBeta(app) {
  // Keep sign-in cookies and private links on the canonical origin. Stripe
  // deliveries and infrastructure health checks still reach their handlers.
  app.use((req,res,next)=>{
    if (req.hostname !== 'irie-ai.coreysteward.com' || req.path==='/api/health' || req.path==='/api/billing/webhook') return next();
    if (req.method!=='GET' && req.method!=='HEAD') return paused(res);
    return res.redirect(302,'https://ai.irielaunch.com'+req.originalUrl);
  });
  app.use('/api',(req,res,next)=>{
    if(req.method==='POST' && /^\/projects\/prj_[\w-]{12}\/studio-reply$/.test(req.path))return next();
    res.set('Cache-Control','private, no-store');
    // Preserve signature verification for Stripe deliveries. No checkout,
    // portal, provider setup, generation or live voice endpoints are exposed.
    if (req.method==='POST' && req.path==='/billing/webhook') return next();
    if (req.method==='POST' && req.path==='/website-guide') return next();
    if (req.method==='POST' && /^\/projects\/prj_[\w-]{12}\/draft\/voice\/(?:call|estimate-tool)\/?$/.test(req.path)) return next();
    if (['GET','HEAD'].includes(req.method) && /^\/projects\/prj_[\w-]{12}\/draft\/estimates\/?$/.test(req.path)) return next();
    if (['GET','HEAD','POST','DELETE'].includes(req.method) && /^\/projects\/prj_[\w-]{12}\/draft\/invite\/?$/.test(req.path)) return next();
    if (['GET','HEAD'].includes(req.method) && /^\/guest-preview\/prj_[\w-]{12}\/(?:session|html)\/?$/.test(req.path)) return next();
    if (req.method==='POST' && /^\/guest-preview\/prj_[\w-]{12}\/(?:session|voice\/call)\/?$/.test(req.path)) return next();
    if (['GET','HEAD'].includes(req.method) && /^\/preview\/[\w-]{24}\/replies\/?$/.test(req.path)) return next();
    if (req.method==='POST' && /^\/preview\/[\w-]{24}\/(?:requests|questions)\/?$/.test(req.path)) return next();
    if (req.method==='POST' && req.path==='/mia-brief') return next();
    if (['GET','HEAD','POST'].includes(req.method) && /^\/projects\/prj_[\w-]{12}\/mia-book\/?$/.test(req.path)) return next();
    if (['GET','HEAD','POST','PATCH'].includes(req.method) && /^\/projects\/prj_[\w-]{12}\/questions\/?$/.test(req.path)) return next();
    if (['GET','HEAD','POST','PUT','DELETE'].includes(req.method) && /^\/projects\/prj_[\w-]{12}\/recordings\/?$/.test(req.path)) return next();
    if (['GET','HEAD'].includes(req.method) && /^\/(?:projects\/prj_[\w-]{12}|preview\/[\w-]{24})\/recordings\/[a-z]+(?:-\d+)?\/[a-f0-9-]{36}\/?$/.test(req.path)) return next();
    if (publicApi.test(req.path) || draftApi.test(req.path)) return next();
    if (['GET', 'HEAD', 'PATCH', 'DELETE'].includes(req.method) && /^\/projects\/prj_[\w-]{12}\/mia-messages\/?$/.test(req.path))
      return next();
    if (isStagingMiaRehearsal(req)) {
      req.stagingMiaRehearsal = true;
      return next();
    }
    if (req.hostname==='stage-irie-ai.coreysteward.com' &&
        process.env.IRIE_PUBLIC_ORIGIN?.replace(/\/$/,'')==='https://stage-irie-ai.coreysteward.com' &&
        /^\/retell-pilot(?:\/(?:tool|event|inbound|start|refresh|stop))?\/?$/.test(req.path)) return next();
    return paused(res);
  });
  app.use((req,res,next)=>{
    if (/^\/(?:admin|preview|private-preview|draft|projects|reset-password|signup|login)(?:\/|$)/i.test(req.path))
      res.set({'X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'});
    next();
  });
}
