// Fixed-window limiter held in memory. Correct for one server instance (the current Render setup);
// move the counters to the database before running more than one.
const MAX_KEYS=50000;
export function rateLimit({name,max,windowMs,key,now=Date.now}){
 const hits=new Map();
 return (req,res,next)=>{
  const t=now(),k=key(req);let h=hits.get(k);
  if(!h||h.reset<=t){if(hits.size>=MAX_KEYS)for(const [a,b] of hits)if(b.reset<=t)hits.delete(a);if(hits.size>=MAX_KEYS)hits.delete(hits.keys().next().value);h={n:0,reset:t+windowMs};hits.set(k,h);}
  h.n++;if(h.n<=max)return next();
  const wait=Math.ceil((h.reset-t)/1000);res.locals.errorCode='RATE_LIMITED';res.set('Retry-After',String(wait));
  return res.status(429).json({error:{code:'RATE_LIMITED',message:`Too many ${name}. Please wait ${wait>90?Math.ceil(wait/60)+' minutes':wait+' seconds'} and try again.`}});
 };
}
// Render is served through Cloudflare, which sets this header itself and overwrites any value a visitor sends.
export const clientIp=req=>String(req.headers['cf-connecting-ip']||req.socket.remoteAddress||'unknown');
export const byUser=req=>req.user?.id||clientIp(req);
