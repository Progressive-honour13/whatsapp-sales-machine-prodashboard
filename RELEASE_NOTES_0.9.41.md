# WSM PRO 0.9.41 — Stable Sidebar & Integration Trial Access

## Changes
- Desktop sidebar is pinned to a consistent 292px width. Hovering over navigation no longer collapses, squeezes, or rearranges the rail.
- AI drafting and AI provider connection tests are available to authenticated Free users without a WSM PRO subscription.
- TinyFish Search and Fetch are available to authenticated Free users without a WSM PRO subscription.
- WhatsApp Business message testing is available to authenticated Free users without a WSM PRO subscription.
- Integration screens clearly explain that external provider credentials, customer consent, provider terms and possible third-party charges still apply.

## Important boundaries
- This removes WSM subscription gates only. It does not supply third-party API credentials or provider credits.
- AI requires a configured server-side AI provider key. TinyFish requires `TINYFISH_API_KEY`. WhatsApp requires Meta WhatsApp Business credentials and a contact recorded as opted in.
- WhatsApp safeguards, authentication, workspace membership checks and contact consent validation remain in place.
- No database migration is required.
