// Makes the script that puts a checked backup into an EMPTY database. It refuses a database that already holds people or workspaces.
const TOKENS=['encrypted_password','confirmation_token','recovery_token','email_change_token_new','email_change_token_current','phone_change_token','reauthentication_token','email_change','phone_change'];
const quote=v=>{const s=JSON.stringify(v);let tag='wsm';while(s.includes('$'+tag+'$'))tag+='x';return `$${tag}$${s}$${tag}$`};
export function structureFile(kit){return `-- WSM Pro restore, file 1 of 2: the empty structure. For a NEW, EMPTY Supabase project only. Never run it on the live database.\ndo $$ begin if exists(select 1 from pg_tables where schemaname='public') then raise exception 'STOP: this database is not empty.'; end if; end $$;\nset timezone='UTC';\n-- A new project opens every new table and function to visitors. These lines set the known starting point first, whatever the project's own setting is.\nalter default privileges in schema public revoke all on functions from anon,authenticated,service_role;\nalter default privileges in schema public grant all on tables to anon,authenticated,service_role;\nalter default privileges in schema public grant all on sequences to anon,authenticated,service_role;\n${kit.baseline}\n${kit.steps.join('\n')}\n`}
export function recordsFile(b,kit){const T=Object.assign({},...b.parts);
 return `-- WSM Pro restore, file 2 of 2: customer data of ${b.at}. As secret as the backup itself. For a NEW, EMPTY Supabase project only, after file 1.\nbegin;
do $$ begin if exists(select 1 from auth.users) or exists(select 1 from public.workspaces) or exists(select 1 from public.contacts) then raise exception 'STOP: this database already holds people or records. Nothing was changed.'; end if; end $$;
set local session_replication_role='replica';
truncate ${kit.tables.map(x=>'public.'+x.t).join(',')} cascade;
-- Passwords and sign-in keys are not in a backup. They become empty, so everybody chooses a new password by email.
do $r$ declare c text; k jsonb:=${quote(Object.fromEntries(TOKENS.map(t=>[t,''])))}::jsonb; begin
 select string_agg(quote_ident(attname),',' order by attnum) into c from pg_attribute where attrelid='auth.users'::regclass and attnum>0 and not attisdropped and attgenerated='';
 execute format('insert into auth.users(%s) select %s from jsonb_populate_recordset(null::auth.users,(select coalesce(jsonb_agg(x||$2),''[]'') from jsonb_array_elements($1) x))',c,c) using ${quote(b.accounts)}::jsonb,k;
 if to_regclass('auth.identities') is not null then select string_agg(quote_ident(attname),',' order by attnum) into c from pg_attribute where attrelid='auth.identities'::regclass and attnum>0 and not attisdropped and attgenerated='';
  execute format('insert into auth.identities(%s) select %s from jsonb_populate_recordset(null::auth.identities,$1)',c,c) using ${quote(b.identities||[])}::jsonb; end if; end $r$;
${kit.tables.filter(x=>T[x.t].rows.length).map(({t,cols})=>`insert into public.${t}(${cols}) overriding system value select ${cols} from jsonb_populate_recordset(null::public.${t},${quote(T[t].rows)}::jsonb);`).join('\n')}
-- New records must continue after the highest number in use.
do $$ declare r record; m bigint; begin for r in select format('public.%I',c.relname) t,a.attname a,pg_get_serial_sequence(format('public.%I',c.relname),a.attname) s from pg_class c join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped where c.relnamespace='public'::regnamespace and c.relkind='r' loop
 if r.s is not null then execute format('select max(%I) from %s',r.a,r.t) into m; if m is not null then perform setval(r.s,m); end if; end if; end loop; end $$;
set local session_replication_role='origin';
-- Every link between records is checked again. One broken link cancels everything.
do $$ declare r record; begin for r in select conrelid::regclass::text t,conname c,pg_get_constraintdef(oid) d from pg_constraint where contype='f' and connamespace='public'::regnamespace loop execute format('alter table %s drop constraint %I',r.t,r.c); execute format('alter table %s add constraint %I %s',r.t,r.c,r.d); end loop; end $$;
commit;\n`}
