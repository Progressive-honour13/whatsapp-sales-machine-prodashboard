CREATE OR REPLACE FUNCTION public.redeem_workspace_invite(p_token_hash text, p_user_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $function$
DECLARE invite_row public.wsm_workspace_invites%ROWTYPE; existing_member boolean; inserted_count integer;
BEGIN
 IF p_token_hash IS NULL OR length(p_token_hash) <> 64 OR p_user_id IS NULL THEN RETURN jsonb_build_object('ok', false, 'code', 'INVALID_INVITE'); END IF;
 SELECT * INTO invite_row FROM public.wsm_workspace_invites WHERE token_hash = p_token_hash FOR UPDATE;
 IF NOT FOUND OR invite_row.expires_at <= now() OR invite_row.uses >= invite_row.max_uses THEN RETURN jsonb_build_object('ok', false, 'code', 'INVITE_INVALID_OR_EXPIRED'); END IF;
 SELECT EXISTS(SELECT 1 FROM public.workspace_members WHERE workspace_id=invite_row.workspace_id AND user_id=p_user_id) INTO existing_member;
 IF existing_member THEN RETURN jsonb_build_object('ok',true,'already_member',true,'workspace_id',invite_row.workspace_id,'role',invite_row.role); END IF;
 INSERT INTO public.workspace_members(workspace_id,user_id,role) VALUES(invite_row.workspace_id,p_user_id,invite_row.role) ON CONFLICT (workspace_id,user_id) DO NOTHING;
 GET DIAGNOSTICS inserted_count = ROW_COUNT;
 IF inserted_count = 0 THEN RETURN jsonb_build_object('ok',true,'already_member',true,'workspace_id',invite_row.workspace_id,'role',invite_row.role); END IF;
 UPDATE public.wsm_workspace_invites SET uses=uses+1 WHERE id=invite_row.id;
 RETURN jsonb_build_object('ok',true,'already_member',false,'workspace_id',invite_row.workspace_id,'role',invite_row.role);
END; $function$;
REVOKE ALL ON FUNCTION public.redeem_workspace_invite(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_workspace_invite(text, uuid) TO service_role;
