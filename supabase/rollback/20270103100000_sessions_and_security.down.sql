-- Removes the sign-in history. No account, sign-in or business record depends on it.
begin;
drop function public.wsm_security_tidy(); drop function public.adm_security_list(text,text,text,integer,integer); drop function public.wsm_security_note(uuid,text,text,text,text,text); drop function public.wsm_my_sessions(uuid,uuid); drop function public.wsm_session_end(uuid,uuid,text,text); drop function public.wsm_session_seen(uuid,uuid,text,text,text,text,boolean); drop function public.wsm_session_state(public.wsm_sessions);
drop table public.wsm_security_events; drop table public.wsm_session_ips; drop table public.wsm_sessions;
commit;
