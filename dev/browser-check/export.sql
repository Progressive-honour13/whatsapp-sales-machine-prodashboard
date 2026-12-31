select json_build_object('kind','wsm-backup-1','at',now(),'fp',(select json_object_agg(k,fp) from (@FP@) z),
'accounts',(select coalesce(jsonb_agg(to_jsonb(u)-array['encrypted_password','confirmation_token','recovery_token','email_change_token_new','email_change_token_current','phone_change_token','reauthentication_token'] order by u.id),'[]') from auth.users u),
'identities',(select coalesce(jsonb_agg(to_jsonb(i) order by i.id),'[]') from auth.identities i),
'tables',json_build_object(@TABLES@)) as backup;
