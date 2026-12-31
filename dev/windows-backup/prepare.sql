create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; create role supabase_admin nologin; create role supabase_auth_admin nologin; create role dashboard_user nologin; create role authenticator nologin;
create schema auth; create schema extensions; create extension if not exists pgcrypto schema extensions;
create function auth.role() returns text language sql stable as $$ select nullif(coalesce(current_setting('request.jwt.claim.role',true),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'role')),'') $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(coalesce(current_setting('request.jwt.claim.sub',true),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')),'')::uuid $$;
grant usage on schema auth,public to anon,authenticated,service_role;
