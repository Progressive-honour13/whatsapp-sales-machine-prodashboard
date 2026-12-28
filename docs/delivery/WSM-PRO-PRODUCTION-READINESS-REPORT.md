# Is it ready for production?

28 December 2026, version 0.17.0-dev.

**The code is ready to be prepared for release. The launch is not ready, and was not done.** The six blocking points are in WSM-PRO-OUTSTANDING-ISSUES-REGISTER.md.

## Status by area

| Area | Status |
|---|---|
| Public website | VERIFIED IN TEST ENVIRONMENT |
| Customer application | VERIFIED IN TEST ENVIRONMENT |
| Administrator application | VERIFIED IN TEST ENVIRONMENT |
| CRM and sales | VERIFIED IN TEST ENVIRONMENT |
| WhatsApp integration | AWAITING EXTERNAL PROVIDER |
| AI integration | AWAITING OWNER APPROVAL |
| Academy and digital products | VERIFIED IN TEST ENVIRONMENT |
| Billing and commercial systems | VERIFIED IN TEST ENVIRONMENT |
| Affiliate programme | AWAITING OWNER APPROVAL |
| Advertising | AWAITING OWNER APPROVAL |
| Directory | VERIFIED IN TEST ENVIRONMENT |
| Security | VERIFIED IN TEST ENVIRONMENT |
| Data integrity | VERIFIED IN TEST ENVIRONMENT |
| Accessibility | VERIFIED IN TEST ENVIRONMENT |
| Performance | VERIFIED IN TEST ENVIRONMENT |
| External integrations | AWAITING EXTERNAL PROVIDER |
| Production readiness | PARTIALLY COMPLETE |
| Production launch | AWAITING OWNER APPROVAL |

I use COMPLETE for nothing, because nothing has run with the real services yet.

## Milestones

| Question | Answer |
|---|---|
| Development complete | Yes, for the approved scope. Not built: O-10, O-11, O-12 |
| Functionally verified | Yes, in the test environment only |
| Ready for owner acceptance testing | Yes, as soon as a test site exists |
| Ready for independent technical review | Yes |
| Ready for production release preparation | Yes |
| Ready for an explicitly authorised production launch | **No** |

## Release package

| Part | Where |
|---|---|
| Version | 0.17.0-dev. It becomes 0.17.0 when you approve |
| Commit | The newest commit on dev/global-saas |
| Database | 13 files in supabase/migrations, 13 undo files in supabase/rollback |
| Backup | dev/backup.sh, dev/restore-check.sh |
| Settings | docs/PRODUCTION_CONFIGURATION.md |
| Payment | WSM-PRO-INTEGRATION-VERIFICATION.md, part 1 |
| Security | WSM-PRO-SECURITY-AUDIT.md |
| Tests | WSM-PRO-FULL-REGRESSION-RESULTS.md |
| Release and way back | WSM-PRO-DEPLOYMENT-AND-ROLLBACK-RUNBOOK.md |
| Guides | docs/release/CUSTOMER-DASHBOARD-USER-GUIDE.md, PLATFORM-ADMINISTRATOR-GUIDE.md |

## The seven points you must approve in writing

1. The exact version and commit
2. The live service it goes to
3. The 13 database files, in order
4. The proof that the backup was made and restored
5. The payment setting: checkout off, or test key, or live key
6. What is for sale, at which price
7. The way back
