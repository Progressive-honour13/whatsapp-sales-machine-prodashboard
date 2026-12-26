with t as (select c.oid,c.relname,c.relkind,c.relacl,c.relrowsecurity r,c.relforcerowsecurity f from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','v','m','S','p')),
i as (select 'columns' k, t.relname||'|'||a.attnum||'|'||a.attname||'|'||format_type(a.atttypid,a.atttypmod)||'|'||a.attnotnull||'|'||coalesce(pg_get_expr(d.adbin,d.adrelid),'')||'|'||a.attidentity::text v from t join pg_attribute a on a.attrelid=t.oid and a.attnum>0 and not a.attisdropped left join pg_attrdef d on d.adrelid=t.oid and d.adnum=a.attnum where t.relkind='r'
union all select 'constraints', t.relname||'|'||c.conname||'|'||pg_get_constraintdef(c.oid) from pg_constraint c join t on t.oid=c.conrelid where c.contype<>'n'
union all select 'indexes', indexdef from pg_indexes where schemaname='public'
union all select 'policies', tablename||'|'||policyname||'|'||permissive||'|'||array_to_string(roles,',')||'|'||cmd||'|'||coalesce(qual,'')||'|'||coalesce(with_check,'') from pg_policies where schemaname='public'
union all select 'triggers', pg_get_triggerdef(g.oid)||g.tgenabled::text from pg_trigger g join t on t.oid=g.tgrelid where not g.tgisinternal
union all select 'table_grants_rls', relname||'|'||relkind::text||'|'||r||'|'||f||'|'||(select string_agg(x::text,',' order by x::text collate "C") from unnest(relacl) x) from t
union all select 'functions', p.oid::regprocedure::text||regexp_replace(regexp_replace(pg_get_functiondef(p.oid),'--[^\n]*','','g'),'\s+','','g') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
union all select 'function_grants', p.oid::regprocedure::text||(select string_agg(x::text,',' order by x::text collate "C") from unnest(p.proacl) x) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public')
select k, count(*)||' '||md5(string_agg(v,E'\n' order by v collate "C")) fp from i group by k order by 1
