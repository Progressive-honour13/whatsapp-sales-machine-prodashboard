# WSM Pro — Leadash-Inspired Product Agreement and Currency/Retail Scope

Release: 0.8.3

## Purpose
This document records the agreed product direction for WhatsApp Sales Machine Pro (WSM Pro). The Leadash.com reference is inspiration for product direction, not a claim of affiliation, feature parity, or copied proprietary implementation.

## Implemented in this release
- Currency dropdown options covering 181 ISO 4217 currency codes in contact and product/service forms.
- Contact potential values and product prices display using the currency recorded on each record.
- Expanded product/service classification options for general retail, groceries, fashion, electronics, home goods, beauty, health and wellness, books, toys, automotive, hardware, agriculture, wholesale/distribution, and existing digital products, courses, services, subscriptions, school programmes and consulting.
- This document records the product agreement and implementation sequence.

## Find Customers — proposed implementation path
1. Customer discovery and prospect research using lawful, permitted data sources.
2. AI-assisted personalized outreach drafts with human review and consent-aware messaging.
3. Contact management, follow-up tasks, and pipeline stages.
4. Conversion analytics based only on reliable, permissioned tracking data.

## Find Opportunities — proposed implementation path
1. Legitimate job and contract discovery using approved sources and their terms.
2. CV and cover-letter drafting assistance based on user-provided facts.
3. Application tracking.
4. Interview and deadline reminders.

## Shared foundation
Both paths should reuse workspace-scoped contacts, tasks, reminders, AI assistance, account security, privacy controls, and subscription management.

## Recommended implementation sequence
1. Stabilize authentication, workspace creation, tenant isolation, and RLS.
2. Finish contact, task, product, and pipeline reliability and add automated tests.
3. Add customer discovery connectors with source attribution and permission checks.
4. Add AI drafting with usage limits, safe error handling, and human approval.
5. Add opportunity discovery and application tracking.
6. Implement billing entitlements, monitoring, audit trails, and production support processes.

## Limitations and honest product boundaries
- Currency dropdowns are data-entry and display conveniences only. They do not mean Paystack or any other payment provider supports all 181 currencies for this merchant account. Check provider and account support separately.
- Category options classify records only; they do not implement a complete point-of-sale, stock, warehouse, purchasing, or accounting system.
- Customer discovery, AI outreach, job/contract discovery, CV/cover-letter assistance, and application tracking are roadmap items unless explicitly implemented in the application and tested.
- Do not scrape restricted sites, bypass access controls, send unsolicited bulk messages, or represent AI-generated details as verified facts.
- Before production use, validate privacy, consent, security, provider terms, costs, data retention, and applicable legal obligations.
