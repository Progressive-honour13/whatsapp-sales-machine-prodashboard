begin;
do $$ begin if exists(select 1 from public.academy_lesson_progress) then raise exception 'Students have progress in these courses. Keep this step.'; end if; end $$;
drop function public.academy_home(uuid,uuid); drop function public.academy_mark(uuid,uuid,uuid,boolean,integer); drop function public.academy_lesson(uuid,uuid,uuid); drop function public.academy_quiz_tier(text); drop function public.academy_public(); drop function public.academy_desk(); drop function public.academy_students(text,integer,integer); drop function public.academy_order(uuid,uuid[]);
drop table public.academy_lesson_progress; drop table public.academy_lessons; drop table public.academy_courses; drop table public.academy_categories;
commit;
