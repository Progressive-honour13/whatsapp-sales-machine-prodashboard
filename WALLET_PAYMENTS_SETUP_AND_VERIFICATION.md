# WSM Pro Wallet & Payments — Setup and Limitations

## Included in this branch
- Wallet & Payments sidebar destination and UI.
- Wallet ID and NGN available/reserved balance display.
- Paystack deposit checkout with server-side verification before credit.
- Wallet-to-wallet internal transfer with database RPC locking and idempotency.
- Withdrawal request that reserves available funds; cancellation releases funds.
- Transaction and withdrawal history.
- SQL migration for wallet accounts, transactions, ledger entries, withdrawal requests, RLS, and atomic RPC functions.
- Paystack webhook handling for wallet deposits.

## Apply the migration
1. Open the existing WSM Pro Supabase project (do not create a new project).
2. Open SQL Editor.
3. Paste and run `20261121_wsm_wallet_payments_foundation.sql`.
4. Confirm all four tables exist: `wsm_wallet_accounts`, `wsm_wallet_transactions`, `wsm_wallet_ledger`, `wsm_wallet_withdrawal_requests`.
5. Confirm the RPC functions were created and service_role execution grants are present.
6. Deploy the branch to a staging environment first, not production.

## Server environment
Required server-side values:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server secret only; never expose in browser)
- `PAYSTACK_SECRET_KEY` (server secret only)
- `APP_ORIGIN` (the public HTTPS app URL)

Use Paystack test keys first and perform controlled tests. Do not paste keys into the app, GitHub, or this document.

## Payment behavior
- Deposit amounts are NGN, ₦100–₦50,000 per transaction.
- Wallet credit happens only after Paystack server-side verification and matching owner/reference/amount/currency checks.
- Deposit credit is idempotent to prevent duplicate webhook/callback credits.
- Wallet-to-wallet transfers are atomic and only proceed when available balance covers the transfer.
- Transfers currently support wallet handles, not bank transfers or phone-number lookup.

## Withdrawal behavior — NOT automated
- A withdrawal request reserves the amount and enters `pending_review`.
- The user only enters bank name, account name and last four digits. Full account numbers are deliberately not collected by this UI.
- Automatic payouts are not enabled. An authorised operator would need a secure compliant process to verify details and process payout, then update the request state. No admin payout workflow is included yet.
- A pending withdrawal can be cancelled; its reserved amount is released back to available balance.

## Compliance and safety gate
This code is a development foundation, not authorisation to operate a public stored-value or money-transfer wallet. Before live customers/funds are enabled, obtain legal/compliance review, confirm any required CBN licensing or regulated-partner arrangement, KYC/AML controls, safeguarding/settlement arrangements, dispute and reversal procedures, transaction limits, fraud monitoring, and provider approval. Keep Paystack test mode until these controls and end-to-end tests are complete.

## Verification status
Source-level checks only. The SQL migration has not been run against Supabase, Paystack test deposits have not been performed, transfer/withdrawal workflows have not been runtime-tested, and no production deployment has been made. This feature must remain **NOT APPROVED / NOT VERIFIED** until those tests are completed.
