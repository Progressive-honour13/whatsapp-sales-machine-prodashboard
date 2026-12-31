import fs from 'node:fs';import zlib from 'node:zlib';import {build} from 'esbuild';import {MIGRATIONS as ALL} from '../db.mjs';const MIGRATIONS=ALL.slice(0,18);
let noNode;const root=new URL('../../',import.meta.url).pathname,read=p=>fs.readFileSync(root+p,'utf8'),d=root+'node_modules/@electric-sql/pglite/dist/';
const T=[...read('supabase/baseline/production-2026-12-26.sql').matchAll(/create table public\.(\w+)/gi)].map(m=>m[1]).sort();
if(T.length!==15)throw new Error('expected 15 tables, found '+T.length);
const one=t=>`'${t}',(select json_build_object('n',count(*),'h',md5(coalesce(string_agg(x::text,'|' order by x::text collate "C"),'')),'rows',coalesce(jsonb_agg(to_jsonb(x)),'[]')) from public.${t} x)`;
const exp=fs.readFileSync(new URL('export.sql',import.meta.url),'utf8').replace('@FP@',()=>read('dev/fingerprint.sql').trim().replace(/;$/,'')).replace('@TABLES@',()=>T.map(one).join(',\n'));
fs.writeFileSync(process.argv[3],exp);
const gz=p=>zlib.gzipSync(fs.readFileSync(d+p),{level:9}).toString('base64');
const kit={tables:T,shim:read('dev/supabase-shim.sql'),baseline:read('supabase/baseline/production-2026-12-26.sql'),fp:read('dev/fingerprint.sql'),steps:MIGRATIONS.map(m=>({id:m.split('/').pop().slice(0,-4),up:read(m),down:read(m.replace('/migrations/','/rollback/').replace('.sql','.down.sql'))})),wasm:gz('pglite.wasm'),data:gz('pglite.data')};
const js=(await build({entryPoints:[new URL('page.js',import.meta.url).pathname],bundle:true,format:'esm',platform:'browser',minify:true,write:false,plugins:[noNode={name:'no-node',setup(b){b.onResolve({filter:/^(node:|fs$|fs\/|path$|module$|crypto$|url$|os$|util$|stream$|worker_threads$)/},a=>({path:a.path,namespace:'none'}));b.onLoad({filter:/.*/,namespace:'none'},()=>({contents:'module.exports={}',loader:'js'}))}}],nodePaths:[root+'node_modules']})).outputFiles[0].text;
const html=fs.readFileSync(new URL('page.html',import.meta.url),'utf8').replace('@KIT@',()=>JSON.stringify(kit).replace(/</g,'\\u003c')).replace('@JS@',()=>js.replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync(process.argv[2],html);console.log('page',(html.length/1e6).toFixed(1),'MB; export query',exp.length,'characters;',T.length,'tables');

// Second page: the live database against the backup and against the expected structure, item by item.
if(process.argv[4]){const F=read('dev/fingerprint.sql').trim().replace(/;$/,''),i=F.lastIndexOf('select k,'),objects=F.slice(0,i)+"select json_agg(json_build_object('k',k,'n',left(v,110),'h',md5(v))) from i";
const seed=['wsm_plans','wsm_plan_prices','wsm_plan_limits','wsm_role_permissions','wsm_currencies','com_tiers','com_settings','com_changes','academy_categories','academy_courses','academy_lessons'],rows=t=>`'${t}',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from public.${t} x)`;
fs.writeFileSync(process.argv[4]+'/live.sql',fs.readFileSync(new URL('live.sql',import.meta.url),'utf8').replace('@OBJECTS@',()=>objects).replace('@TABLES@',()=>T.map(rows).join(',\n')).replace('@SEED@',()=>seed.map(rows).join(',\n')));
const js2=(await build({entryPoints:[new URL('compare.js',import.meta.url).pathname],bundle:true,format:'esm',platform:'browser',minify:true,write:false,plugins:[noNode],nodePaths:[root+'node_modules']})).outputFiles[0].text;
fs.writeFileSync(process.argv[4]+'/index.html',fs.readFileSync(new URL('compare.html',import.meta.url),'utf8').replace('@KIT@',()=>JSON.stringify({...kit,objects}).replace(/</g,'\\u003c')).replace('@JS@',()=>js2.replace(/<\/script/gi,'<\\/script')))}
