import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const migration=fs.readFileSync(new URL('../supabase/migrations/20261121_atomic_workspace_invite_redemption.sql',import.meta.url),'utf8');
const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');

test('invite redemption locks the invite row to prevent overuse races',()=>{
 assert.match(migration,/FOR UPDATE/);
 assert.match(migration,/invite_row\.uses >= invite_row\.max_uses/);
 assert.match(migration,/invite_row\.expires_at <= now\(\)/);
});

test('invite redemption is atomic and safely idempotent on concurrent membership insertion',()=>{
 assert.match(migration,/INSERT INTO public\.workspace_members[\s\S]*ON CONFLICT \(workspace_id,user_id\) DO NOTHING/);
 assert.match(migration,/GET DIAGNOSTICS inserted_count = ROW_COUNT/);
 assert.match(migration,/IF inserted_count = 0 THEN RETURN jsonb_build_object\('ok',true,'already_member',true/);
 assert.match(migration,/UPDATE public\.wsm_workspace_invites SET uses=uses\+1 WHERE id=invite_row\.id/);
});

test('invite redemption RPC is restricted to service role and uses server verified identity',()=>{
 assert.match(migration,/REVOKE ALL ON FUNCTION public\.redeem_workspace_invite\(text, uuid\) FROM PUBLIC, anon, authenticated/);
 assert.match(migration,/GRANT EXECUTE ON FUNCTION public\.redeem_workspace_invite\(text, uuid\) TO service_role/);
 assert.match(server,/adminDb\.rpc\('redeem_workspace_invite',[\s\S]*p_user_id:req\.user\.id/);
});
