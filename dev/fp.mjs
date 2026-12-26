import {PGlite} from '@electric-sql/pglite';import fs from 'fs';
const d=new PGlite();for(const f of ['dev/supabase-shim.sql','supabase/baseline/production-2026-12-26.sql'])await d.exec(fs.readFileSync(f,'utf8'));
console.log((await d.query('select version() v')).rows[0].v.slice(0,20));
for(const r of (await d.query(fs.readFileSync('dev/fingerprint.sql','utf8'))).rows)console.log(r.k,r.fp);
