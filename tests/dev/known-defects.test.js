// These record faults that exist in PRODUCTION today. Each test is reversed when its fix lands.
import test from 'node:test';import assert from 'node:assert/strict';import {openDb,seed,uid} from '../../dev/db.mjs';
const db=await openDb(),{A,B}=await seed(db);
test('WSM-001 present: payment activation fails because its tables are missing',async()=>{await assert.rejects(db.query(`select activate_wsm_paystack_payment($1,'ref-12345','basic_monthly',750000,'NGN')`,[uid(1)]),/wsm_payment_transactions.*does not exist/)});
test('WSM-031 present: an auditor can delete contacts',async()=>{await db.as(uid(1),`insert into contacts(workspace_id,name) values($1,'Disposable')`,[A]);assert.equal((await db.as(uid(3),`delete from contacts where workspace_id=$1 and name='Disposable'`,[A])).affectedRows,1)});
test('WSM-032 present: the owner sees 1 of 3 team members',async()=>{assert.equal((await db.as(uid(1),`select * from workspace_members where workspace_id=$1`,[A])).rows.length,1)});
test('WSM-033 present: an opportunity can point at another company contact',async()=>{const c=(await db.query(`select id from contacts where workspace_id=$1`,[A])).rows[0].id;assert.equal((await db.as(uid(4),`insert into opportunities(workspace_id,title,contact_id) values($1,'x',$2)`,[B,c])).affectedRows,1)});
test('WSM-034 NOT present in production: moving a team note to another company is blocked',async()=>{await assert.rejects(db.as(uid(4),`update wsm_team_collaboration set workspace_id=$1`,[A]),/cannot be moved/)});
test('WSM-038 present: the "member" invitation role is refused by the database',async()=>{await assert.rejects(db.query(`insert into workspace_members values($1,$2,'member')`,[A,uid(5)]),/role_check/)});
test('WSM-051 present: the server itself cannot save incoming messages or audit events',async()=>{
 await assert.rejects(db.as('',`insert into audit_events(workspace_id,action) values($1,'test')`,[A],'service_role'),/Authentication required/);
 const c=(await db.query(`select id from conversations where workspace_id=$1`,[A])).rows[0].id;
 await assert.rejects(db.as('',`insert into messages(workspace_id,conversation_id,direction,body) values($1,$2,'inbound','STOP')`,[A,c],'service_role'),/Authentication required/)});
