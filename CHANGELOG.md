# Changelog

## Navigation + Wallet Foundation (Draft — 2026-11-21)
- Audited all 33 unique sidebar destinations and added contextual redirections on incomplete feature pages.
- Added direct hash routes and browser back/forward navigation.
- Added Wallet & Payments UI, NGN wallet accounts, Paystack deposit initialize/verify flow, idempotent deposit credit, internal wallet transfers, withdrawal requests with reserved balances, cancellation, transaction history and webhook handling.
- Added Supabase migration: `20261121_wsm_wallet_payments_foundation.sql`.
- **Not approved or verified:** migration not applied, browser tests not run, Paystack test transactions not completed, withdrawals are manual-review requests only, no live payout integration, and no production deployment.
- Wallet launch requires legal/compliance and regulated-partner review before any public stored-value operation.

## 0.9.48
- Replaced WSM PRO logo artwork with new premium brand badge.

## 0.9.43
- Compact horizontal WSM PRO brand lockup; removed oversized sidebar banner.
- Sidebar remains expanded at a fixed desktop width; hover no longer hides labels.

## 0.9.41
- Stable sidebar and integration trial access.

# v0.9.40
- Align Free plan limits across server enforcement and Plans & Upgrade: 50 contacts, 50 tasks, 50 products, 10 templates, 15 opportunities.
- Add separate Find Leads and Find Opportunities navigation.
- Improve invitation sharing and Join Workspace flow.
- Establish cumulative subscription-tier visibility in the central Academy.

## 0.9.39
- Added a dedicated Join Workspace navigation item and invitation-code paste/re-paste flow.
- Retained shareable WhatsApp, email and acceptance-link invitations from v0.9.38.

## 0.9.38
- Added WhatsApp and email sharing for workspace invitations.
- Added copy invitation code and acceptance-link actions.
- Join Workspace pre-fills invitation codes from shared links.

## 0.9.37 — Database migration policy and release safeguards
- Added a migration decision matrix covering account IDs, password re-confirmation, tables, columns, relationships, RLS, triggers/functions, subscription/payment records, customer profile fields and stored-data changes.
- Added release classification and migration safety/verification requirements.
- Documentation-only release; no database migration required.

## 0.9.36 — Password re-confirmation for protected actions
- Require password re-confirmation to reveal each account/workspace ID and before signing out.
- Keep IDs hidden by default and re-hide them when leaving the account settings screen or switching workspaces.

## 0.9.35 — Account & workspace identifiers
- Added live authenticated User ID and active Workspace ID display under Settings → Account & security.
- Added copy controls and active-workspace-aware ID display.
- Reused the existing authenticated `/api/me` response; no database migration required.
- Cross-workspace security testing and deployment remain separate verification tasks.

## 0.9.26 — Team collaboration and WSM identity refresh
- Added workspace-scoped collaboration records for task comments, internal announcements, mentions, shared customer notes, internal messages, secure file links, calendar events, team channels, channel messages and activity notes.
- Added member directory, task assignment and collaboration API routes.
- Added an additive Supabase migration for collaboration storage and task assignees.
- Refreshed the WSM brand mark and aligned favicon, app icon, Apple touch icon and installable web-app manifest.
- Preserved temporary `WSM_TEST_MODE` for paid-feature verification; payment gates remain enabled by default.
- Automated verification: 86 tests passed.

## 0.9.25 — Temporary free verification mode
- Added opt-in server-side test access for feature verification without disabling normal payment enforcement by default.


## 0.9.42
- Kept the desktop navigation sidebar permanently full-width with consistent spacing; hover no longer collapses or expands it.
- Added a continuously drifting WSM PRO desktop wordmark with sequential W, S, M, P, R, O letter illumination. Hover does not change its size or trigger an inward movement.
- Respects reduced-motion accessibility preferences.

## 0.9.44
- Opened DeepSeek connection testing to Free users.
- Clarified Free-plan trial availability for AI drafting, TinyFish and WhatsApp Business.
- Corrected outdated plan-page lock messaging.


## 0.9.45
- Fixed the Appearance settings category so it opens its own theme controls instead of displaying Data & backups.


## 0.9.46
- Refined WSM PRO logo presentation with vibrant navy, emerald and champagne-gold accents while preserving compact proportions and hover stability.

## 0.9.47
- Desktop sidebar now collapses to an icon rail and expands on hover/focus.
- Feature navigation icons refreshed with bold, high-contrast colour badges.
- Added restrained button and card hover motion with reduced-motion support.
