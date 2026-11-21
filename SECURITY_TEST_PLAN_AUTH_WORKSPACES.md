# WSM Pro Authentication & Workspace Security Verification Plan

**Scope:** Release 0.9.49 audit branch. This plan is not proof of production security. Live verification requires authorized test accounts and access to the deployed Supabase environment.

## Authentication tests

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| AUTH-01 | Request protected endpoint without Authorization header | 401 AUTH_REQUIRED | Code-reviewed; live pending |
| AUTH-02 | Send malformed/invalid bearer token | 401 INVALID_SESSION | Code-reviewed; live pending |
| AUTH-03 | Send expired token | 401; client refreshes once or returns to sign-in cleanly | Live pending |
| AUTH-04 | Valid user token | Identity verified through Supabase Auth getUser(token) | Code-reviewed; live pending |
| AUTH-05 | Token refresh after 401 | Refresh and retry; no infinite retry | Automated/source check; live pending |
| AUTH-06 | Logout | Local session cleared and protected requests no longer work | Live pending |
| AUTH-07 | Sign-up | Account creation and email-verification behavior are clear | Live pending |
| AUTH-08 | Password recovery | Link, redirect, and password update work | Live pending |
| AUTH-09 | Login with wrong password | Rejected without exposing account-sensitive details | Live pending |
| AUTH-10 | Session across browser refresh | Valid session persists safely | Live pending |
| AUTH-11 | Auth service outage | Safe retryable error; no bypass | Code-reviewed; live pending |
| AUTH-12 | Redirect / callback handling | Returns only to intended application destination | Live pending |

## Workspace and tenant isolation tests

Use two test users and at least two workspaces. Create uniquely identifiable test records; do not use real customer data.

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| TEN-01 | Create workspace while authenticated | Creator becomes owner; workspace returned | Code-reviewed; live pending |
| TEN-02 | Create workspace unauthenticated | Rejected | Live pending |
| TEN-03 | Switch between memberships | Active workspace changes and data reloads | Live pending |
| TEN-04 | Read records from a member workspace | Only selected workspace records returned | Live pending |
| TEN-05 | Read foreign record ID using another workspace header | No record or denied | Live pending |
| TEN-06 | Update foreign record ID | Denied/no affected row | Live pending |
| TEN-07 | Delete foreign record ID | Denied/no affected row | Live pending |
| TEN-08 | Attempt membership spoofing | Denied | Live pending |
| TEN-09 | Create record in workspace user does not belong to | Denied by server and RLS | Code-reviewed; live pending |
| TEN-10 | Workspace Alpha vs Beta data | No cross-workspace leakage across all tenant tables | Live pending |
| TEN-11 | User B attempts User A's workspace | Denied unless invited and joined | Live pending |
| TEN-12 | Workspace limit enforcement | Enforced atomically by database function | Code-reviewed; live pending |
| TEN-13 | Member removed | Access revoked immediately/next request | Live pending |

## Invitations and roles

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| INV-01 | Owner/admin creates invitation | Valid, hashed token stored, expiry returned | Code-reviewed; live pending |
| INV-02 | Ordinary member creates invitation | 403 | Code-reviewed; live pending |
| INV-03 | Invalid or expired invite | Rejected | Code-reviewed; live pending |
| INV-04 | Single-use invitation reused | Rejected | Code-reviewed; live pending |
| INV-05 | Invited user joins | Membership created in intended workspace with intended role | Code-reviewed; live pending |
| INV-06 | Already-member accepts invite | Idempotent response; no duplicate membership | Code-reviewed; live pending |
| INV-07 | Role escalation by invite/request tampering | Rejected; role comes from trusted invite record | Code-reviewed; live pending |
| INV-08 | Invite use race (two concurrent joins) | Maximum use count cannot be exceeded | Needs concurrency test |
| INV-09 | Remove member / revoke invitation | Revocation works and is auditable | Live pending |

## Evidence requirements

A test is marked **PASS** only when its actual result is captured from automated execution or a live, authorized test. Code presence alone is **CODE-REVIEWED**, not a live pass.

No production data should be modified during testing. Use dedicated test accounts/workspaces and clean up test data after verification.
