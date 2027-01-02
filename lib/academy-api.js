// The Academy: courses and lessons from the database. Lesson text and video addresses leave the server only when the workspace's plan includes the course.
import {z} from 'zod';import {LESSONS} from './academy.js';import * as FILMS from './academy-films.js';
const uuid=z.string().uuid(),text=(a,b)=>z.string().trim().min(a).max(b),list=(n,l)=>z.array(text(1,l)).max(n).default([]);
const COURSE=z.object({number:z.number().int().min(1).max(999),category_id:uuid,title:text(3,140),summary:z.string().trim().max(600).default(''),objectives:list(10,200),instructor:text(2,80).default('Daniel Morgan'),cover:z.preprocess(v=>v===''?null:v,z.string().trim().max(500).regex(/^(\/academy\/[\w./-]+|https:\/\/[^\s"<>]+)$/,'Use a picture on this website or an address that starts with https://.').nullable()).default(null),tier:z.number().int().min(0).max(4),status:z.enum(['draft','published','unpublished']).default('draft')}).strict();
const LESSON=z.object({title:text(3,140),summary:z.string().trim().max(400).default(''),objectives:list(8,200),steps:list(20,900),mistakes:list(8,400),action:z.string().trim().max(600).default(''),principle:z.string().trim().max(1200).default(''),example:z.string().trim().max(900).default(''),key_messages:list(4,120),sources:list(6,300),minutes:z.number().int().min(1).max(300)}).strict();
export function readVideo(v){ // A YouTube link of any usual shape, or a video file.
 let u;try{u=new URL(String(v).trim(),'https://this.site')}catch{return null}const own=u.origin==='https://this.site';
 if(own)return /^\/academy\/(videos|films)\/[\w-]+\.(mp4|webm)$/.test(u.pathname)&&!u.search?{kind:'file',ref:u.pathname}:null;
 if(u.protocol!=='https:'||u.username||u.password)return null;const h=u.hostname.replace(/^(www|m)\./,''),id=h==='youtu.be'?u.pathname.slice(1):['youtube.com','youtube-nocookie.com'].includes(h)?u.searchParams.get('v')||/^\/(?:embed|shorts|live)\/([\w-]+)/.exec(u.pathname)?.[1]:null;
 if(id!==null)return /^[\w-]{11}$/.test(id||'')?{kind:'youtube',ref:id}:null;return /\.(mp4|webm)$/i.test(u.pathname)&&u.href.length<=500?{kind:'file',ref:u.href}:null}
// What to film, written from the lesson itself, so the video and the text cannot drift apart.
export function brief(c,l,next){const n=(x,i)=>`${i+1}. ${x}`,app=l.steps.filter(s=>/\b(Open|Press|Choose|Filter|Tick|Enter|Use the search)\b/.test(s)),talk=l.steps.filter(s=>!app.includes(s)),D=c.instructor;return `VIDEO BRIEF: Course ${c.number}, Lesson ${l.position}
${c.title}: ${l.title}
Status: ${l.video_kind?'VIDEO ADDED':'VIDEO NOT YET ADDED'}
Length: 5 to 10 minutes, never under 5. Wide picture, 16:9, 1080p, 30 frames a second. Subtitles in English.

PRESENTER, THE SAME IN EVERY LESSON
${D}, as in the reference picture daniel-morgan-instructor.png: short dark hair, light stubble, navy WSM Pro jacket, white shirt, emerald tie and pocket square, in the same studio. One voice for all lessons: warm, clear, relaxed, about 130 words a minute. No other presenter and no stock pictures.

TWO WAYS TO SHOW HIM
A. FULL SCREEN: ${D} teaches to the camera. Begin medium-wide, move in slowly for an important sentence, move out again before the next subject.
B. REAL APPLICATION: the real WSM Pro fills the screen, with invented records only, and ${D} is in a round window at the bottom right. Show the whole page first, move in on the control, mark it, show the click, then move out to show the result. Move the round window if it would cover the control.

1. OPENING. A, medium-wide
“${l.example}”
“Hello, I am ${D}. In this lesson: ${l.title}. ${l.summary}”

2. WHAT YOU WILL LEARN. A
${l.objectives.map(n).join('\n')}

3 AND 4. TEACH AND SHOW
The business principle. A, slow move in on the last sentence
“${l.principle}”
${talk.map(s=>`A. Say: “${s}”`).join('\n')}
${app.map(s=>`B. Do it in the real program while saying: “${s}”`).join('\n')}

WORDS ON THE SCREEN, at the moment he says them, for at least four seconds
${(l.key_messages||[]).map(m=>`- ${m}`).join('\n')||'- Choose one sentence worth remembering'}

5. COMMON MISTAKES. A
${l.mistakes.map(m=>`“${m}”`).join('\n')}

6. YOUR ACTION. A, with the task on the screen
“Before the next lesson, do this. ${l.action}”

7. CLOSING. A, medium-wide
“${next?`Well done. The next lesson is: ${next.title}. I will see you there.`:`Well done. You have finished ${c.title}. Mark the lesson as complete, and choose your next course.`}”
${(l.sources||[]).length?`\nSOURCES, in the text under the video\n${l.sources.map(s=>`- ${s}`).join('\n')}\n`:''}
BEFORE IT IS ADDED
Every button name matches the current program, and everything is readable on a phone. No real customer, phone number or address can be seen. The presenter and voice match the earlier lessons. The example is invented and is not presented as a real case.`}
export function registerAcademy({app,auth,requireWorkspace,requirePlatformAdmin,rpc,adminDb,safe,rateLimit,byUser,kit,site}){
 const {run,bad,parse,ok,audit}=kit,ws=[auth,requireWorkspace],admin=[auth,requirePlatformAdmin],A='/api/admin/academy',learn=rateLimit({name:'lesson updates',max:120,windowMs:60000,key:byUser}),now=()=>new Date().toISOString(),idOf=v=>parse(z.object({id:uuid}),{id:v}).id;
 const open=r=>{if(r.ok)return r.video?{...r,video:FILMS.open(r.video)}:r;if(r.code==='LOCKED')throw bad('This course is included with a higher plan.','PLAN_UPGRADE_REQUIRED',403);throw bad('Lesson not found.','LESSON_NOT_FOUND',404)};
 // ---- students
 app.get('/api/academy',...ws,run('load the Academy',async req=>{const [home,p]=await Promise.all([rpc('academy_home',{p_user:req.user.id,p_workspace:req.activeWorkspaceId}),req.db.from('academy_progress').select('lesson,score,completed_at').eq('user_id',req.user.id)]);return {...home,progress:ok(p),quizzes:LESSONS.map(({n,title,summary,minutes})=>({n,title,summary,minutes}))}}));
 app.get('/api/academy/lessons/:id',...ws,learn,run('open this lesson',async req=>open(await rpc('academy_lesson',{p_user:req.user.id,p_workspace:req.activeWorkspaceId,p_lesson:idOf(req.params.id)}))));
 app.post('/api/academy/lessons/:id',...ws,learn,run('save your progress',async req=>{const p=parse(z.object({done:z.boolean().optional(),seconds:z.number().int().min(0).max(36000).optional()}).strict().refine(x=>x.done!==undefined||x.seconds!==undefined,'Nothing to save.'),req.body);return open(await rpc('academy_mark',{p_user:req.user.id,p_workspace:req.activeWorkspaceId,p_lesson:idOf(req.params.id),p_done:p.done??null,p_seconds:p.seconds??null}))}));
 // Reading with a quiz. It opens with the course it belongs to.
 const quiz=async req=>{const l=LESSONS.find(i=>i.n===req.params.n),need=l?await rpc('academy_quiz_tier',{p_quiz:l.n}):null;if(!l||need===null)throw bad('Lesson not found.','LESSON_NOT_FOUND',404);if(Number(await rpc('wsm_workspace_tier',{p_workspace:req.activeWorkspaceId}))<need)throw bad('This lesson is included with a higher plan.','PLAN_UPGRADE_REQUIRED',403);return l};
 app.get('/api/academy/:n',...ws,run('open this lesson',async req=>{const l=await quiz(req);return {n:l.n,title:l.title,summary:l.summary,minutes:l.minutes,sections:l.sections,exercise:l.exercise,quiz:l.quiz.map(({q,options})=>({q,options}))}}));
 app.post('/api/academy/:n',...ws,learn,run('mark this lesson',async req=>{const l=await quiz(req),a=parse(z.object({answers:z.array(z.number().int().min(0).max(9)).length(l.quiz.length)}),req.body),right=l.quiz.map((q,i)=>q.answer===a.answers[i]),score=Math.round(right.filter(Boolean).length/right.length*100),passed=score>=60;
  if(passed){const old=ok(await adminDb.from('academy_progress').select('score').eq('user_id',req.user.id).eq('lesson',l.n).limit(1))[0];if(!old||old.score<score)ok(await adminDb.from('academy_progress').upsert({user_id:req.user.id,lesson:l.n,score,completed_at:now()},{onConflict:'user_id,lesson'}))}return {score,passed,right,why:l.quiz.map(q=>q.why)}}));
 // ---- the platform administrator
 const stamp=req=>({updated_at:now(),updated_by:req.user.id}),gone=()=>bad('This no longer exists.','NOT_FOUND',404),desk=()=>rpc('academy_desk',{}),done=(req,what,id)=>{site.forget();audit(req,'academy.'+what,id)},clash=e=>{if(e?.code==='23505')throw bad('That number or name is already used.');throw e};
 app.get(A,...admin,run('load the courses',desk));
 app.post(A+'/categories',...admin,run('save this category',async(req,res)=>{const p=parse(z.object({title:text(2,80),position:z.number().int().min(0).max(999).default(99)}).strict(),req.body);try{const d=ok(await adminDb.from('academy_categories').insert(p).select('id'))[0];done(req,'category.added',d.id);res.status(201);return d}catch(e){clash(e)}}));
 app.put(A+'/categories/:id',...admin,run('save this category',async req=>{const p=parse(z.object({title:text(2,80),position:z.number().int().min(0).max(999)}).strict(),req.body);try{const d=ok(await adminDb.from('academy_categories').update(p).eq('id',idOf(req.params.id)).select('id'));if(!d.length)throw gone();done(req,'category.changed',d[0].id);return d[0]}catch(e){clash(e)}}));
 app.delete(A+'/categories/:id',...admin,run('delete this category',async req=>{const i=idOf(req.params.id);if(ok(await adminDb.from('academy_courses').select('id').eq('category_id',i).limit(1)).length)throw bad('Move its courses to another category first.','IN_USE',409);if(!ok(await adminDb.from('academy_categories').delete().eq('id',i).select('id')).length)throw gone();done(req,'category.deleted',i);return {ok:true}}));
 const saveCourse=async(req,i)=>{const p=parse(COURSE,req.body);if(p.status==='published'&&!(i&&ok(await adminDb.from('academy_lessons').select('id').eq('course_id',i).limit(1)).length))throw bad('Add at least one lesson before you publish.');try{const d=ok(i?await adminDb.from('academy_courses').update({...p,...stamp(req)}).eq('id',i).select('id'):await adminDb.from('academy_courses').insert({...p,updated_by:req.user.id}).select('id'));if(!d.length)throw gone();done(req,i?'course.changed':'course.added',d[0].id);return d[0]}catch(e){clash(e)}};
 app.post(A+'/courses',...admin,run('save this course',async(req,res)=>{const d=await saveCourse(req);res.status(201);return d}));app.put(A+'/courses/:id',...admin,run('save this course',req=>saveCourse(req,idOf(req.params.id))));
 app.post(A+'/courses/:id/lessons',...admin,run('save this lesson',async(req,res)=>{const course_id=idOf(req.params.id),p=parse(LESSON,req.body);if(!ok(await adminDb.from('academy_courses').select('id').eq('id',course_id).limit(1)).length)throw gone();const last=ok(await adminDb.from('academy_lessons').select('position').eq('course_id',course_id).order('position',{ascending:false}).limit(1))[0]?.position||0,d=ok(await adminDb.from('academy_lessons').insert({...p,course_id,position:last+1,updated_by:req.user.id}).select('id'))[0];done(req,'lesson.added',d.id);res.status(201);return d}));
 app.put(A+'/lessons/:id',...admin,run('save this lesson',async req=>{const d=ok(await adminDb.from('academy_lessons').update({...parse(LESSON,req.body),...stamp(req)}).eq('id',idOf(req.params.id)).select('id'));if(!d.length)throw gone();done(req,'lesson.changed',d[0].id);return d[0]}));
 app.delete(A+'/lessons/:id',...admin,run('delete this lesson',async req=>{const d=ok(await adminDb.from('academy_lessons').delete().eq('id',idOf(req.params.id)).select('id,course_id'));if(!d.length)throw gone();if(!ok(await adminDb.from('academy_lessons').select('id').eq('course_id',d[0].course_id).limit(1)).length)ok(await adminDb.from('academy_courses').update({status:'unpublished',...stamp(req)}).eq('id',d[0].course_id).eq('status','published').select('id'));done(req,'lesson.deleted',d[0].id);return {ok:true}}));
 app.post(A+'/courses/:id/order',...admin,run('change the order',async req=>{const r=await rpc('academy_order',{p_course:idOf(req.params.id),p_ids:parse(z.object({ids:z.array(uuid).min(1).max(200)}).strict(),req.body).ids});if(!r.ok)throw bad('The lessons changed meanwhile. Open the course again.','LIST_CHANGED',409);done(req,'lessons.ordered',req.params.id);return r}));
 // A video counts as added only with a real address and its length. The page first opens a file in a player and refuses one that does not load.
 app.put(A+'/lessons/:id/video',...admin,run('add this video',async req=>{const p=parse(z.object({url:text(5,500),seconds:z.number().int().min(1).max(36000)}).strict(),req.body),v=readVideo(p.url);if(!v)throw bad('Use a YouTube link, or a link to an MP4 or WebM file that starts with https://.');const d=ok(await adminDb.from('academy_lessons').update({video_kind:v.kind,video_ref:v.ref,video_seconds:p.seconds,video_added_at:now(),...stamp(req)}).eq('id',idOf(req.params.id)).select('id'));if(!d.length)throw gone();done(req,'video.added',d[0].id);return {ok:true,...v}}));
 app.delete(A+'/lessons/:id/video',...admin,run('remove this video',async req=>{const d=ok(await adminDb.from('academy_lessons').update({video_kind:null,video_ref:null,video_seconds:null,video_added_at:null,...stamp(req)}).eq('id',idOf(req.params.id)).select('id'));if(!d.length)throw gone();done(req,'video.removed',d[0].id);return {ok:true}}));
 app.get(A+'/lessons/:id/brief',...admin,run('write the video brief',async req=>{const i=idOf(req.params.id),c=(await desk()).courses.find(x=>x.lessons.some(l=>l.id===i));if(!c)throw gone();const k=c.lessons.findIndex(l=>l.id===i);return {brief:brief(c,c.lessons[k],c.lessons[k+1])}}));
 // The films that come with WSM Pro. A lesson that already has a video keeps it.
 app.post(A+'/films',...admin,run('add the prepared films',async req=>{const r=await FILMS.attach(adminDb,req.user.id);done(req,'films.added',null);return r}));
 app.get(A+'/register.csv',...admin,run('export the video register',async(req,res)=>{const c=v=>'"'+String(v??'').replace(/^[=+\-@\t\r]/,"'$&").replaceAll('"','""')+'"',rows=(await desk()).courses.flatMap(x=>x.lessons.map(l=>[x.number,x.title,l.position,l.title,x.instructor,l.video_kind?l.video_seconds>=300?'VIDEO ADDED':'VIDEO ADDED, UNDER 5 MINUTES, NOT A FINISHED LESSON':'VIDEO NOT YET ADDED',l.video_kind||'',l.video_kind==='youtube'?'https://youtu.be/'+l.video_ref:l.video_ref||'',l.video_seconds||'',x.status]));audit(req,'academy.register.exported');res.type('text/csv').set('Content-Disposition','attachment; filename="academy-video-register.csv"').send('\ufeffcourse,course_title,lesson,lesson_title,instructor,video_status,kind,address,seconds,course_status\r\n'+rows.map(r=>r.map(c).join(',')).join('\r\n'))}));
 app.get(A+'/students',...admin,run('load the students',async req=>{const q=parse(z.object({q:z.string().max(100).optional(),offset:z.coerce.number().int().min(0).max(1e6).default(0)}),req.query);return rpc('academy_students',{p_q:q.q||null,p_limit:50,p_offset:q.offset})}));
}
