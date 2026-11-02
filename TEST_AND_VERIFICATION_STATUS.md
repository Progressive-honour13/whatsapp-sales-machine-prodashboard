# Test and Verification Status

This file separates local package checks from live service checks.

| Check | Meaning |
|---|---|
| ZIP integrity | Confirms the archive can be read without structural corruption. |
| JavaScript syntax check | Confirms checked JavaScript files parse successfully. |
| Automated test suite | Confirms only the scenarios covered by the included tests. |
| Provider connection test on Render | Required to confirm a provider accepts the configured credential and request. |
| Actual AI generation on Render | Required to confirm the complete deployed user workflow. |

A successful local test suite does not prove provider billing, account permissions, model availability, quotas, network access, Render environment correctness or live deployment state.
