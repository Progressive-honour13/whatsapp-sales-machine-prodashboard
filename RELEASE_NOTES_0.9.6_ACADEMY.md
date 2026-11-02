# WhatsApp Sales Machine Pro — Release 0.9.6 Academy addition

## Included
- Adds a dedicated **WSM Pro Academy** item to the authenticated workspace sidebar.
- Adds an Academy lesson library covering the 12 agreed onboarding and feature topics.
- Adds Watch tutorial shortcuts at the top of Contacts & Leads, Sales Pipeline, Tasks & Follow-ups, Message Templates and Products & Services.
- Includes three compressed MP4 demonstration clips supplied by the project owner: contact editing, opportunity creation and pipeline stage movement.
- Adds responsive Academy cards and in-browser video playback.
- Keeps lesson topics that do not yet have a finished recording clearly marked as planned 5–6 minute lessons.

## Important scope and limitations
- This release adds the Academy navigation, lesson catalogue and supplied short demonstration videos.
- It does **not** claim that all 12 full 5–6 minute instructor-led lessons have been produced.
- Server-side subscription entitlements, per-user lesson progress/completion, secure video access and automatic hiding of Watch Tutorial prompts after completion are not implemented in this release. These require dedicated database schema, authenticated endpoints, entitlement checks and testing before being enabled for paying customers.
- The included clips are short feature demonstrations, not replacements for the complete instructor-led lessons.
- The videos are served as static assets in this package. Do not place private customer records or secrets in future training recordings.

## Compatibility
- Extends the existing Node/Express + Supabase application.
- Does not create a new Render service or Supabase project.
- No existing customer tables or records are changed by this Academy UI addition.
