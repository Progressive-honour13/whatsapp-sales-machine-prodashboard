// Writes the video register and the 69 video scripts from the course text. Usage: node dev/academy/register.mjs
import fs from 'node:fs';import {COURSES,minutes,business} from './build.mjs';import {brief} from '../../lib/academy-api.js';
const PLAN=['Everyone','Basic and higher','Growth and higher','Business and higher','Enterprise'],full=COURSES.map(c=>({number:c.n,title:c.title,cat:c.cat,tier:c.tier,instructor:'Daniel Morgan',lessons:c.lessons.map((l,i)=>({position:i+1,title:l[0],summary:l[1],objectives:l[2],steps:l[3],mistakes:l[4],action:l[5],minutes:minutes(l,business(c.n,i)),...business(c.n,i),video_kind:null}))})),n=full.reduce((a,c)=>a+c.lessons.length,0);fs.mkdirSync('docs/academy',{recursive:true});
fs.writeFileSync('docs/academy/VIDEO-PRODUCTION-REGISTER.md',`# Academy video register

State on 29 December 2026: ${n} lessons, 0 videos added, ${n} missing. The live list is in the administration, Academy, Video register, where it can be downloaded as CSV.

## Files looked at

Six old videos are in the repository. All are recordings of a phone screen showing an earlier version of the program. None has an instructor. They do not show the current program, so none is used.

| File | Length | Decision |
|---|---|---|
| public/academy/videos/contact-edit-preview.mp4 | 0:12 | Not used. Shows a phone number and an email address |
| public/videos/contacts-edit-quick-demo.mp4 | 0:12 | Not used. The same recording, larger |
| public/academy/videos/sales-pipeline-preview.mp4 | 1:27 | Not used |
| public/videos/sales-pipeline-stage-demo.mp4 | 1:27 | Not used. The same recording, larger |
| public/academy/videos/workspace-navigation-preview.mp4 | 2:19 | Not used |
| public/videos/sales-pipeline-create-demo.mp4 | 2:19 | Not used. The same recording, larger |

## Instructor picture

Two pictures show two different men. The reference is daniel-morgan-instructor.png: short dark hair, navy suit, green tie, name badge. The program uses this one. Do not use instructor-presenter.png, which shows an older man with a grey beard.

## Hosting

- YouTube, unlisted: free, no size limit that matters here, works on slow phones. Anyone with the link can pass it on, so the plan does not fully protect the film. The written lesson stays protected
- Supabase Storage, free plan: 1 GB in total and 50 MB for one file. That is enough for a few short films, not for ${n}
- This repository or Render: not suitable. Large files make every deployment slower, and the free server has little bandwidth

Recommended: YouTube, unlisted.

## Curriculum

The approved total is ${n} lessons. The owner’s list of 29 December 2026 has six lessons in Courses 8 and 11, which would make 71. The total stays ${n}: “Maintaining service quality” is taught in Course 8, lessons 3 and 5, and “Interpreting available metrics” in Course 11, lessons 2 and 4.

## Voice

Wanted: David, Real and Laid Back, ElevenLabs voice T2sZgOl8ol4kf4u6yM2z. Not yet used: the free ElevenLabs plan does not allow commercial use.

## Courses

${full.map(c=>`### Course ${c.number}. ${c.title}

${c.cat}. ${PLAN[c.tier]}.

| Lesson | Title | Research | Script | On-screen text | Instructor picture | Voice | Video | Quality | Storage | In the Academy | Playback |
|---|---|---|---|---|---|---|---|---|---|---|---|
${c.lessons.map(l=>`| ${l.position} | ${l.title} | ${l.sources.length?'Sources noted':'General practice, no figures quoted'} | SCRIPT READY | ON-SCREEN TEXT READY | Reference chosen | Found, not verified | VIDEO NOT YET ADDED | Not started | None | Lesson text only | Not tested |`).join('\n')}
`).join('\n')}`);
fs.writeFileSync('docs/academy/VIDEO-SCRIPTS.md',`# Video scripts for the ${n} Academy lessons

Each script follows the lesson text. If you change a lesson in the administration, use “Show what to film” there for the new script.

${full.map(c=>c.lessons.map((l,i)=>`## Course ${c.number}, lesson ${l.position}: ${l.title}\n\n\`\`\`text\n${brief(c,l,c.lessons[i+1])}\n\`\`\`\n`).join('\n')).join('\n')}`);
console.log(n);
