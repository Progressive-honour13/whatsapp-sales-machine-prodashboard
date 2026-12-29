# The pilot, line by line. mode A: Daniel full screen. mode B: the real program, Daniel in the round window.
# cam A: wide, medium, close, left (Daniel left, graphics right). cam B: (centre x, centre y, zoom) on the 1280x720 page.
W='wide';M='medium';C='close';L='left'
CUES=[
 dict(m='A',cam=W,say="Last week, twenty people asked Ada about her handmade bags."),
 dict(m='A',cam=L,g='dots0',say="Three of them bought one. Three said no. That is normal."),
 dict(m='A',cam=L,g='dots1',say="But eight waited a whole day for an answer. And six were never answered at all."),
 dict(m='A',cam=M,say="Ada believes that nobody wants her bags. Her bags are fine. Her follow-up is not."),
 dict(m='A',cam=W,g='name',say="Hello, I am Daniel Morgan. Welcome to the WSM Pro Academy."),
 dict(m='A',cam=M,say="In the next few minutes you will learn the one rule behind every organised business. You will see where it lives in WSM Pro. And you will start to use it today."),
 dict(m='A',cam=M,say="Most small businesses do not lose sales because the product is bad. They lose them because an enquiry is forgotten, answered late, or left without a next step."),
 dict(m='A',cam=C,key='EVERY ENQUIRY NEEDS|AN OWNER, A STAGE AND A DATE',say="So here is the rule. Every enquiry needs an owner, a stage, and a date."),
 dict(m='A',cam=L,g='rule1',say="An owner. One person who will answer. If everybody is responsible, nobody is."),
 dict(m='A',cam=L,g='rule2',say="A stage. Where is this customer now? Asking, comparing, or ready to pay?"),
 dict(m='A',cam=L,g='rule3',say="And a date. When will you speak to them again? Not soon. A day, and a time."),
 dict(m='A',cam=L,g='seven',say="Speed matters too. In an American study, companies that tried to reach an online enquiry within an hour were nearly seven times as likely to have a real conversation as those that tried an hour later."),
 dict(m='A',cam=M,say="Your market may be different. The direction is the same. Now let me show you the rule at work."),
 dict(m='B',s='dash',cam=(640,360,1.0),say="This is the real WSM Pro, with invented customers. We are on the Dashboard."),
 dict(m='B',s='dash',cam=(760,315,1.32),box='dash.pipe',key='A POSSIBLE SALE|IS NOT INCOME',say="The dark panel shows sales that may still happen. It is a hope, not a bank balance."),
 dict(m='B',s='dash2',cam=(772,330,1.3),box='dash2.money',circle='left',say="The money that has really arrived is here, under Payments received."),
 dict(m='B',s='dash2',cam=(772,395,2.3),box='dash2.late',cur='dash2.late',say="And this is the figure I read first every morning. Overdue tasks. Seven promises are late."),
 dict(m='B',s='dash2',cam=(772,395,2.3),box='dash2.late',cur='dash2.late',click=1,say="I press it."),
 dict(m='B',s='late',pre='tasks',cam=(686,250,1.7),box='late.filter',cur='late.filter',click=0.9,say="I choose Overdue, and now I see only what is late."),
 dict(m='B',s='late',cam=(660,330,1.75),box='late.name',say="Look at the first line. What must be done: call about a delivery date. And for whom: Kofi Eze."),
 dict(m='B',s='late',cam=(700,330,1.75),box='late.due',say="Here is the date."),
 dict(m='B',s='late',cam=(880,330,1.75),box='late.who',say="And here is the owner. You."),
 dict(m='B',s='late',cam=(980,330,1.9),box='late.done',cur='late.done',circle='left',say="Suppose I have just made that call. I press Mark done."),
 dict(m='B',s='six',pre='late',cam=(640,360,1.0),cur='late.done',click=0.3,say="It leaves the list. Six promises to go. That is a good start to a morning."),
 dict(m='B',s='pipe',cam=(640,360,1.0),say="And the stage? That is the Sales pipeline."),
 dict(m='B',s='pipe',cam=(770,235,1.28),box='pipe.heads',say="Each column is a stage, from New lead on the left to a decision on the right. You can see at once where every customer stands."),
 dict(m='A',cam=W,say="Owner, stage, date. You have now seen all three."),
 dict(m='A',cam=C,key='THE TOOL REMEMBERS.|YOU DECIDE.',say="Let me be honest about the limits. WSM Pro does not find customers by magic, and it never writes to anyone by itself. It remembers. You decide."),
 dict(m='A',cam=M,say="One common mistake: watching every lesson first and practising later. One finished action is worth more than five lessons."),
 dict(m='A',cam=L,g='todo1',say="So take a sheet of paper. Write down your last ten enquiries."),
 dict(m='A',cam=L,g='todo2',say="Beside each one, write three things. Who answered? How quickly? And what is the next step, with its date?"),
 dict(m='A',cam=L,g='todo3',say="Then count the empty spaces. That number is where your next sales are hiding."),
 dict(m='A',cam=C,key='COUNT THE EMPTY SPACES',say="You do not need new customers to fill them. You need a next step."),
 dict(m='A',cam=W,say="In the next lesson we will read the Dashboard together, figure by figure. Do your ten enquiries first. I will see you there."),
]
# Until the voice is recorded, 130 words a minute and a short breath set the length of each line.
def seconds(t): return max(2.4,len(t.split())/2.17+0.45+0.28*sum(t.count(x) for x in '.?:'))
t=0
for c in CUES: c['t']=t; c['d']=round(seconds(c['say'])*30)/30; t+=c['d']
TOTAL=t
if __name__=='__main__': print(len(CUES),sum(len(c['say'].split()) for c in CUES),'words',round(TOTAL),'s')
