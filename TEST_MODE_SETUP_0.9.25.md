# Enable temporary free verification access

In Render, open the WSM PRO web service → Environment → Add Environment Variable:

- Key: `WSM_TEST_MODE`
- Value: `true`

Save and redeploy. Sign out and sign back in (or refresh) and the account badge should show `FREE TEST ACCESS`.

This temporarily bypasses subscription-tier gates and per-workspace record caps for authenticated users. It does not remove authentication, workspace membership checks, Supabase row-level security, or third-party API credentials/usage charges. Paystack checkout remains enabled and is not needed to test feature access; do not initiate live purchases just to unlock features.

After verification, change the value to `false` or remove the variable, then redeploy. Normal subscription gates and record limits return.

Features marked `Not implemented` or `Planned` in the product readiness registry remain unfinished; test mode does not create missing functionality. Workspace creation may still be subject to the Supabase RPC's existing two-owned-workspace rule.
