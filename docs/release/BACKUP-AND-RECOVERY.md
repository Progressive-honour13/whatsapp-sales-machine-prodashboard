# Backup and recovery

For the live Supabase project whatsapp-sales-machine-prodashboard. No step here changes it.

## Make and check a backup

1. Use the owner's own computer. Save "WSM Pro backup check.html" and "WSM Pro backup query.sql"
2. Supabase, SQL Editor, new query. Paste the whole query and press Run. It is one SELECT. If a warning opens, stop
3. Export, Download CSV
4. Switch the internet off. Open the check page by double-clicking it and choose the CSV
5. Wait for FINISHED. Write down the check code. STOPPED means that the file must not be trusted
6. Store the CSV as below, then delete it from Downloads and empty the bin

## Store it

- An encrypted USB drive (BitLocker To Go on Windows, or a 7-Zip file with AES-256 and a long password)
- Two copies in two places. The password is kept apart from both
- Keep the last three backups. Destroy older ones, because deleted customers must not live on in them
- Never by email, WhatsApp, Google Drive or in a chat

## Rehearse a recovery, without touching the live database

1. On the check page, after FINISHED, press "Save the two restore files"
2. Prepare an empty database: PostgreSQL on this computer, or a new empty Supabase project (a decision for the owner)
3. Run file 1 (structure), then file 2 (records). Each refuses a database that is not empty. File 2 is one transaction: it happens whole or not at all
4. Run the backup query on the new database and check the result on the page. The check code must be the same as in step 5 above
5. Destroy the rehearsal database and both files

File 1 is about 590 KB and too large for the Supabase SQL Editor. Use psql with the project's connection string, typed by the owner.

## After a real loss

1. Stop the live service on Render, so that nobody writes meanwhile
2. Decide with the owner: one lost record is put back by hand from the backup. Only a lost database is rebuilt
3. Rebuild in a new project as above and compare the check code
4. Point SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY on Render to the new project. Set the email sender and the addresses for links again
5. Everybody chooses a new password by email, and WhatsApp numbers are connected again. Both are left out of a backup on purpose
6. Sign in as the owner, compare the number of contacts, orders and tasks, add and delete one test contact

Everything written after the backup is lost. The free Supabase plan makes no backup of its own, so make one every week and before every release.
