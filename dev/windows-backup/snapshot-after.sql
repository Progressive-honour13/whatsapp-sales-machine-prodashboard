create table wsm_check.changed(t text);
do $$ declare r record; v text; begin for r in select * from wsm_check.before loop begin execute r.q into v; exception when others then v:='missing'; end; if v is distinct from r.h then insert into wsm_check.changed values(r.t); end if; end loop; end $$;
select t from wsm_check.changed order by 1;
