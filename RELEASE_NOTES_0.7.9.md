# WhatsApp Sales Machine Pro — Release 0.7.9
## Premium dashboard refresh and contact CSV import

### Included
- Redesigned Overview with a branded hero, clearer primary actions, refined spacing, cards, navigation and responsive styling.
- Redesigned Contacts & Leads workspace with contact metrics and a prominent import workflow.
- CSV contact import supports common name, phone, email and organisation column headers.
- Import checks current workspace records for duplicate phone numbers and email addresses before creating contacts.
- Import reports added, skipped and failed records; individual failures do not silently count as successful.
- Imported consent defaults to unknown unless the CSV explicitly includes an affirmative or negative consent field. Review consent before sending messages.
- Existing WhatsApp send selection still only includes contacts marked opted-in with a phone number.

### Important limitations
- This imports a CSV file; it does not directly sync or read contacts from the WhatsApp Business mobile app. Export contacts from a source that permits export, then import the CSV here.
- Phone numbers should be supplied in international format (for example +234...) where possible.
- This release does not verify that WhatsApp API credentials, phone-number IDs, or Meta permissions are correctly configured in the live deployment.
- Existing application functions outside these changes have not all been end-to-end tested against the production database.
