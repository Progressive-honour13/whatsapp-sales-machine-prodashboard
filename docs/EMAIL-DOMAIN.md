# Emails that reach the inbox: what an own address changes

Since 1 January 2027 emails leave through a private Gmail account. Google shows the name WSM PRO, but the sender is a Gmail address. Gmail put them into Spam in the second mailbox. Six different forms of the email gave the same result, so the words are not the cause. On 2 January the links were made shorter, hidden text and the second Gmail address for answers were taken out. Nobody can promise the inbox.

An own domain lets mailbox providers check who sends, and builds a reputation of its own.

## Cost, for your decision. Nothing was bought
- A .com domain: about 10.46 US dollars a year at Cloudflare, without an extra margin
- Sending: Resend, free plan with 3,000 emails a month, 100 a day and 3 domains. The next plan costs 20 dollars a month. WSM Pro already supports it (RESEND_API_KEY, MAIL_FROM, RESEND_WEBHOOK_SECRET)
- A mailbox such as support@your-domain: Cloudflare Email Routing forwards it to your Gmail without charge. A real mailbox is optional: Zoho from about 1 dollar, Google Workspace from about 7 dollars for each person a month
Smallest total: about 10.46 US dollars a year

## After you approve and buy the domain
1. In Resend, add the domain. It shows three kinds of records
2. In the domain's DNS enter: SPF (who may send), DKIM (signature of every email), and the return address for bounces
3. Add DMARC: name _dmarc, type TXT, value v=DMARC1; p=none; rua=mailto:you@your-domain. After two clean weeks change none to quarantine
4. In Render: RESEND_API_KEY, MAIL_FROM = WSM PRO <no-reply@your-domain>, MAIL_REPLY_TO = support@your-domain
5. In Resend, Webhooks: https://YOUR-ADDRESS/api/webhooks/resend with delivered, bounced and complained. WSM Pro then stops writing to addresses that do not exist or complained
6. Send slowly at first, only to people who registered
7. The logo beside the sender's name in Gmail is a separate matter (BIMI). It needs DMARC with quarantine and a paid certificate. It is not needed for delivery

## Bounces today
The Apps Script may only send. It cannot read returned emails. They arrive in the inbox of the sending account as "Mail Delivery Subsystem". WSM Pro sees only whether Google took the email. With Resend, returned addresses are blocked by themselves, and this is tested.
