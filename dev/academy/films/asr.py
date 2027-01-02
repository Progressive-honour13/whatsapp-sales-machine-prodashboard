import json,re,sys,sherpa_onnx,soundfile as sf,subprocess,numpy as np
from num2words import num2words
d='asr/sherpa-onnx-whisper-base.en/base.en-'
r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',num_threads=2)
def norm(t):
    t=t.lower().replace('₦','naira ').replace('%',' percent').replace('&',' and ');t=re.sub(r'(\d),(\d)',r'\1\2',t);t=re.sub(r'\d+',lambda m:num2words(int(m[0])).replace('-',' ').replace(',',''),t)
    return re.sub(r"[^a-z ]",' ',t.replace("'",'').replace('-',' ')).split()
def wer(a,b):
    p=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        c=[i]
        for j,y in enumerate(b,1): c.append(min(p[j]+1,c[-1]+1,p[j-1]+(x!=y)))
        p=c
    return p[-1]
E=N=0;bad=[]
for x in json.load(open('beats.json')):
    for j,b in enumerate(x['beats']):
        s,sr=sf.read(f"wav/{x['id']}-{j:02d}.wav",dtype='float32');st=r.create_stream();st.accept_waveform(sr,s);r.decode_stream(st);h=st.result.text
        a=norm(b['say']);e=wer(a,norm(h));E+=e;N+=len(a)
        if e/max(1,len(a))>.34 and e>2: bad.append((x['id'],j,b['say'],h))
    print(x['id'],round(100*E/N,2),flush=True)
json.dump(dict(words=N,errors=E,rate=round(100*E/N,2),bad=bad),open('asr.json','w'),indent=1);print('DONE',N,E,round(100*E/N,2),len(bad))
