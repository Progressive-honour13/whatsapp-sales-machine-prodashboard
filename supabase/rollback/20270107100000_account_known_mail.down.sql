-- Takes back 20270107100000_account_known_mail.sql. The record of such emails goes with it. No account changes.
begin;
drop function public.wsm_account_known_mail(text,text,text);
delete from public.wsm_mail where kind='account_known';
alter table public.wsm_mail drop constraint wsm_mail_kind_check,add constraint wsm_mail_kind_check check(kind in ('invitation','plan_ending','plan_ended','test'));
commit;
