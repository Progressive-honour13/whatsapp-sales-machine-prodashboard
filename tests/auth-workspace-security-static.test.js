import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
const schema=fs.readFileSync(new URL('../supabase/schema.sql',import.meta.url),'utf8');
const workspacePolicy=fs.readFileSync(new URL('../supabase/migrations/20261031_workspace_two_free_policy.sql',import.meta.url),'utf8');

test('server authenticates bearer tokens against Supabase Auth before protected requests',()=>{
 assert.match(server,/auth\.getUser\(token\)/);
 assert.match(server,/if\(!token\)return safe\(res,401,'AUTH_REQUIRED'/);
 assert.match(server,/INVALID_SESSION/);
});

test('workspace data endpoints require membership in the requested workspace',()=>{
 assert.match(server,/app\.use\('\/api\/data',auth/);
 assert.match(server,/\.eq\('workspace_id',workspaceId\)\.eq\('user_id',req\.user\.id\)\.maybeSingle\(\)/);
 assert.match(server,/WORKSPACE_ACCESS_DENIED/);
});

test('workspace create RPC requires auth and enforces two owned workspaces with locking',()=>{
 assert.match(workspacePolicy,/caller uuid := auth\.uid\(\)/);
 assert.match(workspacePolicy,/pg_advisory_xact_lock/);
 assert.match(workspacePolicy,/owned_count >= 2 AND NOT has_paid_access/);
 assert.match(workspacePolicy,/INSERT INTO public\.workspace_members \(workspace_id,user_id,role\)[\s\S]*'owner'/);
});

test('workspace RLS restricts business records to members and prevents workspace spoofing on inserts',()=>{
 assert.match(schema,/create policy .*member_select .*using\(public\.is_workspace_member\(workspace_id\)\)/);
 assert.match(schema,/create policy .*member_insert .*with check\(public\.is_workspace_member\(workspace_id\)\)/);
 assert.match(workspacePolicy,/IF NOT EXISTS \([\s\S]*wm\.workspace_id = NEW\.workspace_id[\s\S]*wm\.user_id = auth\.uid\(\)/);
});

test('invitation route permits only database-supported roles and admin/owner invitation authority',()=>{
 assert.match(server,/!\['owner','admin'\]\.includes\(String\(membership\.role\|\|''\)\.toLowerCase\(\)\)/);
 assert.match(server,/\['admin','manager','sales','support','finance','educator','department_head','auditor','data_protection'\]/);
 assert.match(server,/role==='admin'&&String\(membership\.role\|\|''\)\.toLowerCase\(\)!=='owner'/);
 assert.match(server,/ADMIN_ROLE_INVITE_OWNER_ONLY/);
 assert.doesNotMatch(server,/\['admin','manager','sales','support','finance','educator','department_head','auditor','data_protection','member'\]/);
});

test('generic workspace data API enforces read/write/delete permissions by role',()=>{
 assert.ok(server.includes("const roleDataPermissions="));
 assert.ok(server.includes("owner:{read:'*',write:'*',delete:'*'}"));
 assert.ok(server.includes("sales:{read:['contacts','tasks','opportunities','message_templates','products'],write:['contacts','tasks','opportunities','message_templates'],delete:['tasks']}"));
 assert.ok(server.includes("auditor:{read:'*',write:[],delete:[]}"));
 assert.ok(server.includes("data_protection:{read:['contacts','workspace_members','reports'],write:[],delete:[]}"));
 for(const action of ['read','write','delete'])assert.ok(server.includes(`requireDataPermission(req,res,'${action}',t)`));
 assert.ok(server.includes("ROLE_PERMISSION_DENIED"));
});

test('draft role RLS migration scopes core CRUD policies by workspace role',()=>{
 const migration=fs.readFileSync(new URL('../supabase/migrations/20261121_workspace_role_rls_draft.sql',import.meta.url),'utf8');
 assert.match(migration,/DRAFT SECURITY MIGRATION/);
 assert.match(migration,/security definer/);
 assert.match(migration,/auth\.uid\(\)/);
 assert.match(migration,/wsm_role_can/);
 assert.match(migration,/for select to authenticated using/);
 assert.match(migration,/for insert to authenticated with check/);
 assert.match(migration,/for update to authenticated using/);
 assert.match(migration,/for delete to authenticated using/);
});

test('role-aware RLS migration restricts direct Supabase table access by workspace role',()=>{
 const roleMigration=fs.readFileSync(new URL('../supabase/migrations/20261121_workspace_role_rls_permissions.sql',import.meta.url),'utf8');
 assert.match(roleMigration,/CREATE OR REPLACE FUNCTION public\.wsm_has_workspace_permission/);
 assert.match(roleMigration,/SECURITY DEFINER/);
 assert.match(roleMigration,/REVOKE ALL ON FUNCTION public\.wsm_has_workspace_permission/);
 assert.match(roleMigration,/GRANT EXECUTE ON FUNCTION public\.wsm_has_workspace_permission[^;]+TO authenticated,service_role/);
 for(const tbl of ['contacts','tasks','products','message_templates','opportunities','conversations','messages','orders','subscriptions'])assert.match(roleMigration,new RegExp(tbl));
 assert.match(roleMigration,/WHEN 'auditor' THEN p_action='select'/);
 assert.match(roleMigration,/WHEN 'data_protection' THEN p_action='select' AND p_table='contacts'/);
 assert.match(roleMigration,/audit_role_select/);
 assert.match(roleMigration,/WHEN 'collaboration' THEN/);
 assert.match(roleMigration,/collaboration_role_select/);
 assert.match(roleMigration,/collaboration_role_insert/);
 assert.match(roleMigration,/collaboration_role_update/);
 assert.match(roleMigration,/collaboration_role_delete/);
 assert.match(roleMigration,/created_by=auth\.uid\(\)/);
 assert.match(roleMigration,/collaboration_admin/);
 assert.match(roleMigration,/WHEN 'finance' THEN[\s\S]*WHEN 'insert' THEN p_table='orders'[\s\S]*WHEN 'update' THEN p_table='orders'/);
});
