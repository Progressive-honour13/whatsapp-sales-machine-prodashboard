# WSM Pro 0.9.20 — International regional preferences

- Detects the browser's preferred locale and derives a suggested country currency from its region.
- Adds Settings → Language & region, with manual language, regional format and display-currency overrides.
- Formats currency and dates with the selected locale; uses the device time zone for dates.
- Suggests the detected currency for new records and initial workspace setup where available.
- Preserves each existing record and payment's stored currency. No foreign-exchange conversion is performed.
- Adds core navigation language labels for English, French, Spanish, German, Portuguese and Arabic, including RTL layout direction for Arabic.
- Preferences are stored in the current browser. User-generated content and third-party checkout screens are not translated by this release.

## Verification

- `npm run check`
- `npm test`
