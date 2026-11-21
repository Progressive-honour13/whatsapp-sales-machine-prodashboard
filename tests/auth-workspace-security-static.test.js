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
 assert.doesNotMatch(server,/\['admin','manager','sales','support','finance','educator','department_head','auditor','data_protection','member'\]/);
});

test('generic workspace data API enforces read/write/delete permissions by role',()=>{
 assert.match(server,/const roleDataPermissions=/);
 assert.match(server,/owner:\{read:'\\*',write:'\\*',delete:'\\*'\}/);
 assert.match(server,/sales:\{read:\['contacts','tasks','opportunities','message_templates','products'\],write:\['contacts','tasks','opportunities','message_templates'\],delete:\['tasks'\]\}/);
 assert.match(server,/auditor:\{read:'\\*',write:\[\],delete:\[\]\}/);
 assert.match(server,/data_protection:\{read:\['contacts','workspace_members','reports'\],write:\[\],delete:\[\]\}/);
 for(const action of ['read','write','delete'])assert.match(server,new RegExp(`requireDataPermission\\(req,res,'${action}',t\\)\\)return;`));
 assert.match(server,/ROLE_PERMISSION_DENIED/);
});
