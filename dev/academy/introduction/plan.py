# Nine scenes, the owner's exact words. m: A = Daniel on camera, B = the real program, E = closing screen.
# cam: centre x, centre y, zoom on the 1280x720 page. box/cur: what is pointed at. pre: page before the click.
import json,os,re
F=(640,360,1.0)
CUES=[
 (1,'A',dict(cam='wide'),"Hello, and welcome to WhatsApp Sales Machine Pro."),
 (1,'A',dict(cam='wide',g='name'),"My name is Daniel Morgan, and I'll be your instructor for this introduction to WSM Pro."),
 (1,'A',dict(cam='medium'),"If your business receives enquiries through WhatsApp, you need a reliable way to organise those enquiries, manage your leads, follow up with potential customers and monitor your sales activities."),
 (1,'A',dict(cam='medium'),"That's exactly what WhatsApp Sales Machine Pro is designed to help you do."),
 (1,'A',dict(cam='wide'),"Let me take you inside the platform and show you how it works."),
 (2,'B',dict(s='dash',cam=F,label='Dashboard',real=1),"Here is the WSM Pro dashboard."),
 (2,'B',dict(s='dash',cam=(772,314,1.3),box='dash.pipe',real=1),"This is your central workspace for managing important sales activities"),
 (2,'B',dict(s='dash2',cam=(772,325,1.3),box='dash2.figs'),"and accessing the tools that help you organise your customer relationships."),
 (2,'B',dict(s='dash2',cam=(300,360,1.75),cur='menu.a'),"From here, you can navigate the different areas of the platform"),
 (2,'B',dict(s='dash2',cam=(300,430,1.75),cur='menu.b'),"and manage your business activities in one organised environment."),
 (3,'B',dict(s='con',pre='dash2',cam=F,cur='dash.nav',click=.9,label='Leads & contacts'),"Let's begin with your contacts and leads."),
 (3,'B',dict(s='con',cam=(772,250,1.3),box='con.sum'),"This is where you organise information about the people who interact with your business."),
 (3,'B',dict(s='con',cam=(772,520,1.3),box='con.bar'),"Instead of allowing customer enquiries and contact details to become scattered,"),
 (3,'B',dict(s='conq',pre='con',cam=(772,540,1.45),box='conq.filter',cur='conq.filter',click=1.2),"WSM Pro provides a structured environment for managing those relationships."),
 (3,'B',dict(s='person',pre='conq',cam=(640,400,1.15),cur='conq.name',click=1.0),"You can use the available contact information"),
 (3,'B',dict(s='person',cam=(560,530,1.7),box='person.details'),"to understand who you are dealing with"),
 (3,'B',dict(s='person',cam=(772,430,1.32),box='person.next'),"and determine the appropriate next action."),
 (4,'B',dict(s='pipe',pre='person',cam=F,cur='con.nav',click=.8,label='Sales pipeline'),"Next is the sales pipeline."),
 (4,'B',dict(s='pipe',cam=(772,280,1.3),box='pipe.heads'),"A pipeline helps you understand where your sales opportunities stand."),
 (4,'B',dict(s='pipe',cam=(480,500,1.8),box='pipe.deal'),"Rather than treating every enquiry as though it has the same status,"),
 (4,'B',dict(s='pipe2',pre='pipe',cam=(520,440,1.6),cur='pipe.sel',click=1.3,after='pipe2.moved'),"you can organise opportunities according to the stages available in your workflow."),
 (4,'B',dict(s='pipe2',cam=(772,280,1.3),box='pipe.heads'),"This gives you a clearer picture of the opportunities you are managing"),
 (4,'B',dict(s='pipe2',cam=F),"and the actions that may be required."),
 (5,'B',dict(s='tasks',pre='pipe2',cam=F,cur='pipe.nav',click=.9,label='Tasks & follow-ups'),"Now let's look at tasks and follow-ups."),
 (5,'B',dict(s='tasks',cam=(772,400,1.3)),"Customer enquiries require attention, and follow-up activities need to be organised."),
 (5,'B',dict(s='tasks',cam=(680,400,1.5),box='tasks.ctask'),"This area helps you keep track of the actions that need to be taken,"),
 (5,'B',dict(s='tasks',cam=(880,400,1.5),box='tasks.cwho'),"their assigned responsibilities"),
 (5,'B',dict(s='tasks',cam=(700,400,1.5),box='tasks.cdue'),"and their due dates."),
 (5,'B',dict(s='late',pre='tasks',cam=(772,360,1.3),box='tasks.filter',cur='tasks.filter',click=1.4),"You can use this structure to maintain better visibility over outstanding activities."),
 (6,'B',dict(s='late',cam=(800,340,1.4),box='late.row',label='Completing a task'),"Here, you can see how a task is managed."),
 (6,'B',dict(s='six',pre='late',cam=(980,350,1.7),cur='late.done',click=1.2),"As activities are completed, their status can be updated"),
 (6,'B',dict(s='done',cam=(772,420,1.3),box='done.r2'),"so that you have a clearer understanding of what has been handled"),
 (6,'B',dict(s='done',cam=(772,420,1.3),box='done.r3'),"and what still requires attention."),
 (7,'A',dict(cam='medium'),"One important advantage of an organised sales workflow is the connection between customer information, sales opportunities and follow-up activities."),
 (7,'B',dict(s='conq',cam=(772,540,1.25),label='Contacts'),"Your contacts help you manage customer information."),
 (7,'B',dict(s='pipe2',cam=(772,330,1.25),label='Pipeline'),"Your pipeline helps you understand the status of opportunities."),
 (7,'B',dict(s='late',cam=(772,380,1.25),label='Tasks'),"Your tasks help you organise the actions that need to happen next."),
 (7,'B',dict(s='dash3',cam=(772,330,1.2)),"Together, these areas provide a more structured approach to managing your sales activities."),
 (8,'A',dict(cam='medium'),"Here is a simple principle to remember:"),
 (8,'A',dict(cam='close',key='EVERY ENQUIRY NEEDS|AN OWNER, A STAGE AND A DATE'),"Every enquiry needs an owner, a stage and a date."),
 (8,'B',dict(s='late',cam=(900,400,1.6),box='tasks.cwho',big='1  OWNER'),"An owner establishes responsibility."),
 (8,'B',dict(s='pipe2',cam=(772,280,1.3),box='pipe.heads',big='2  STAGE'),"A stage shows where the opportunity stands."),
 (8,'B',dict(s='late',cam=(700,400,1.6),box='tasks.cdue',big='3  DATE'),"A date helps establish when the next action should happen."),
 (8,'B',dict(s='dash3',cam=(772,360,1.25),box='dash3.late'),"When these elements are properly managed, your sales activities become easier to monitor and organise."),
 (9,'A',dict(cam='wide'),"Thank you for joining me for this introduction to WhatsApp Sales Machine Pro."),
 (9,'A',dict(cam='medium'),"I encourage you to explore the platform, become familiar with its features and put its available tools to practical use."),
 (9,'A',dict(cam='medium'),"Welcome to WSM Pro Academy."),
 (9,'A',dict(cam='medium'),"I'm Daniel Morgan, and I look forward to guiding you through your learning journey."),
 (9,'A',dict(cam='close'),"Let's make every enquiry count."),
 (9,'E',dict(),""),
]
# Speed measured on David's own sample: 47 words in 18.4 s. Replaced by real word times once the voice is recorded.
def sec(t): return max(1.5,len(t.split())/2.85+.14*t.count(',')+.42*len(re.findall(r'[.:?]',t))) if t else 5.0
C=[];t=0
for s,m,o,say in CUES:
    d=round(sec(say)*30)/30;C.append(dict(o,scene=s,m=m,say=say,t=t,d=d));t+=d
if os.path.exists('timings.json'):
    T=json.load(open('timings.json'))
    for c,(a,b) in zip(C,T):c['t']=a;c['d']=b-a
    t=C[-1]['t']+C[-1]['d']
TOTAL=t
if __name__=='__main__':
    x=re.split(r'^## Scene \d[^\n]*$',open('NARRATION.md').read(),flags=re.M)[1:];n=lambda v:re.sub(r'\s+',' ',v).strip()
    for i,w in enumerate(x,1):print('scene',i,'exact' if n(w)==n(' '.join(c['say'] for c in C if c['scene']==i)) else 'DIFFERENT')
    print('total',round(TOTAL,1),'Daniel on camera',round(sum(c['d'] for c in C if c['m']=='A'),1),'characters',sum(len(c['say'])+1 for c in C),'words',sum(len(c['say'].split()) for c in C),'first screen at',next(c['t'] for c in C if c['m']=='B'))
    for i in(1,7,8,9):print('Daniel scene',i,round(sum(c['d'] for c in C if c['m']=='A' and c['scene']==i),1))
