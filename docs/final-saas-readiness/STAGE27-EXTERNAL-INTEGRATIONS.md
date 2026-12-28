# Stage 27: outside services

28 December 2026, version 0.18.0-dev, branch dev/global-saas. **No outside service was contacted. Everything below ran against stand-ins that answer in each service's published format.** Prices were looked up on 28 December 2026 and can change.

| Service | Built | Proven with the real service | Missing |
|---|---|---|---|
| WhatsApp Business | Yes, off | **No** | Meta app, test number, business check |
| Paystack | Yes, off | **No** | Your test key, then a public test address |
| Email from WSM Pro | **Yes, new**, off | **No** | Mail account and your own domain |
| Sign-in email (Supabase) | Yes | **No** | The same mail account, entered in Supabase |
| AI drafting | Yes | **No** | A provider whose terms you accept |
| Web search (TinyFish), voice (ElevenLabs) | Yes | **No** | Keys, only if you want them |

## 1. WhatsApp

- **Built:** each workspace connects its own number; its token is stored encrypted; signed notices only; one message is saved once, however often it arrives; delivery state; opt-out; 24-hour rule; approved templates; consent before the first message
- **Corrected now:** the 24-hour and consent rules could be passed by writing to the database directly (WSM-099)
- **Settings:** META_APP_SECRET, WHATSAPP_VERIFY_TOKEN, WSM_CHANNEL_KEY, WSM_WHATSAPP_SENDING_ENABLED
- **Cost:** Meta bills the customer who owns the number. Since 1 October 2026 replies are charged too. Price guides report 1,000 free ones a month for each number. Nigerian press reports about 0.0101 US dollars for a service message and 0.062 for a marketing message. Check Meta's own price page first: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing

## 2. Paystack

- **Built:** checkout, signed notices, asking Paystack again before opening anything, repeated notices, failed payments, refunds, disputes, wrong amount or currency
- **Setting:** PAYSTACK_SECRET_KEY, WSM_CHECKOUT_ENABLED (empty = nothing can be bought)
- **Cost in Nigeria:** 1.5% + ₦100, at most ₦2,000, without the ₦100 under ₦2,500. International cards 3.9% + ₦100. No monthly fee. https://paystack.com/pricing

## 3. Email

Two different senders:

| Emails | Sent by | To do |
|---|---|---|
| Confirm address, new password | Supabase | Enter the mail service under Authentication, SMTP |
| Team invitations, plan notices | WSM Pro, through Resend | RESEND_API_KEY, MAIL_FROM, RESEND_WEBHOOK_SECRET |

- **How it works:** a queue in the database, up to six tries, then "failed". Refused addresses are not tried again. Returned emails and complaints stop all further email to that address. At most 30 emailed invitations a day for each workspace
- **Kept:** the text is deleted as soon as the email is sent, because it can hold an invitation link. The rest is deleted after 90 days
- **Honest pages:** "Sent" is shown apart from "confirmed delivered". Without a key the page says that nothing was emailed
- **Cost:** free up to 100 emails a day and 3,000 a month, then 20 US dollars a month for 50,000. It needs your own domain. https://resend.com/pricing
- **Changed advice:** I suggested Brevo before. Resend can now do both jobs with one account

## 4. AI

- Keys stay on the server. Names, phones and emails are removed from follow-up suggestions. Allowance for each plan. Drafts are never sent by themselves
- **Open:** no provider has confirmed in writing that it does not keep the text. Release with AI off

## If a service fails

| Service | Behaviour |
|---|---|
| Paystack | Nothing opens. The payment can be checked again |
| WhatsApp | The message is marked failed, with the reason |
| Email | Tried again later. The invitation link still shows on the page |
| AI | "Not available", and the draft is given back to the allowance |
