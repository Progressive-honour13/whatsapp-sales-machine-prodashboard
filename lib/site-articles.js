// The twenty topics, and one starter article for each. Starters load as drafts: the owner reads, corrects and publishes them.
export const CATEGORIES=[
['whatsapp','WhatsApp Business and marketing','Set up, sell and stay welcome on WhatsApp.'],['sales','Sales and conversion','Turn more of the interest you already have into orders.'],['marketing','Digital marketing','Choose channels, set a budget and measure what works.'],['social','Social media marketing','Post with a purpose, not just often.'],['entrepreneurship','Entrepreneurship','Test ideas and start without betting everything.'],['management','Small business management','Run the week, the team and the numbers.'],['crm','Customer relationship management','Remember every customer and what you promised them.'],['leads','Lead generation','Find people who may really buy.'],['retention','Customer retention','Keep the customers you worked to win.'],['ai','Artificial intelligence for business','Use AI where it helps, and check what it says.'],
['automation','Business automation','Let simple rules do the repeat work.'],['ecommerce','E-commerce','Sell online and deliver what you promised.'],['online','Online business','Build something that earns on the internet.'],['pricing','Pricing and profitability','Set prices that leave you a profit.'],['branding','Branding and positioning','Be known for one clear thing.'],['advertising','Advertising and campaigns','Spend carefully and learn quickly.'],['psychology','Sales psychology and negotiation','Understand how people decide, and stay honest.'],['finance','Business finance and planning','Know your cash, costs and next three months.'],['productivity','Productivity and operations','Get the right work done with less waste.'],['international','International business growth','Sell across borders without nasty surprises.']
].map(([key,name,intro])=>({key,name,intro}));
const a=(slug,category,title,description,body,kind='article')=>({slug,category,title,description,body:body.trim(),kind,evidence:/illustrative example/i.test(body)?'illustrative':'general'});
export const STARTERS=[
a('sell-on-whatsapp-without-annoying-people','whatsapp','How to sell on WhatsApp without annoying people','A practical way to use WhatsApp for sales: ask first, answer fast, and stop when someone says stop.',`
WhatsApp feels personal because it is where people talk to family. That is why it works for sales, and why one careless broadcast can lose a customer for good.

## Get permission in a way you can prove

Ask one clear question: “May I send you our new stock on Fridays?” Write down the date and how the person agreed. Saving a number from a group is not permission.

- Say what you will send and how often
- Send only that
- Make stopping easy, and stop the same day

## Set up the profile before the first message

Fill in the name, opening hours, area and a short line on what you sell. Add a price list or catalogue. Each fact a customer can see alone is one question you do not have to answer.

## Write messages people can answer in one word

A long message with four questions gets no reply. End with one simple question instead: “Shall I keep the blue one for you?”

> Illustrative example: A shoe seller changes “We have new arrivals, kindly check” to “The black sandals you asked about are back in size 42. Shall I keep a pair until Thursday?” The second message is about the customer, gives a true limit and asks for one answer.

## Follow up, then let go

Plan two or three follow-ups with a few days between them. Give something new each time, such as a photo, a price or an answer. Then close politely. The [lead follow-up planner](/tools/lead-follow-up-planner) builds the dates for you.

## What to do this week

1. Fill in every part of your business profile
2. Save replies for your five most common questions
3. List who has agreed to hear from you, and delete the rest from your broadcasts
`,'guide'),
a('find-where-your-sales-leak','sales','Find the step where your sales leak away','Most businesses do not need more enquiries first. They need to find the one step where buyers disappear.',`
Picture your sales as four steps: someone asks, you quote, they agree, they pay. People leave at every step. The useful question is where most of them go.

## Count for two weeks

Keep one line for each serious enquiry and mark the last step it reached. Paper is fine. Do not change how you sell yet. You need to see the normal pattern first.

## Read the pattern

- Many ask, few get a quote: you answer too slowly, or you ask for too much before giving a price
- Many get a quote, few agree: the offer is unclear, or you are talking to the wrong people
- Many agree, few pay: paying is difficult, or trust is missing

## Fix one step only

Change one thing for the next two weeks and count again. If you change three things, you will never know which one worked.

> Illustrative example: A caterer counts 40 enquiries, 35 quotes, 20 people who say yes and 8 who pay. The leak is the last step. She starts sending one message with the total, the payment details and what happens after payment, instead of three separate chats.

## Know what a better rate is worth

Going from 10 to 15 orders out of 100 enquiries is half as many sales again, with no extra advertising. Put your own numbers into the [sales conversion calculator](/tools/sales-conversion-calculator).

## A warning

Do not raise the rate by pushing people who are unsure. They cancel, complain and tell others. A clear “no” today is worth more than a “yes” that becomes a refund.
`),
a('choose-marketing-channels','marketing','Choose two marketing channels and ignore the rest','You do not need to be everywhere. Pick two channels using three honest questions, and give them 90 days.',`
Small businesses often post in six places and are noticed in none. Two channels done well beat six done badly.

## Three questions for each channel

1. Are my customers there when they are thinking about this problem?
2. Can I make what this channel needs every week for three months?
3. Can I tell which customers came from it?

If any answer is no, leave that channel for later.

## Pick one that finds and one that keeps

One channel should bring new people: search, a marketplace, a busy street, a partner. The other should keep people you already know: WhatsApp, email or phone calls. Many businesses spend everything on the first and forget the second, which is usually cheaper.

## Give each a simple job

Write one sentence for each. “Instagram shows finished cakes, so that people message us.” “WhatsApp reminds past customers a week before birthdays.” If you cannot write the sentence, you are not ready to spend time there.

## Measure one thing

Ask every new customer, “How did you find us?” and write down the answer. It is not perfect, but it is better than counting likes.

## Decide after 90 days

Keep the channel, change how you use it, or drop it. Decide with your list, not your mood. The [marketing budget calculator](/tools/marketing-budget-calculator) shows what a sales goal would cost at your real numbers.
`,'guide'),
a('social-posts-that-earn-their-place','social','Social posts that earn their place','A simple mix for social media: teach, prove, show people, then sell.',`
Open your page and read the last ten posts as if you were a stranger. If nine say “buy now”, you have a noticeboard, not a reason to follow.

## Use a mix of five

For every five posts:

- Two teach something a customer often asks
- One proves you do what you say
- One shows a person behind the work
- One sells, with a price and a next step

## Turn questions into posts

Your best ideas are already in your messages. When three people ask the same thing, answer it in public.

## Prove it honestly

Share a real comment or a real result, and ask permission first. Never write a review yourself or pay for one. One discovered fake makes people doubt all the true ones.

## Say one thing per post

One idea, one picture, one action. If the post needs “also”, it is two posts.

> Illustrative example: A tailor shows how to measure a sleeve at home in four steps. It does not mention a price. People save it, and some of them message with their measurements.

## Plan in one sitting

Planning daily is tiring, so it stops. Use the [campaign planner](/tools/social-media-campaign-planner) to lay out two weeks, then make the pictures in one afternoon.
`),
a('test-a-business-idea-cheaply','entrepreneurship','Test a business idea before you spend real money','Five cheap tests that give you evidence, in the right order.',`
Friends say an idea is good because they like you. Evidence comes from strangers who give up something: time, details or money.

## 1. Talk about the problem, not the idea

Ask ten possible customers how they deal with the problem today, what it costs and what annoys them. If you describe your idea first, they will be polite and you will learn nothing.

## 2. Look at what they already pay for

If people pay for a poor solution, there is demand. If nobody pays for anything, ask why. Sometimes the problem is real but not worth money.

## 3. Offer it before you build it

Describe it on one page with a real price and ask people to order or leave a deposit. Tell them clearly when they will get it, and return the money if you cannot deliver.

## 4. Deliver by hand

Serve the first five customers yourself, even if it is slow. You will see what they value and what you can leave out.

## 5. Do the sums with real numbers

Use the actual costs from those five orders in the [pricing calculator](/tools/product-pricing-calculator). Many ideas are popular and still lose money.

## Decide the stopping point now

Write it down before you start: “If fewer than five people pay by 30 June, I stop or change it.” It is much harder to be honest later. The [validation checklist](/tools/business-idea-validation) covers ten risks in five minutes.
`),
a('the-monday-numbers-habit','management','The Monday habit: five numbers in fifteen minutes','A short weekly check that shows problems while they are still small.',`
Big problems in small businesses are usually visible weeks earlier in ordinary numbers. The trouble is that nobody looked.

## The five numbers

1. Money in the bank today
2. Sales last week
3. Money customers owe you, and who is late
4. Bills due in the next two weeks
5. New enquiries last week

Write them in one row, with the date. After a month you can see direction, which matters more than any single figure.

## Ask two questions

What changed most? What will I do about it before Friday? One action is enough. If the list has six, none will happen.

## Do it at the same time

Tie it to something you already do, such as opening the shop on Monday. If you have a team, share the five numbers with the people who can change them.

> Illustrative example: A printing shop sees sales rise for three weeks while the bank balance falls. The third number explains it: two large customers are paying later each month. The owner now asks for half before starting work.

## What to leave out

Followers, views and visits feel good, but they do not belong in the first five. Add a sixth number only when you have acted on the first five for two months.
`),
a('what-to-write-down-about-customers','crm','What to write down about every customer','Seven short notes are enough to remember customers well, without keeping things you should not.',`
A customer who has to explain everything twice feels like a stranger. You do not need a large system to avoid that. You need the same few notes for everyone.

## The seven notes

- Name and how they like to be addressed
- One reliable way to reach them
- What they bought and when
- What they asked about but did not buy
- What you promised, with a date
- Whether they agreed to receive messages
- The next step, and who will do it

The last one matters most. A contact without a next step is only a name in a list.

## What not to write

Do not record health, religion, family trouble or opinions about the person. Assume the customer may one day ask to read the note, because in many countries they have that right.

## Keep it in one place

A notebook, two phones and a spreadsheet are three half-truths. Choose one place the whole team uses, and write the note before you start the next job.

## Clean it twice a year

Join duplicates, correct old numbers and delete people you have no reason to keep. A short, true list is worth more than a long one.

WSM Pro keeps these notes, the history and the next step together. The free start holds 50 contacts, which is enough to see whether the habit suits you.
`),
a('where-to-find-your-next-twenty-enquiries','leads','Where to find your next twenty enquiries','Start with the people closest to you and work outwards. Paid adverts come last, not first.',`
The cheapest enquiries come from people who already trust you a little. Most businesses skip them and pay to reach strangers.

## Work from the inside out

1. People who asked and never bought. Ask if they still need it
2. Past customers. Ask what they need next
3. People your customers know. Ask for one introduction, not “tell your friends”
4. Businesses that serve the same customer but do not compete with you
5. Places your customers search
6. Paid adverts

Do each step properly before the next one.

## Make a fair swap with a partner

A photographer and a dressmaker meet the same couples. Agree on something simple, such as showing each other’s card. If money changes hands for an introduction, tell the customer.

## Ask one question early

“What made you look for this now?” separates people who need it from people who are curious. Both deserve a polite answer, but only one needs three follow-ups.

## Never buy a list

The people on it did not agree to hear from you, the numbers are often old, and messaging them can break data protection rules and get your account blocked.

## Put a date on each name

Twenty enquiries without dates become two. Give each one a next step with the [follow-up planner](/tools/lead-follow-up-planner).
`),
a('win-back-customers-who-went-quiet','retention','Win back customers who went quiet','A kind three-step message plan for people who used to buy from you.',`
Customers rarely announce that they have left. They simply stop. Many had a small reason that you could have fixed.

## Decide what “quiet” means

It depends on what you sell. For bread it may be two weeks. For office chairs it may be two years. Look at how often good customers buy, and double it.

## Send three messages, not ten

1. Ask, without selling. “It has been a while. Did something go wrong last time?”
2. Two weeks later, offer something useful that fits what they bought
3. A month later, say goodbye politely and tell them how to reach you

Write only to people who agreed to hear from you.

## Listen to the answers

Write down each reason in a few words: late delivery, moved away, price, no longer needed. After twenty replies you will see a pattern. Fix the most common one before you try to win anyone else back.

## Be careful with discounts

If quiet customers always get a discount, you teach regular customers to go quiet. Offer help, early notice or a better fit first.

> Illustrative example: A cleaning company learns that most former customers left because a different person came each time. It now sends the same person, and tells old customers so. No discount was needed.

Not sure how you are doing? Take the [retention assessment](/tools/customer-retention-assessment).
`),
a('use-ai-in-a-small-business-safely','ai','Use AI in a small business without getting burned','What AI is good at, where it fails, and four rules that keep you and your customers safe.',`
AI tools write quickly and confidently. The second part is the danger: they sound equally sure when they are wrong.

## Good jobs for AI

- A first draft of a reply, a post or a product description
- Making a long message shorter or friendlier
- Turning rough notes into a tidy list
- Suggesting questions you had not thought of

## Poor jobs for AI

- Final prices, dates, medical, legal or tax advice
- Facts about your own business that you did not give it
- Anything that must be right and that nobody will check

## Four rules

1. **Check every fact.** Names, numbers, dates and promises are yours, not the tool’s
2. **Leave out private details.** Do not paste customer names, numbers or documents unless you know how the provider handles them
3. **Keep a person in charge.** AI may write the reply. A person decides to send it
4. **Do not pretend.** If a customer asks whether they are talking to a machine, tell the truth

## Ask better

“Write a reply” gives you something bland. “Write a two-sentence reply to a customer whose delivery is one day late. Apologise, give no reason, say it arrives tomorrow before noon” gives you something you can use.

WSM Pro uses AI only to draft text for you. It does not message your customers by itself.
`),
a('automate-the-boring-parts-first','automation','Automate the boring parts first','How to pick your first automation, and the point where a person should stay in charge.',`
Good automation is dull. It remembers things so that people do not have to.

## Find the right first task

Look for work that is all four of these:

- It happens at least weekly
- The steps are always the same
- Forgetting it costs you money or trust
- A mistake is easy to notice and undo

“Create a follow-up task two days after every new enquiry” fits. “Decide who gets credit” does not.

## Write it as one sentence

“When a customer pays, remind Musa to send a thank-you the next day.” If you need three sentences, split it, or do it by hand a little longer until the steps settle.

## Run it beside the old way

For two weeks, let the rule run and keep doing the job by hand. Compare. You will find the cases you forgot, such as public holidays.

## Leave people in these places

Complaints, refunds, bad news and anything unusual. Customers forgive slow answers to hard problems. They do not forgive a cheerful automatic message at the wrong moment.

## Review every three months

Delete rules nobody needs any more. Old automations quietly create work that no one asked for.
`),
a('online-shop-pages-that-answer-questions','ecommerce','Online shop pages that answer the buyer’s questions','Seven things a product page needs before you spend anything on visitors.',`
A buyer online cannot touch the product or read your face. The page has to do both jobs.

## The seven answers

1. What is it, in plain words?
2. What does it look like, in real photos, with something to show the size?
3. What does it cost in total, including delivery?
4. When will it arrive?
5. What if it is wrong or broken?
6. Who are you, and how can I reach you?
7. How do I order?

Ask someone who does not know your business to find all seven answers on their phone. Watch, and do not help.

## Show the full price early

An unexpected delivery fee at the end feels like a trick. Say it on the product page, even if it is high.

## Keep your return promise simple

Write the rule in two sentences and follow it. Consumer law in your country may give buyers rights that you cannot remove, so check before you write “no refunds”.

## Do not invent pressure

False countdowns and “only 2 left” when you have forty may work once. They also break advertising rules in many places.

## After the order

Send three short messages: we have your order, it is on the way, did it arrive well? Most “where is my order?” calls disappear.
`),
a('build-an-online-income-slowly','online','Build an online income the slow, real way','Four honest ways to earn online, what each one needs, and how to spot a scheme.',`
There is real money online, and there are many people selling the dream of it. The difference is usually simple: in a real business, someone who is not trying to earn money pays for something they need.

## Four real models

- **Sell a skill.** Writing, design, bookkeeping, teaching. It is the fastest to start, and limited by your hours
- **Sell a product.** Physical or digital. It needs stock or careful making, and proof that people want it
- **Earn from an audience.** Adverts, sponsors or recommendations. It takes long, steady work before it pays
- **Build a tool.** Highest effort, and only worth it for a problem you know well

Choose by what you already know and how long you can wait.

## Your first 90 days

1. Pick one model and one kind of customer
2. Get one person to pay, even a small amount
3. Ask what nearly stopped them
4. Improve, then find four more

## Signs of a scheme

- You must pay before you know what you will sell
- Most of the income comes from recruiting others
- Earnings are shown, but costs never are
- You must decide today

## Be plain about results

If you teach or sell to others, do not promise an income. Say what you did, how long it took and what it cost. It is honest, and it brings better customers.
`),
a('stop-guessing-your-prices','pricing','Stop guessing your prices','Margin and markup are not the same. Work out a price that pays for everything, including you.',`
Many prices are set by looking at a neighbour and going slightly lower. That only works if the neighbour did the sums.

## Count every cost

Start with materials or stock. Then add packaging, transport, payment fees, waste and your time. Finally add a share of rent, power, data and salaries. Divide those by the number you expect to sell, and be modest.

## Margin and markup

Suppose the full cost is 6,000 and you sell at 10,000.

- Profit is 4,000
- **Margin** is profit ÷ price: 40%
- **Markup** is profit ÷ cost: 67%

If you want a 40% margin and add 40% to the cost, you charge 8,400 and your margin is about 29%. This one mistake costs businesses money every day.

## Price first, discount second

If you often give 10% off, set the price so that you still earn enough after the 10%.

## Raise prices without drama

Tell regular customers early, give the date, and do not write a long apology. Improve one thing they can see at the same time.

## When a customer says it is too much

Ask what they are comparing it with. Then offer less for less: a smaller size, fewer extras. Do not simply lower the price, because next time they will expect it.

Work out your own with the [pricing calculator](/tools/product-pricing-calculator) and check it with the [margin calculator](/tools/profit-margin-calculator).
`),
a('be-known-for-one-thing','branding','Be known for one clear thing','A logo is not a brand. Decide what people should say about you, then prove it every day.',`
Your brand is the sentence people use when they recommend you. If they have to think, you do not have one yet.

## Write the sentence

“For **who**, we are the **what** that **does this one thing better**, because **proof**.”

> Illustrative example: “For offices on the Island, we are the lunch supplier that is never late, because we deliver at 12:30 or you do not pay.” It leaves many people out. That is the point.

## Choose something you can prove

“Quality” and “excellent service” mean nothing, because nobody claims the opposite. Pick a promise that a customer can check.

## Match everything to it

If you promise speed, answer the phone fast. If you promise care, do not send messy packages. People believe what they see twice.

## Keep the look simple

Two colours, one typeface and one way of writing your name. Use them everywhere for a year. You will be bored long before customers notice.

## Test it

Ask five customers, “What would you tell a friend we are good at?” If their answers differ, your message is not clear. If they agree on something you did not plan, consider building on that instead.
`),
a('run-your-first-small-ad-campaign','advertising','Run your first small advert without wasting money','One goal, one offer, two versions and a fixed budget you can afford to lose.',`
Treat your first advert as a paid lesson. Spend an amount you could lose without pain, and make sure you learn something for it.

## Before you spend

- Decide the one action you want, such as a message
- Check that the page or chat behind it works on a phone
- Make sure someone will answer the same day
- Write down the most you can pay for one new customer. The [acquisition cost calculator](/tools/customer-acquisition-cost-calculator) helps

## Make two versions

Change one thing only: the picture or the first line. Show both to the same kind of people for the same time.

## Leave it alone for a few days

Early results jump around. Decide in advance when you will look, and do not touch it before then.

## Read the right number

Not likes, and not even clicks. Count paid orders and divide what you spent by that number. If one order costs more than the profit it brings, stop and fix the offer.

## Stay inside the rules

Say only what you can prove. Mark paid posts as adverts. Some countries need adverts to be approved before they run. In Nigeria that is the job of the Advertising Regulatory Council of Nigeria (ARCON), so check its current rules first.
`,'guide'),
a('negotiate-without-losing-the-customer','psychology','Negotiate without losing the customer or your profit','How people weigh a decision, and honest ways to reach a deal both sides keep.',`
People do not only buy a product. They also avoid a risk: of being cheated, of choosing badly, of looking foolish. Lower the risk and the price matters less.

## Find out what the risk is

Ask, “What would make this an easy yes for you?” Then be quiet. The first answer is often price. The second is usually the truth.

## Trade, do not give

Never lower the price for nothing. Change something in return:

- “I can do that price if you take three”
- “I can do that price if you pay today”
- “I can do that price without delivery”

A free discount tells the customer that the first price was not serious.

## Know your floor before you start

Write down the lowest price at which the job is still worth doing. If you decide it during the talk, you will decide badly.

## Give fewer choices

Three options are easier than ten. Explain who each one suits, and recommend one honestly, even when it is the cheaper one.

## Where honest persuasion ends

True limits help people decide. Invented ones trick them. A simple test: would you be comfortable if the customer could hear what you say after they leave?

## Leave well

When there is no deal, thank them and mean it. People come back to sellers who made it easy to say no.
`),
a('a-cash-plan-for-the-next-13-weeks','finance','A cash plan for the next 13 weeks','Profitable businesses still run out of cash. One simple sheet shows the problem while you can act.',`
Profit is an opinion about a period. Cash is what is in the account on Friday. You need both, but only one pays salaries.

## Build the sheet

Make 13 columns, one for each week, and four rows:

1. Cash at the start
2. Money that will really come in
3. Money that will really go out
4. Cash at the end, which is next week’s start

Use the date money moves, not the date on the invoice. You can start from our free [cash plan sheet](/resources).

## Be honest about money coming in

If a customer usually pays three weeks late, plan for three weeks late.

## Look for the lowest week

One week will be the tightest. That is the week to plan for now:

- Ask for deposits before starting work
- Send invoices on the day you finish, not at month end
- Ask suppliers for more time before you need it
- Move spending that can wait

## Keep tax apart

Money you collect for tax was never yours. Move it to another account the same day. Rules and dates differ by country, so ask a qualified accountant what applies to you.

## Update it weekly

It takes ten minutes. Compare what you expected with what happened. Within a month your guesses get much better.

This is general information, not financial advice.
`),
a('do-fewer-things-properly','productivity','Do fewer things, properly','Three simple habits that remove waste from a busy small business.',`
Being busy hides waste well. Most of it comes from three places: starting too much, doing jobs twice and looking for things.

## Finish before you start

Write everything that is half done on one page. Choose three. The rest wait, and the people waiting are told so. Three finished orders bring money. Nine half-finished ones bring phone calls.

## Write down how a job is done

Pick the task that goes wrong most often. Next time you do it, write each step in a line. Give the list to a colleague and watch them follow it. Each question they ask is a missing step.

## Give everything one home

Keys, prices, passwords, customer notes. When someone asks “where is it?”, answer the question and then fix the reason it was asked. Keep passwords in a password manager, never in a chat.

## Protect one quiet hour

Choose an hour when messages wait. Use it for work that needs thought: prices, quotes, planning. Tell customers when you do answer, and keep to it.

## Look back on Friday

Ask three things. What took longer than it should? What did we do twice? What will we stop? Stopping one thing a week is worth more than any app.
`),
a('before-you-sell-to-another-country','international','Before you sell to another country','Seven checks that prevent most painful surprises when you go across a border.',`
Selling abroad can start with one message from a stranger. Whether it becomes a business depends on dull details.

## The seven checks

1. **Are you allowed to?** Some goods need a licence to leave your country or to enter theirs
2. **Who pays duty and tax on arrival?** Agree in writing before you send anything
3. **What is the full delivered cost?** Include packing, insurance, bank charges and returns
4. **How will you be paid safely?** Be careful with new buyers who overpay and ask for the difference back
5. **Which currency?** If you quote in theirs, a change in the rate can eat your profit. Say how long the price holds
6. **What are their consumer rules?** Buyers in some countries can return online orders
7. **What about their data?** Privacy rules may protect customers wherever you are

## Start with one country

Pick one where you already have two or three customers. Learn its rules properly before the next.

## Write clearly

Use short sentences, full dates such as 7 March 2027, and say which time zone you mean. Many mistakes are only misread dates.

## Respect the working week

Holidays and weekends differ. Ask when it is a good time to call, and write it down.

Rules change, so check with official sources or a qualified adviser before you commit. This is general information, not legal advice.
`)
];
