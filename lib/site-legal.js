// Legal pages. They describe what the software really does; if behaviour changes, change the page in the same release.
export const BUSINESS={name:'ELIAS VERITON PRESTIGE',country:'Nigeria',email:'eliasveriton.business@gmail.com'};
export const UPDATED='2026-12-31';
const who=`WhatsApp Sales Machine Pro (“WSM Pro”) is run by **${BUSINESS.name}**, a business in ${BUSINESS.country}. Write to [${BUSINESS.email}](mailto:${BUSINESS.email}).`;
const p=(slug,title,summary,body)=>({slug,title,summary,body:body.trim()});
export const LEGAL=[
p('privacy','Privacy Policy','What we collect, why, who sees it, how long we keep it and what you can do.',`
${who} We decide how the information described here is used, so we are its data controller. We follow the Nigeria Data Protection Act 2023.

## If you only read the public website

- We count page views, tool use and downloads as totals. The totals do not say who you are
- If you agree to statistics, your browser also tells us once a day that a visitor came. No identifier is sent
- What you type into a free tool stays in your browser. We never receive it
- Our hosting provider handles your internet address to deliver the page and protect the service

## If you write to us or use a form

We keep your name, email, message and anything else you type, so that we can answer. For the newsletter we keep your email and the date you agreed.

## If you have an account

- Your email, name, sign-in details, language and time zone
- When and where you sign in: the time, the internet address, the browser and the kind of device. We use this to protect accounts
- The workspaces you belong to and your role
- An activity record of important changes
- Payment references, amounts and dates. Paystack handles your card. We never see the card number
- What you publish in the community or the directory
- What you bought, the lessons you finished and the files you downloaded
- If you advertise: your business details, your adverts and the approval certificate
- If you join through a referral link, who referred you. To prevent cheating we keep a scrambled code made from your network address for 30 days

## Customer records that a business stores in WSM Pro

The business that owns the workspace decides about those records. We only handle them on its behalf. If a business holds your details, please ask that business first.

## Why we may use it

- To provide what you asked for: your account, your plan, an answer
- Because you agreed: the newsletter and visitor statistics
- Because the law requires it: tax and payment records
- For our fair interest in keeping the service safe and working

## Who else handles it

Companies that work for us: Render (hosting), Supabase (database and sign-in), Paystack (payments), Meta (WhatsApp, only if a business connects a number), an email delivery service (only for the emails we send you, such as invitations and notices about your plan) and AI, voice and web-search providers (only the text sent for that request). See the [AI and WhatsApp page](/legal/ai-and-whatsapp). Some of them handle information outside Nigeria. We do not sell personal information.

## How long we keep it

See the [Data Retention Policy](/legal/data-retention).

## Your rights

You can ask to see, correct, move or delete your information, object to its use, or withdraw consent. Account holders can download their data and close their account on the Security & privacy page. For anything else, write to us. We may need to check who you are. We aim to answer within 30 days, at no charge.

If you are not satisfied, you can complain to the [Nigeria Data Protection Commission](https://ndpc.gov.ng).

## Safety

Connections are encrypted, access follows roles, and every workspace is kept apart. No system is perfectly safe. If a breach puts you at risk, we will tell you and the Commission as the law requires.

## Children

WSM Pro is for people aged 18 and over.
`),
p('terms','Terms of Service','The rules for using the website and the WSM Pro application.',`
${who} By using the website or an account, you agree to these terms.

## Your account

- You must be 18 or older and give true details
- Keep your password private. You are responsible for what happens in your account
- A workspace owner decides who joins and what they may do

## What you may not do

- Message people who have not agreed to it, or who asked you to stop
- Store or share anything illegal, false, hateful or stolen
- Pretend to be another person or business
- Try to break in, overload the service, copy it, or get around plan limits
- Store card numbers, health records or other information the service is not made for

## Your content

What you store or publish stays yours. You allow us to store and show it only as needed to run the service. You must have the right to use it.

## Plans and payment

- Prices are in Nigerian naira and shown before you pay
- You pay once for a fixed period. Plans do not renew by themselves
- Plans and Lifetime PRO cost exactly the price shown. A WSM Service Fee, a percentage of the price, is added to other purchases paid online. The price, the fee and the total are shown before you confirm the payment, and again on your receipt
- An introductory price of Lifetime PRO counts for a payment that Paystack completes before the offer ends. A later payment at the old price opens nothing and is returned in full
- Each plan belongs to one workspace and has limits, shown on the [pricing page](/pricing)
- See the [Refund and Cancellation Policy](/legal/refunds)

## What we do not promise

- We do not promise any level of sales, income, traffic or popularity
- Articles, tools and AI drafts are general help, not legal, tax, financial or medical advice
- The service may be interrupted. Keep your own export of important records
- WhatsApp, payment and AI features depend on other companies

## If something goes wrong

Nothing here removes rights that the law gives you. Beyond those, we are not responsible for indirect losses, such as lost profit, and our total responsibility is limited to what you paid us in the 12 months before the problem.

## Ending

You can close your account at any time. We may suspend an account that breaks these terms. Unless the matter is urgent or illegal, we will tell you why and give you a chance to answer and to export your data.

## Changes and law

We will show the date of the latest change and tell account holders about important ones before they apply. Nigerian law applies. If you are a consumer in another country, you keep the protection of its mandatory rules.
`),
p('cookies','Cookie Policy','What is stored in your browser, and how to change your mind.',`
We do not use advertising cookies or trackers from other companies. We use your browser’s local storage, which works in a similar way.

## Always used, because things break without them

- Your sign-in, if you have an account
- Your theme, language, region and last open workspace
- Your answer to the privacy question on this site
- During one visit only: the referral code, if you came through someone’s link

## Used only if you agree

- **Visitor statistics:** the date of your last visit, so that you are counted once a day
- **Referral memory:** the referral code, for the number of days shown when we ask you (30 unless it says otherwise), so that the person who recommended us gets credit if you join later

Neither contains your name or an identifier.

## Changing your mind

Use “Privacy choices” at the bottom of any page. You can also clear site data in your browser. If your browser sends a “do not track” or “global privacy control” signal, we treat it as “no” and do not ask.
`),
p('data-retention','Data Retention Policy','How long each kind of information is kept.',`
We keep information only as long as we need it for the reason it was collected.

- **Account and profile after you close it:** your sign-in and any workspace that only you use are deleted from the live system at once. Any ordinary account information that remains elsewhere, such as in messages with us or a backup, is removed within 6 months
- **Payment, invoice and tax records:** at least 6 years, where the law requires it
- **Information needed for a legal claim or investigation:** as long as legally necessary
- **Messages sent through our forms:** 6 months after we close the matter
- **Newsletter:** until you unsubscribe, then 6 months as proof that you asked us to stop
- **Reports about content:** 6 months after the decision
- **Scrambled network code used to prevent referral cheating:** 30 days
- **Where and when you signed in, and failed tries:** 90 days
- **Website totals:** kept, because they contain no personal information
- **Community posts after an account closes:** the post stays, but the link to the account is removed. Ask us if you want it deleted

Records inside a business workspace are kept until that business deletes them.
`),
p('account-deletion','Close Your Account and Delete Your Data','How to delete your WSM Pro account, with or without signing in.',`
Anyone with an account can close it. It is free, and you do not have to give a reason.

## If you can sign in

1. Open [WSM Pro](/app) and sign in
2. Open “Security & privacy”
3. Download your data first if you want a copy. It cannot be brought back later
4. Press “Close my account”, type the words shown and confirm your password

Your sign-in and any workspace that only you use are deleted at once.

If you are the only owner of a workspace that other people use, first make somebody else an owner, or delete that workspace.

## If you cannot sign in

Write to [${BUSINESS.email}](mailto:${BUSINESS.email}) from the email address of the account, with the subject “Delete my account”. If you cannot use that address any more, say so. We check that the account is yours before we delete anything.

## If a business holds your details

A business that uses WSM Pro decides about its own customer records. Please ask that business.

## What we must keep for a time

- Payment, invoice and tax records: at least 6 years, where the law requires it
- Copies in backups and messages with us: removed within 6 months

The full list is in the [Data Retention Policy](/legal/data-retention).
`),
p('refunds','Refund and Cancellation Policy','When you can get your money back, and how to ask.',`
## Before you pay

Plans, memberships and paid places are paid once for a fixed period and do not renew by themselves, so there is nothing to cancel to avoid the next charge. Courses and downloads are paid once.

Each package shows how many days you have to ask for a refund. You see this before you pay, and those terms stay with your purchase even if we change the package later.

## You will get a full refund if

- You were charged twice, or charged the wrong amount
- You paid and the plan or purchase was not opened, and we could not fix it
- The service you paid for could not be provided

## You may get a partial refund if

- We failed to provide an important part of the service for a significant time. The amount depends on what you missed
- You cancel a purchase before you use it. A reasonable cancellation cost may be deducted, where the law allows it

In other cases, write to us and explain. We look at each request fairly.

## Adverts

We check an advert before you pay. If we have to stop an advert that kept to our rules, you get the money for the days that are left. If it broke the rules or its approval ran out, we look at what is fair and what the law requires.

## How to ask

Use “Ask for a refund” in My library, or write to [${BUSINESS.email}](mailto:${BUSINESS.email}) from your account email with the payment reference. Do not send card numbers. We will confirm that we received it and tell you our decision with reasons. Refunds go back through Paystack to the way you paid. Your bank decides how quickly the money appears.

A full refund ends what it paid for. A partial refund shortens a plan, membership or paid listing.

## Your legal rights

This policy does not reduce your rights under the Federal Competition and Consumer Protection Act 2018 or the consumer law of your country. If we cannot agree, you can contact the [Federal Competition and Consumer Protection Commission](https://fccpc.gov.ng).
`),
p('advertising','Advertising Policy','What we accept, what we refuse, and how adverts are marked.',`
## Every advert must

- Be true, and provable if we ask
- Name the real advertiser and lead to the page it promises
- Use a secure web address that starts with https
- Have any approval the law requires. In Nigeria, adverts, including online ones, generally need approval from the Advertising Regulatory Council of Nigeria (ARCON) before they run. We ask for the reference and keep it

## We refuse

- Get-rich-quick offers, pyramid schemes and guaranteed income or investment returns
- Fake documents, hacking, bulk messaging lists and tools for spam
- Weapons, illegal drugs, tobacco, adult content and gambling
- Miracle health claims, and medicines without approval
- Political adverts
- Hate, harassment, or adverts that pretend to be another person or brand
- Adverts that look like system warnings or parts of our site

## How adverts appear

Every paid placement is marked “Sponsored”. Sponsors do not choose what our articles say. We may check a link again at any time and remove an advert that breaks these rules.

## Audience figures

We share only figures we have measured. We do not promise views, clicks or sales.

Report an advert with the link beside it, or [write to us](/contact).
`),
p('community-guidelines','Community Guidelines','How to take part, and what gets removed.',`
The community is for people who run or are starting businesses. Everything is checked by a person before it appears.

## Please

- Ask one clear question and give enough detail
- Share what you really did, including what failed
- Say so if you have an interest in what you recommend
- Disagree with the idea, not the person

## Not allowed

- Spam, repeated adverts and referral links
- Pretending to be another person or business
- Insults, threats, hate and sharing private information
- Schemes that promise money, fake reviews and stolen content
- Listing a business that you are not allowed to represent

## If you see a problem

Use “Report”. Signed-in members can also block someone, so that neither sees the other’s posts in the app.

## What we do

We may refuse, remove or lock content, suspend a listing or stop someone from posting. If you think we made a mistake, [write to us](/contact) and a person will look again.
`),
p('affiliate-disclosure','Affiliate and Referral Disclosure','How referral and affiliate links work.',`
Members can share a personal link. We record how many new accounts join through it.

- Affiliates must apply, be approved and follow these rules
- A commission is earned only while the programme is open, on payments we have confirmed from new customers who joined after the affiliate was approved. The current rates are shown to each affiliate in their account. If none are shown, no commission is paid
- Each commission waits for a time, so that refunds can be settled. A refund or a lost payment dispute takes it back
- A new customer must join and buy within the attribution window, which starts with the click on the affiliate’s link. Commission is worked out on what they paid, without tax, discounts and refunds, for the months shown in the affiliate’s account after the first purchase that counts
- No commission is paid for bringing in other affiliates. The optional partner membership is not needed to earn, and we promise no income
- Affiliates must tell people clearly that they are affiliates, near the link and before it is used. For example: “I am an affiliate of WSM Pro and may benefit if you join”
- They may not promise income, pretend to be us, send unwanted messages or buy adverts on our name
- Joining through your own link, or creating several accounts, does not count

If one of our own articles contains a link that earns us money, the article will say so at the top.
`),
p('sponsored-content','Sponsored Content Disclosure','How to recognise content that someone paid for.',`
- A sponsored article or guide is marked “Sponsored by” with the sponsor’s name, above the title
- A paid advert is marked “Sponsored”
- Links in sponsored content are also marked for search engines
- A business that paid for a place in the directory is marked “Featured”. “Details checked” means only that we checked who runs the listing. It is not a recommendation

Sponsors may choose the subject of a sponsored piece. They may not hide who paid, publish claims they cannot prove or change our other articles.

## How we write

- Examples made up to explain a point are labelled “Illustrative example”
- A success story is published only if we have checked it with the business and have its permission
- Many articles are first drafted with the help of AI. A person decides what is published and is responsible for it
- If you find a mistake, [tell us](/contact) and we will correct it
`),
p('ai-and-whatsapp','AI and WhatsApp Data Processing','What happens to text you send to AI, and to WhatsApp messages.',`
## AI

- AI is used only when someone presses a button to ask for a draft
- The text typed for that request goes to an outside AI provider, such as Cloudflare. Phone numbers and email addresses are removed before the text is sent. We do not control how long the provider keeps it
- A draft for a ticket or a next step leaves out the customer’s name, phone number and email. A draft reply to a conversation includes the recent messages, so read them first
- We record who asked for a draft and when, to apply plan limits. We do not store the request itself
- AI can be wrong. It does not send messages or make decisions about people

## WhatsApp

- A business may connect its own WhatsApp Business number. Messages then pass through Meta, under Meta’s own terms
- Messages are stored in that business’s workspace, so that its team can read and answer them
- The connection key is encrypted and never shown again
- When a customer writes STOP or a similar word, they are marked as opted out and can no longer be messaged from WSM Pro
- The business is responsible for having permission to write to people

If you received an unwanted message, reply STOP and contact the business that sent it. If that does not help, [tell us](/contact).
`)];
export const RESOURCES=[
{slug:'follow-up-tracker',title:'Follow-up tracker',file:'follow-up-tracker.csv',about:'A sheet with one line for each enquiry, its next step and the date. Opens in Excel or Google Sheets.',category:'leads',text:'Date,Name,Contact,What they asked for,Agreed to messages (yes/no),Last contact,Next step,Next date,Who,Result\r\n2027-01-04,Example customer (delete this line),,Blue office chair,yes,2027-01-04,Send photo and full price,2027-01-06,Ada,\r\n'},
{slug:'13-week-cash-plan',title:'13-week cash plan',file:'13-week-cash-plan.csv',about:'Thirteen weeks, with the sums already in place. Fill in the money that will come in and go out.',category:'finance',text:['Week','Week starting','Cash at start','Customer payments','Other money in','Suppliers','Salaries','Rent and bills','Tax set aside','Other money out','Cash at end'].join(',')+'\r\n'+Array.from({length:13},(_,i)=>`${i+1},,${i?`=K${i+1}`:0},0,0,0,0,0,0,0,"=C${i+2}+D${i+2}+E${i+2}-F${i+2}-G${i+2}-H${i+2}-I${i+2}-J${i+2}"`).join('\r\n')+'\r\n'},
{slug:'whatsapp-message-pack',title:'WhatsApp message pack',file:'whatsapp-message-pack.txt',about:'Twelve short messages for real situations, ready to change into your own words.',category:'whatsapp',text:`WHATSAPP MESSAGE PACK
Change every message into your own words. Write only to people who contacted you or agreed to hear from you.

1. First reply
Hello [name], thank you for writing. So that I can help quickly: is this for you or for a business?

2. Repeat the request
So, [quantity] of [item], delivered to [area] on [day]. Is that right?

3. Quote
[Item], [quantity]: [price]. Delivery: [price]. Total: [total]. This price holds until [date]. Shall I go ahead?

4. Payment details
Thank you. The total is [total]. Please pay to [details]. When it arrives I will confirm here and send your delivery day.

5. Payment received
Your payment has arrived, thank you. You will get [item] on [day].

6. Too expensive
I understand. What were you comparing it with? I may have a smaller size that suits you better.

7. Gentle follow-up
Hello [name], is there anything you would like to know before you decide about [item]?

8. Last follow-up
Hello [name], I will not keep writing about this. If you need it later, I am here. Thank you.

9. Late delivery
Hello [name], your order will be late. It will arrive on [new day]. I am sorry. If that does not work for you, tell me and I will return your money.

10. After delivery
Hello [name], did everything arrive well?

11. Asking for permission
May I send you our new stock once a month? You can stop it at any time by writing STOP.

12. Asking for an introduction
I am glad it worked for you. Is there one person you know who might need the same?
`},
{slug:'consent-record',title:'Customer consent record',file:'consent-record.csv',about:'Keep proof of who agreed to receive messages, how, and when they stopped.',category:'crm',text:'Name,Phone or email,What they agreed to,How they agreed,Date agreed,Recorded by,Date they stopped\r\nExample customer (delete this line),,Monthly offers on WhatsApp,Said yes in the shop,2027-01-04,Musa,\r\n'},
{slug:'weekly-review-checklist',title:'Weekly review checklist',file:'weekly-review-checklist.txt',about:'One page to use every Monday: five numbers, two questions and one action.',category:'management',text:`WEEKLY REVIEW: 15 MINUTES
Week starting: ____________

FIVE NUMBERS
[ ] Money in the bank today: ____________
[ ] Sales last week: ____________
[ ] Owed to us: ____________   Late: ____________
[ ] Bills due in the next two weeks: ____________
[ ] New enquiries last week: ____________

TWO QUESTIONS
What changed most?
______________________________________________

What will I do about it before Friday?
______________________________________________

ONE ACTION
What: ____________  Who: ____________  By: ____________

FRIDAY
[ ] Done   [ ] Not done, because: ____________
What will we stop doing? ____________
`}];
