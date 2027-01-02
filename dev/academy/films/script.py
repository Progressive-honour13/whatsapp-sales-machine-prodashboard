# From the lesson text to the beats of a film: what is shown and what is said. Writes beats.json.
import json,re
from num2words import num2words
L=json.load(open('lessons.json'))
# Three sentences in the written lessons name something the program now calls otherwise.
FIX={'Press Save record.':'Press Save.','“Mark lesson complete”':'“Mark module complete”','Use Automation, on Growth and above,':'Use Automation, on Pro and above,'}
def fix(t):
    for a,b in FIX.items(): t=t.replace(a,b)
    return t
def say(t):
    t=fix(t)
    t=re.sub(r'([₦$])\s?([\d,]+)',lambda m:num2words(int(m[2].replace(',','')))+(' naira' if m[1]=='₦' else ' dollars'),t)
    t=re.sub(r'(\d+)%',r'\1 percent',t)
    t=t.replace('WSM Pro','W S M Pro').replace('WhatsApp',"WhatsApp").replace('CSV','C S V').replace('VCF','V C F').replace('SKU','S K U').replace('PDF','P D F').replace('AI ','A I ').replace('AI.','A I.').replace('____','something')
    t=t.replace('press the / key','press the slash key').replace('+ ','').replace('fair-jan','fair jan').replace(' & ',' and ')
    t=re.sub(r'[“”"]','',t).replace('’',"'").replace(': ',': ')
    return t.strip()
N=['','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve']
out=[]
for i,l in enumerate(L):
    nxt=L[i+1] if i+1<len(L) and L[i+1]['course']==l['course'] else None
    b=[];add=lambda kind,text,n=0,**k:b.append(dict(kind=kind,text=fix(text),say=say(k.pop('say',text)),n=n,**k))
    add('title',l['summary'],say=f"Course {N[l['course']]}, module {N[l['position']]}. {l['title']}. {l['summary']}")
    add('goals','',0,say='In this module you will learn to do the following.')
    for j,o in enumerate(l['objectives']): add('goals',o,j+1,say=o.rstrip('.')+'.')
    sent=re.findall(r'[^.!?]+[.!?]+(?:[”"])?',l['principle']) or [l['principle']]
    for j,s in enumerate(sent): add('idea',s.strip(),j)
    sent=re.findall(r'[^.!?]+[.!?]+(?:[”"])?',l['example']) or [l['example']]
    for j,s in enumerate(sent): add('example',s.strip(),j,say=('Here is an invented example. ' if j==0 else '')+s.strip())
    for j,s in enumerate(l['steps']): add('step',s,j+1,total=len(l['steps']),say=(f'Now in W S M Pro. ' if j==0 else '')+s)
    for j,m in enumerate(l['mistakes']): add('mistake',m,j,say=('A common mistake. ' if j==0 else 'Another one. ')+m)
    add('action',l['action'],say='Now it is your turn. '+l['action'])
    add('end',nxt['title'] if nxt else '',say=f"Well done. The next module is: {nxt['title']}." if nxt else f"Well done. You have finished the course {l['course_title']}.")
    out.append(dict(id=f"c{l['course']:02d}-l{l['position']:02d}",course=l['course'],position=l['position'],title=l['title'],course_title=l['course_title'],objectives=l['objectives'],principle=l['principle'],example=l['example'],key=l['key_messages'],action=l['action'],tier=l['tier'],beats=b))
json.dump(out,open('beats.json','w'),ensure_ascii=False,indent=1)
print(len(out),sum(len(x['beats']) for x in out),sum(len(y['say'].split()) for x in out for y in x['beats']))
import collections
odd=collections.Counter(c for x in out for y in x['beats'] for c in y['say'] if not re.match(r"[\w\s.,:;?!'()-]",c));print(odd)
