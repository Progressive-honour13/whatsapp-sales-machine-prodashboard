# WSM Pro Release 0.9.7 — Academy navigation and compact video previews

## Included
- Prominent WSM Pro Academy navigation item placed near the top of the workspace sidebar.
- Scrollable desktop and mobile sidebar so lower navigation items remain reachable.
- Three compact, H.264 screen-recording previews from the user's supplied WSM Pro demonstrations.
- Twelve Academy lesson entries in the agreed feature sequence.
- Responsive Academy lesson cards and inline video playback.

## Important limitations
- The three included clips are short screen-recording previews, not the finished 5–6-minute narrated instructor-led lessons.
- Lessons 4–12 remain curriculum entries pending their recordings.
- Server-side subscription entitlement checks and persistent lesson-completion tracking are not implemented in this release.
- No claim is made that every Academy lesson is fully operational or that plan-based lesson access is active.

## Deployment compatibility
- Existing Node.js/Express Render service structure retained.
- Static media is served from `public/academy/videos/` through the existing Express static middleware.
- No new Supabase project or database migration is required for these navigation and preview changes.
