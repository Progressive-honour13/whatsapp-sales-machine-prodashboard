-- Somebody who registers again with an address that already has a confirmed account was told "Check your email" and got none. Now that address gets an email that says so.
-- The page never learns whether an account exists. Only the owner of the mailbox does. At most one such email an hour for one address. Addresses ending in .example belong to nobody.
begin;
alter table public.wsm_mail drop constraint wsm_mail_kind_check,add constraint wsm_mail_kind_check check(kind in ('invitation','plan_ending','plan_ended','test','account_known'));
create function public.wsm_account_known_mail(p_to text,p_subject text,p_body text) returns void language plpgsql security definer set search_path=pg_catalog,public as $$ declare e text:=lower(btrim(p_to)); begin
 if length(e) between 5 and 254 and e not like '%.example' and exists(select 1 from auth.users where lower(email)=e and email_confirmed_at is not null) then
  perform public.wsm_mail_add('account_known',e,p_subject,p_body,null,'known:'||md5(e)||':'||to_char(now() at time zone 'UTC','YYYYMMDDHH24')); end if; end $$;
revoke all on function public.wsm_account_known_mail(text,text,text) from public,anon,authenticated;grant execute on function public.wsm_account_known_mail(text,text,text) to service_role;
commit;
