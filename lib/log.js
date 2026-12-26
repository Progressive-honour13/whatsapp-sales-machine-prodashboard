// One JSON line per event. Never pass request bodies, tokens, messages, names, emails or phone numbers.
import crypto from 'node:crypto';
const clean=v=>String(v??'').replace(/Bearer\s+\S+/gi,'Bearer [REDACTED]').replace(/\b(sk|pk)[-_][A-Za-z0-9_-]{6,}/g,'[REDACTED]').replace(/eyJ[A-Za-z0-9_-]{10,}[.\w-]*/g,'[REDACTED]').replace(/[^\s@"']+@[^\s@"']+\.[a-z]{2,}/gi,'[EMAIL]').replace(/(?<![\w-])\+?\d[\d\s-]{8,}\d(?![\w-])/g,'[NUMBER]').slice(0,300);
export function log(level,event,fields={}){
 const out={time:new Date().toISOString(),level,event};
 for(const [k,v] of Object.entries(fields)){if(v===undefined||v===null)continue;// IDs and payment references are needed to trace a problem, so they are kept whole.
  out[k]=(k==='requestId'||k==='reference')&&/^[\w.=-]{1,120}$/.test(v)?v:v instanceof Error?clean(v.message):typeof v==='string'?clean(v):typeof v==='number'||typeof v==='boolean'?v:clean(JSON.stringify(v));}
 (level==='error'?console.error:console.log)(JSON.stringify(out));
}
// Gives every API request an ID (also returned to the browser) and records failures.
export function requestLog(req,res,next){
 req.id=crypto.randomUUID();res.set('X-Request-Id',req.id);const started=Date.now();
 res.on('finish',()=>{const ms=Date.now()-started;if(res.statusCode>=500||res.statusCode===429||ms>5000)log(res.statusCode>=500?'error':'warn','request_problem',{requestId:req.id,method:req.method,path:req.baseUrl+req.path.replace(/[0-9a-f-]{36}/gi,':id'),status:res.statusCode,code:res.locals.errorCode,ms,userId:req.user?.id?crypto.createHash('sha256').update(req.user.id).digest('hex').slice(0,12):undefined});});
 next();
}
