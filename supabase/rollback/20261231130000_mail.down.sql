begin;
-- Addresses that refused our emails must not be forgotten.
do $$ begin if exists(select 1 from public.wsm_mail_blocked) then raise exception 'Blocked addresses are recorded. Fix forward instead.'; end if; end $$;
drop function public.wsm_mail_totals(),public.wsm_mail_plans(text),public.wsm_mail_event(text,text),public.wsm_mail_done(uuid,boolean,text,text,boolean),public.wsm_mail_take(integer),public.wsm_mail_add(text,text,text,text,uuid,text);
drop table public.wsm_mail,public.wsm_mail_blocked;
commit;
