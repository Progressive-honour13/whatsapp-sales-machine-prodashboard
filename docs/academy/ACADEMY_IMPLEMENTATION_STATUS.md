# WSM Pro Academy — implementation status

## Included in this package
- Dedicated **WSM Pro Academy** sidebar destination and page.
- A 12-lesson curriculum matching the agreed WSM Pro feature sequence.
- Three compressed screen-recording preview clips supplied during the project:
  - Workspace navigation preview (139 seconds original recording).
  - Contact edit preview (12 seconds original recording).
  - Sales pipeline preview (87 seconds original recording).
- Responsive lesson cards and inline video playback.

## Important status and limitations
- The supplied clips are short demonstration previews, not completed 5–6-minute instructor-led lessons. They do not contain the agreed consistent instructor, narration, synchronized pointer/highlight effects or full guided walkthrough.
- Lessons 4–12 are curriculum entries only; their final videos have not been produced.
- This release does not implement server-side subscription entitlements for lesson access.
- This release does not persist lesson completion to the authenticated user account, nor hide feature-screen tutorial prompts after completion.
- Do not treat the Academy preview page as proof that subscription gating or completion tracking is operational.

## Production implementation still required
1. Produce the full 5–6-minute lessons using reviewed live-interface recordings, consistent narration/instructor and privacy-safe demo data.
2. Add database records for lessons, plan entitlements and per-user completion.
3. Enforce access in authenticated backend routes using the current active subscription; do not rely on frontend hiding.
4. Store completion only after a server-validated viewing threshold; retain replay access while the plan entitlement is active.
5. Add a Watch Tutorial entry at the top of each relevant feature screen and suppress it only after verified completion.
6. Test access with separate accounts on each subscription tier, including expiry and renewal.

## Media handling
The preview MP4s were transcoded to H.264 at 480px wide with reduced frame rate and quality settings to reduce package size. Original user recordings are not modified.
