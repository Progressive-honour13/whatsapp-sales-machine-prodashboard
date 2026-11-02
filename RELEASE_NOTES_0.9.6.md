# WSM Pro 0.9.6 — Academy and media preview package

## Added
- Dedicated WSM Pro Academy navigation entry and lesson library page.
- Twelve lesson entries covering the agreed feature-by-feature learning path.
- Three compressed user-supplied screen-recording preview clips for workspace navigation, contact editing and sales pipeline.
- Responsive Academy layout and inline playback controls.
- Academy implementation status and production requirements documentation.

## Explicit limitations
- The included videos are short screen-recording previews, not final 5–6-minute narrated instructor-led tutorials.
- Lessons 4–12 are curriculum entries awaiting their final recordings.
- Server-enforced subscription-based lesson entitlements are not implemented in this release.
- Authenticated lesson-completion tracking and feature-screen tutorial prompt suppression are not implemented in this release.
- The Academy page does not claim these unfinished functions are operational.

## Compatibility and preservation
- Keeps the existing Node.js/Express application structure, Supabase integration, Paystack code and AI gateway source.
- No new Supabase project or Render service is required.
- No destructive database migration is included.
