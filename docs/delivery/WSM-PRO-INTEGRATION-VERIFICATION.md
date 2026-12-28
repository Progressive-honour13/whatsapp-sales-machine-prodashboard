# Outside services

28 December 2026. **None of these was contacted by the development version.** Stand-ins answered in the published format of each service. Facts about free amounts and prices were looked up today and can change.

| Service | Built | Tested with the real service | What is missing |
|---|---|---|---|
| Paystack | Yes | No | Your test key, on your computer |
| WhatsApp Business | Yes, switched off | No | Meta app, test number, business check |
| AI drafting | Yes | No | A decision about the provider |
| Email | Forms and lists only | No | A mail service and a domain |
| Supabase | Yes | Same SQL on PostgreSQL 16; sign-in simulated | A test project |
| Render | Yes | No | A test service |

## 1. Paystack

**Your Node.js 26.15.1 is fine. Do not install Node 22 and do not remove anything.** The check script asked for 22 only as a recommendation. I ran the practice check and 87 server tests with exactly 26.15.1: all passed.

If you ever want Node 22 beside it on Windows, without touching version 26: download the Windows zip (not the installer) from nodejs.org, unpack it to C:\node22, and type C:\node22\node.exe instead of node.

**Local test, about 20 minutes, no public address needed**

1. In Paystack, switch the dashboard to Test Mode and copy the secret key that starts with sk_test_
2. Follow the steps in docs/release/STAGE15-COMMERCIAL-AND-PAYSTACK-REPORT.md. The script asks for the key and does not store it. It refuses a live key
3. It opens a real Paystack test page, checks the payment by asking Paystack, and checks that notices signed with your key are accepted and others refused

**What the local test cannot prove.** Paystack cannot send a notice to your own computer. That needs a public address:

- the test site (approval 3 in the owner register), with the address https://TEST-SITE/api/webhooks/paystack under Test Webhook URL, or
- a tunnel program such as ngrok. It needs an account and opens your computer to the internet while it runs, so I advise the test site

Test these eight there: paid, failed card, closed page, same notice twice, wrong amount, part refund, full refund, dispute. All eight pass with the stand-in.

## 2. WhatsApp Business

Needed, in this order:

1. A Meta business account and a Meta developer app with WhatsApp added
2. Meta's free test number for the first trial
3. A phone number that is not in use in the normal WhatsApp app, or is moved over
4. Business verification by Meta, for higher limits
5. Message templates approved by Meta, for the first message to a customer or after 24 hours
6. In Render: META_APP_SECRET, WHATSAPP_VERIFY_TOKEN, WSM_CHANNEL_KEY, and only then WSM_WHATSAPP_SENDING_ENABLED
7. The notice address https://YOUR-SITE/api/webhooks/whatsapp

**Cost changed on 1 October 2026.** Several price guides report that Meta now charges for replies after the first 1,000 a month for each number, and for utility templates also inside the 24 hours. Templates are charged for each delivered message, by country. Read Meta's own price page before you open the inbox. Each customer connects their own number, so Meta bills the customer, not you.

For customers to connect without copying keys, Meta's “Embedded Signup” would be needed. It is not built.

## 3. AI drafting

| Question | LLM7 | DeepSeek |
|---|---|---|
| Free? | Its own pages no longer promise a free amount, and trackers report that the limits page is gone | No. Pay for use |
| Keeps customer text? | Not confirmed | Not confirmed |
| Fit for customers' data today? | **No, not until its terms are confirmed in writing** | Only after you accept cost and terms |

- The server removes names, phone numbers and email addresses from the follow-up suggestion before sending. Text that a person types is sent as typed, and the page says so
- Drafts are never sent to a customer by themselves
- With no provider, the page says AI is not available and nothing else is affected
- **My advice:** release with AI off, or choose a provider that confirms in writing that it does not keep or train on the text

## 4. Email: this blocks public sign-up

Supabase's own email is only for trying things out. **It sends about 2 emails an hour, and only to people in your own Supabase team.** So a real customer may never get the confirmation email. Please check this on the live site: it may already be happening.

| Service | Free amount | Note |
|---|---|---|
| Brevo | 300 a day | Adds a small “Sent with Brevo” line |
| Resend | 100 a day, 3,000 a month | One domain |

Both work with Supabase through SMTP. Both need a domain of your own for reliable delivery. A domain is usually paid for each year; I have not bought or chosen one. **My advice: Brevo.**

Steps after your yes: make the account, prove the domain, put the SMTP details into Supabase (Authentication, Emails, SMTP Settings), raise the hourly limit from 30, then test sign-up and password reset with an address outside your team.

## 5. Hosting

| | Free | First paid step |
|---|---|---|
| Render | Sleeps after 15 quiet minutes, about a minute to wake. 750 hours and 5 GB a month | About 7 US dollars a month |
| Supabase | 500 MB, two projects, stops after a week without use, **no automatic backups** | About 25 US dollars a month, daily backups |

A sleeping server can miss the first notice from Paystack or Meta. Both try again, and WSM Pro asks Paystack itself when the buyer returns. For real sales I advise both paid steps, about 32 US dollars a month. I started nothing.
