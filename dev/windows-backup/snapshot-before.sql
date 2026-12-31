create schema wsm_check;
create table wsm_check.before(t text primary key,q text not null,h text);
insert into wsm_check.before(t,q) select n.nspname||'.'||c.relname, format('select count(*)||'' ''||md5(coalesce(string_agg(x::text,''|'' order by x::text collate "C"),'''')) from (select %s from %I.%I) x',(select string_agg(quote_ident(a.attname),',' order by a.attnum) from pg_attribute a where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped),n.nspname,c.relname) from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relkind='r' and n.nspname in ('public','auth');
do $$ declare r record; v text; begin for r in select * from wsm_check.before loop execute r.q into v; update wsm_check.before set h=v where t=r.t; end loop; end $$;
