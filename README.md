# WhatsApp Sales Machine Pro — Release 0.7.9

WhatsApp Sales Machine Pro provides a workspace for contacts, leads, sales opportunities, follow-ups, reusable message templates, products and services, reports, team roles, integrations, settings, and plan information.

## Release 0.7.9 interface cleanup
- Removed the customer-facing Product readiness panel.
- Removed the “Available / Setup needed” status pills and refresh-diagnostics button from the Connections & Integrations page.
- Kept essential integration and backend routes intact.
- Kept the package consolidated; previous release ZIPs are not nested in this archive.

## Approved displayed pricing
- Monthly Pro: ₦8,000/month; displayed AI allowance policy: ₦500/month.
- Annual Pro: ₦76,000/year; displayed AI allowance policy: ₦1,000/year.
- Lifetime Pro: ₦350,000 one-time; AI usage purchased separately.

## Important limitations
This ZIP is a source package, not a live deployment. The displayed pricing and allowance policy do not prove that payment processing, subscription activation, AI credit accounting, international currency conversion, or all role permissions are operational. Validate those workflows in a safe staging environment before commercial use. Back up production data before any migration; do not commit secrets.

## Run tests
Requires Node.js 20 or newer. Run `npm test`. See `SETUP.md` for setup guidance.
