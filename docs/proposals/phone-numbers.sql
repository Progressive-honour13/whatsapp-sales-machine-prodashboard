-- PROPOSAL. NOT APPLIED ANYWHERE. Corrects two defects found on 31 December 2026:
-- WSM-211: Malawi had no country code. WSM-212: Côte d'Ivoire numbers lost their leading 0.
-- Replaces two functions only. It changes no table and no record.
begin;
create or replace function public.wsm_dial_code(p_country text) returns text language sql immutable set search_path=pg_catalog as $$ select ('{"NG":"234","MW":"265","MZ":"258","BW":"267","NA":"264","LS":"266","SZ":"268","MU":"230","MG":"261","AO":"244","CD":"243","CG":"242","GA":"241","TD":"235","CF":"236","GQ":"240","GM":"220","SL":"232","LR":"231","GN":"224","GW":"245","ML":"223","BF":"226","NE":"227","MR":"222","CV":"238","SO":"252","DJ":"253","ER":"291","SS":"211","SD":"249","BI":"257","LY":"218","GH":"233","KE":"254","UG":"256","TZ":"255","RW":"250","ZA":"27","ZM":"260","ZW":"263","EG":"20","MA":"212","DZ":"213","TN":"216","SN":"221","CI":"225","CM":"237","ET":"251","BJ":"229","TG":"228","GB":"44","IE":"353","FR":"33","DE":"49","ES":"34","PT":"351","IT":"39","NL":"31","BE":"32","CH":"41","AT":"43","SE":"46","NO":"47","DK":"45","FI":"358","PL":"48","CZ":"420","HU":"36","RO":"40","GR":"30","TR":"90","US":"1","CA":"1","BR":"55","MX":"52","AR":"54","CL":"56","CO":"57","PE":"51","AU":"61","NZ":"64","IN":"91","PK":"92","BD":"880","LK":"94","NP":"977","CN":"86","JP":"81","KR":"82","SG":"65","MY":"60","ID":"62","PH":"63","TH":"66","VN":"84","AE":"971","SA":"966","QA":"974","KW":"965","BH":"973","OM":"968","JO":"962","LB":"961","IL":"972"}'::jsonb)->>p_country $$;
create or replace function public.wsm_phone_key(p_phone text,p_country text) returns text language plpgsql immutable set search_path=pg_catalog,public as $$
declare d text:=regexp_replace(coalesce(p_phone,''),'[^0-9+]','','g'); cc text:=public.wsm_dial_code(p_country); begin
 if d like '+%' then d:=regexp_replace(d,'\D','','g');
 elsif d like '00%' then d:=substr(d,3);
 -- Italy, Côte d'Ivoire and the Republic of the Congo keep their leading zero, and North American numbers have none.
 elsif cc is not null and cc not in ('39','225','242') and d like '0%' then d:=cc||ltrim(d,'0');
 elsif cc='1' and length(d)=10 then d:='1'||d;
 elsif cc is not null and length(d)<=10 and (d not like cc||'%' or d like '0%') then d:=cc||d; end if;
 return case when length(d) between 8 and 15 then d end; end $$;
commit;
