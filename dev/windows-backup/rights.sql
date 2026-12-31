with r(v) as (
select 'table '||c.relname||' rls='||c.relrowsecurity||' '||coalesce((select string_agg(coalesce(nullif(a.grantee,0)::regrole::text,'PUBLIC')||':'||a.privilege_type,',' order by coalesce(nullif(a.grantee,0)::regrole::text,'PUBLIC') collate "C",a.privilege_type collate "C") from aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a where a.grantee is distinct from c.relowner),'none') from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','v','m','p')
union all
select 'column '||c.relname||'.'||t.attname||' '||(select string_agg(coalesce(nullif(a.grantee,0)::regrole::text,'PUBLIC')||':'||a.privilege_type,',' order by a.grantee::regrole::text collate "C",a.privilege_type collate "C") from aclexplode(t.attacl) a) from pg_attribute t join pg_class c on c.oid=t.attrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and t.attacl is not null and not t.attisdropped
union all
select 'function '||p.oid::regprocedure||' definer='||p.prosecdef||' '||coalesce((select string_agg(coalesce(nullif(a.grantee,0)::regrole::text,'PUBLIC'),',' order by coalesce(nullif(a.grantee,0)::regrole::text,'PUBLIC') collate "C") from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where a.grantee is distinct from p.proowner),'none') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
union all
select 'policy '||tablename||' '||policyname||' '||cmd||' '||array_to_string(roles,',')||' '||coalesce(qual,'')||' '||coalesce(with_check,'') from pg_policies where schemaname='public'
union all
select 'trigger '||g.tgrelid::regclass||' '||g.tgname||' '||g.tgenabled::text from pg_trigger g join pg_class c on c.oid=g.tgrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and not g.tgisinternal
) select v from r order by v collate "C";
