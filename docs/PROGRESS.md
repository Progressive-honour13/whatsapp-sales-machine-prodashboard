# Progress record

Updated 28 December 2026. Read this first when work resumes.

- Current stage: Stages 24 to 32 are finished in development (version 0.18.0-dev). Reports in docs/final-saas-readiness, starting with FINAL-SAAS-HANDOVER-REPORT.md. The production launch was not done and is not approved
- Completed: Stages 0 to 32, as far as possible without the owner's accounts
- Latest full test run: 28 December 2026, docs/final-saas-readiness/FINAL-TEST-RESULTS.md
- Failed tests: none
- Known open points: docs/final-saas-readiness/FINAL-DEFECT-REGISTER.md
- Blocked: real Supabase, Render, Paystack, WhatsApp, AI and email; production backup; Windows, Firefox and real phones
- Staging website: prepared for a new free Render service on 28 December 2026. See docs/STAGING_ON_RENDER.md
- Next action: the owner does the 20 steps in docs/final-saas-readiness/STAGE31-OWNER-ACCEPTANCE-TESTING.md. Then the decisions in FINAL-OWNER-APPROVAL-REGISTER.md, in their order

Practical notes:
- Always restore with dev/restore-check.sh. A plain restore gives strangers rights on the tables (WSM-101)
- Look at what the database allows a signed-in person, not only at what the server allows. Three High faults were found that way
- The owner's test package: bash dev/test-site/build.sh <empty folder>. The 20 steps: dev/test-site/acceptance.mjs
- All 17 delivery documents and the pictures are in docs/delivery
- GitHub commits are made through the owner's browser, because the direct GitHub connection is not linked
- Run test files one at a time on a computer with 8 GB of memory or less
- dev/styles.local.css is a private copy of the live stylesheet for screen tests. It is never committed
- Website sales: docs/COMMERCE_REPORT.md and docs/PROPOSED_PRICING.md. Nothing is for sale and no price or rate is set. Next owner step: approve prices and allow a test site with a Paystack test key
