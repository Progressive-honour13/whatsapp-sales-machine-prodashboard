import json,re,soundfile as sf,numpy as np,sys;sys.path.insert(0,'.')
from kokoro_onnx import Kokoro
k=Kokoro('/home/claude/films/kf.onnx','/home/claude/films/v.bin');out=[]
for who,i,title,text in json.load(open('lesson.json')):
    parts=re.split(r'(?<=[.?!]) ',text);t=0;buf=[];marks=[];r=24000
    for p in parts:
        say=p.replace('WSM Pro','W S M Pro').replace('CSV','C S V').replace('VCF','V C F')
        s,r=k.create(say,voice='am_michael',speed=0.97,lang='en-us');marks.append([round(t,2),p]);buf+=[s,np.zeros(int(r*.28),dtype=s.dtype)];t+=len(s)/r+.28
    a=np.concatenate(buf);sf.write(f'wav/{i}.wav',a,r);out.append({'who':who,'id':i,'title':title,'seconds':len(a)/r,'marks':marks});print(i,who,round(len(a)/r,1),flush=True)
json.dump(out,open('timing.json','w'),indent=0,ensure_ascii=False);print('total',sum(x['seconds'] for x in out),'Daniel on screen',sum(x['seconds'] for x in out if x['who']=='D'))
