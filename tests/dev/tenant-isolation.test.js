import test from 'node:test';import assert from 'node:assert/strict';import {openDb,seed,uid,MIGRATIONS} from '../../dev/db.mjs';
const TABLES=['contacts','tasks','products','message_templates','opportunities','orders','conversations','messages','subscriptions','wsm_team_collaboration'];
const SERVER=['conversations','messages','subscriptions'],db=await openDb({migrations:MIGRATIONS}),{A,B}=await seed(db);
for(const t of TABLES)test(`${t}: company B cannot see, change, delete, add or move into company A`,async()=>{
 assert.equal((await db.as(uid(4),`select * from ${t} where workspace_id=$1`,[A])).rows.length,0);
 assert.equal((await db.as(uid(4),`select * from ${t}`)).rows.length,1,'sees own row only');
 const none=async s=>{if(SERVER.includes(t))return assert.rejects(db.as(uid(4),s,[A]),/permission denied/);assert.equal((await db.as(uid(4),s,[A])).affectedRows,0)};// Server-only tables refuse outright.
 await none(`update ${t} set created_at=now() where workspace_id=$1`);await none(`delete from ${t} where workspace_id=$1`);
 await assert.rejects(db.as(uid(4),`update ${t} set workspace_id=$1 where workspace_id=$2`,[A,B]));
 assert.equal((await db.query(`select count(*)::int c from ${t} where workspace_id=$1`,[A])).rows[0].c,1,'A untouched');
});
test('adding a record to another company is refused',async()=>{await assert.rejects(db.as(uid(4),`insert into contacts(workspace_id,name) values($1,'x')`,[A]),/do not have access/)});
test('a user with no company sees nothing',async()=>{for(const t of [...TABLES,'workspaces','workspace_members'])assert.equal((await db.as(uid(5),`select * from ${t}`)).rows.length,0,t)});
test('signed-out visitors read nothing',async()=>{for(const t of TABLES)await assert.rejects(db.as('',`select * from ${t}`,[],'anon'),/permission denied/,t)});
test('users cannot add themselves to a company or raise their role',async()=>{
 await assert.rejects(db.as(uid(4),`insert into workspace_members values($1,$2,'owner')`,[A,uid(4)]),/permission denied/);
 await assert.rejects(db.as(uid(3),`update workspace_members set role='owner' where user_id=$1`,[uid(3)]),/permission denied/);
});
test('invitations and entitlements are closed to users',async()=>{for(const t of ['wsm_workspace_invites','workspace_entitlements'])await assert.rejects(db.as(uid(1),`select * from ${t}`),/permission denied/)});
test('the payment activation function is closed to users',async()=>{await assert.rejects(db.as(uid(1),`select wsm_activate_order('ref-12345',750000,'NGN')`),/permission denied/)});
