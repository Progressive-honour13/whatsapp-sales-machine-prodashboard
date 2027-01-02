// The prepared films of the Academy. They are not in the public folder: a film opens only through a link that the server signs for a person whose plan includes the lesson.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','academy-films'),LIFE=4*3600;
export const list=()=>{try{return JSON.parse(fs.readFileSync(path.join(dir,'films.json'),'utf8')).films}catch{return []}};
const secret=()=>crypto.createHmac('sha256',process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_ANON_KEY||'local').update('academy films').digest();
const sign=(file,until)=>crypto.createHmac('sha256',secret()).update(`${file}|${until}`).digest('base64url').slice(0,32);
const link=(file,until=Math.floor(Date.now()/1000)+LIFE)=>`/academy/films/${file}?until=${until}&key=${sign(file,until)}`;
const OWN=/^\/academy\/films\/([\w-]+)\.mp4$/;
// The address in the database has no key. It gets one here, for four hours, after the plan was checked.
export const open=v=>{const id=v?.kind==='file'&&OWN.exec(v.ref||'')?.[1];return id?{...v,ref:link(id+'.mp4'),captions:fs.existsSync(path.join(dir,id+'.vtt'))?link(id+'.vtt'):null}:v};
// Three sentences in the written lessons name a button or a plan by an old name. The films say the new ones.
const FIX=[['Press Save record.','Press Save.'],['“Mark lesson complete”','“Mark module complete”'],['Use Automation, on Growth and above,','Use Automation, on Pro and above,']];
// Gives every lesson without a video its film. The title must match, so a lesson the owner has rewritten keeps its place for a new film.
export async function attach(db,by){const ok=r=>{if(r.error)throw Error('academy films: '+r.error.code);return r.data},films=list(),courses=ok(await db.from('academy_courses').select('id,number')),lessons=ok(await db.from('academy_lessons').select('id,course_id,position,title,video_kind,steps').limit(1000));let added=0,kept=0,other=0,corrected=0;
 for(const l of lessons){const steps=l.steps.map(x=>FIX.reduce((t,[a,b])=>t.replace(a,b),x));if(steps.join()!==l.steps.join())corrected+=ok(await db.from('academy_lessons').update({steps,updated_at:new Date().toISOString()}).eq('id',l.id).select('id')).length;if(l.video_kind){kept++;continue}const n=courses.find(c=>c.id===l.course_id)?.number,f=films.find(x=>x.course===n&&x.title===l.title);if(!f||!fs.existsSync(path.join(dir,f.id+'.mp4'))){other++;continue}
  const now=new Date().toISOString(),d=ok(await db.from('academy_lessons').update({video_kind:'file',video_ref:`/academy/films/${f.id}.mp4`,video_seconds:f.seconds,video_added_at:now,updated_at:now,...(by?{updated_by:by}:{})}).eq('id',l.id).is('video_kind',null).select('id'));added+=d.length}
 return {added,kept,corrected,without:other,prepared:films.length}}
export function registerFilms({app}){app.get('/academy/films/:file',(req,res)=>{const file=req.params.file,until=Number(req.query.until),key=String(req.query.key||'');const no=(s,m)=>res.status(s).set('Cache-Control','no-store').type('txt').send(m);
 if(!/^[\w-]+\.(mp4|vtt)$/.test(file))return no(404,'Not found.');const want=Buffer.from(sign(file,until)),got=Buffer.from(key);if(!Number.isInteger(until)||want.length!==got.length||!crypto.timingSafeEqual(want,got))return no(403,'Open this film from its lesson in the Academy.');if(until*1000<Date.now())return no(410,'This link is too old. Open the lesson again.');
 res.set({'Cache-Control':'private, max-age=14400','Content-Disposition':'inline','X-Robots-Tag':'noindex'});res.type(file.endsWith('.vtt')?'text/vtt; charset=utf-8':'video/mp4');res.sendFile(path.join(dir,file),{acceptRanges:true,cacheControl:false,dotfiles:'deny'},e=>{if(e&&!res.headersSent)no(404,'Not found.')})})}
