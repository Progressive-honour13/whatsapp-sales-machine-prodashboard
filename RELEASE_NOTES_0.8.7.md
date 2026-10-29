# WSM Pro Release 0.8.7

- Added workspace membership limit of three, with active workspace switching and server-side record scoping.
- Added profile photo upload using the Supabase Storage bucket with per-user upload policies `profile-avatars`.
- Added migration `supabase/migrations/20261029_manual_workspace_creation.sql`. Run it once in Supabase SQL Editor before deploying these features.
- Existing tables and records are retained. The migration updates the workspace trigger and installs Storage policies.
- All navigation remains clickable; controls for features not yet implemented should report limitations rather than pretend a backend action succeeded.

## Important deployment note
This release requires the migration above. Verify the current GitHub branch and existing schema before replacing files. Profile photos are served from a dedicated public avatar bucket, while upload/update/delete policies restrict who can modify each user folder. Do not upload sensitive images.
