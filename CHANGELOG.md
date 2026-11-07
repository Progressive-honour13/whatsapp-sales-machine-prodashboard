## 0.9.13 — Desktop-first Academy and scope register
- Removed the three compressed Academy preview videos and all embedded video players.
- Replaced mobile-looking preview media with a desktop/laptop workspace illustration.
- Added the complete 33-module master product scope register with honest implementation statuses.
- Clarified that final narrated tutorials, server-side Academy entitlements and lesson completion tracking remain outstanding.

## 0.9.7 — Academy navigation and compact video previews
- Promoted WSM Pro Academy near the top of the sidebar and made long navigation menus scrollable.
- Included three compressed screen-recording previews with responsive playback.
- Kept unfinished lessons and subscription/completion limitations clearly labelled.

# Release 0.7.9

- Refreshed the dashboard and contacts workspace with a polished responsive visual system.
- Added CSV import for contacts, duplicate checks, row-level failure reporting, and consent-safe defaults.

## 0.7.8 — Customer-facing interface cleanup

- Removed the Product readiness panel from Settings.
- Removed setup-status badges and the configuration-refresh diagnostic control from the customer-facing Connections & Integrations page.
- Preserved underlying backend integration routes and core app information.
- Updated package metadata, release marker, and backend health version.
- Kept the archive consolidated without nested older ZIP releases.

## Known outstanding work
The live application still requires end-to-end implementation and verification of payment verification and subscription activation, all nine role entitlements, message-template create/update compatibility with the production schema, AI credit ledger and deductions, additional credit purchases, international currency handling, and real AI provider connectivity. This release does not claim those items are complete.

## 0.8.4 — 2026-10-29
- Rebuilt the overview dashboard with vibrant metric cards, stage-count bars, record-derived recent activity, upcoming tasks and six quick actions.
- Added responsive dashboard styling while preserving the existing desktop hover sidebar and mobile navigation.
- Added dashboard scope documentation and automated regression checks.

## 0.9.0 — Universal AI Gateway and compact Settings
- OpenRouter primary AI route, Gemini direct fallback, optional legacy OpenAI fallback.
- Authenticated provider status and live connection test endpoints.
- Compact Supabase-inspired Settings navigation and focused panels.
- Provider keys remain server-side in hosting environment variables.


## 0.9.1 — Plans & Upgrade rebuild
- Rebuilt Plans & Upgrade as a subscription centre with current-plan transparency, plan comparison, workspace add-on policy, AI usage notes and payment readiness information.
- Updated displayed core-plan proposal to ₦7,500 monthly, ₦75,000 annually and ₦250,000 lifetime.
- Clearly labels checkout and entitlement activation as not yet connected; plan selection does not take payment.
- Added responsive pricing, comparison and workspace expansion layouts.
- No Supabase schema, customer data, live payment settings or Render deployment was changed.

## 0.9.2 — Paystack billing and workspace add-on
- Added Paystack checkout for Pro Monthly (₦7,500), Pro Annual (₦75,000), Pro Lifetime (₦250,000), Workspace Monthly (₦2,500) and Workspace Annual (₦25,000).
- Added server-side verification, signed webhook handling, payment ledger and restricted entitlement activation RPC.
- Added billing status and verified payment history to Plans & Upgrade.
- Enforced the two-free-owned-workspace policy in UI messaging and API error handling; the existing Supabase workspace creation function enforces the paid add-on.
- Removed the old proposed per-role payment model; team roles are not separate paid products.
- Monthly/annual terms are prepaid and manually renewed; automatic recurring card charging is not enabled.


## 0.9.5
- Independent AI provider health checks and robust fallback across seven providers.
- Paystack entitlement activation recovery migration and clearer retry guidance.
- Updated core plan prices.


## 0.9.8
- Widened and restyled the desktop navigation into a persistent full-label sidebar with reusable button states.
- Kept mobile navigation as a slide-out panel.
- Added provider-specific error detail to the AI connection test output.

## 0.9.14 — ElevenLabs voice integration
- Added a dedicated ElevenLabs Text-to-Speech connection, diagnostics and MP3 generation API.
- Added ElevenLabs status and test controls under Settings → AI gateway.
- Kept ElevenLabs separate from the chat-completion provider fallback sequence.
- API credentials remain server-side in Render environment variables.


## 0.9.17
- Reorganised the sidebar into workflow-based groups: Dashboard & Learning; Customer & Sales; Products & Operations; AI, Automation & Insights; Team, Connections & Admin.
- Kept the desktop sidebar fixed. Its internal scrollbar appears only while the pointer or keyboard focus is inside the sidebar.
- Restored six existing preview/quick-demo videos in WSM Pro Academy using browser-native video controls. These are short demo clips, not full narrated courses.
- Added authenticated server-side TinyFish Search and Fetch proxy routes, an Integrations panel, status reporting, input validation and server-only `TINYFISH_API_KEY` configuration.
- Corrected stale smoke-test paths and updated the release verification suite.

## 0.9.18 — Tiered Monthly PRO / Annual PRO
- Added Basic, Growth, Business and Enterprise monthly and annual subscriptions with recommended NGN pricing.
- Annual tiers are priced at ten monthly payments for twelve months of access.
- Added server-side Paystack product validation and an additive Supabase migration for the new plan codes; legacy plan codes remain supported.
- Added backend feature gates for paid AI drafting, WhatsApp sending, TinyFish Search/Fetch and ElevenLabs speech, plus per-workspace free/basic/growth/business/enterprise record limits.
- Improved the Academy video section with six inline video players and direct-open fallbacks.
- Preserved grouped navigation and fixed desktop sidebar behaviour: the sidebar does not scroll until pointer hover or keyboard focus.

## 0.9.20 — International regional preferences
- Added browser-locale detection, country currency defaults, locale-aware money/date formatting, and user-overridable language/region/currency preferences.
- Added core navigation translations for English, French, Spanish, German, Portuguese and Arabic, with RTL layout direction for Arabic.
- Preserved stored transaction currencies; no automatic FX conversion is performed.

## 0.9.22 — Verified plan badge and animated dashboard identity
- Added a persistent top-bar label for the signed-in user's currently active payment-verified plan.
- Added a floating animated WSM PRO dashboard centerpiece with Leads, Sales and Follow-ups chips.
- Included dark-theme contrast and reduced-motion support; no database migration required.

## 0.9.23 — Clear Monthly and Annual Billing Choices
- Visually separates Monthly PRO and Annual PRO into distinct billing panels with different accent treatments and explicit billing-period labels.
- Monthly cards state one-month access, monthly billing and manual renewal; annual cards state one payment for 12 months and the two-month saving.
- Keeps existing product codes, prices, payment verification, entitlements and customer records unchanged.
- No Supabase migration required.


## 0.9.24 — DeepSeek single AI engine and feature-wide motion
- Replaced the multi-provider text/chat gateway with one DeepSeek API integration.
- AI drafting endpoint and connection diagnostics now use DeepSeek.
- TinyFish remains a separate web research/fetch integration; ElevenLabs remains a separate speech integration.
- AI settings now show one DeepSeek setup path and a secure Render environment-variable instruction.
- Added subtle ambient motion and hover lift to feature cards throughout the application, with reduced-motion support.
