# Email texts for the live service

Registration and password emails of the live service come from Supabase, not from this program. These two files give them the WSM PRO design. Nothing here is switched on yet.

After the owner's approval: Supabase, Authentication, Emails, Templates.

- Confirm sign up: subject "Confirm your email address for WSM PRO", content of confirm-signup.html
- Reset password: subject "Choose a new password for WSM PRO", content of reset-password.html
- SMTP sender name: WSM PRO. Site URL must be the address of the live website, because the logo is loaded from there
- The texts say 24 hours and 1 hour. Supabase has one setting for both (Email OTP expiration). Change the texts if it differs
