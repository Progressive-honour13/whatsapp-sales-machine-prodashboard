# Joins pictures and narration into one MP4 and one subtitle file for each lesson.
import json,os,subprocess,sys,re,soundfile as sf,numpy as np
only=sys.argv[1].split(',') if len(sys.argv)>1 else None
SR=24000;GAP={'title':.7,'goals':.35,'idea':.35,'example':.3,'step':.75,'mistake':.6,'action':1.2,'end':1.6}
def ts(t): return f"{int(t//3600):02d}:{int(t%3600//60):02d}:{t%60:06.3f}"
def spoken(b): # Subtitles show normal spelling.
    return re.sub(r'\bA I\b','AI',b['say'].replace('W S M Pro','WSM Pro').replace('C S V','CSV').replace('V C F','VCF').replace('S K U','SKU').replace('P D F','PDF'))
man={}
for x in json.load(open('beats.json')):
    i=x['id']
    if only and i not in only: continue
    if not all(os.path.exists(f"wav/{i}-{j:02d}.wav") for j in range(len(x['beats']))): continue
    t=0;aud=[np.zeros(int(.4*SR))];t=.4;lst=[];cues=[];prev=0
    for j,b in enumerate(x['beats']):
        s,_=sf.read(f"wav/{i}-{j:02d}.wav");s=np.asarray(s,float);loud=np.where(abs(s)>.004)[0];s=s[max(0,loud[0]-900):loud[-1]+2400]
        d=len(s)/SR;g=GAP[b['kind']];text=spoken(b);w=text.split();parts=[];cur=[]
        for k in w:
            cur.append(k)
            if len(' '.join(cur))>58 or (k[-1] in '.?!' and len(' '.join(cur))>24): parts.append(' '.join(cur));cur=[]
        if cur:
            if parts and len(' '.join(cur))<14: parts[-1]+=' '+' '.join(cur)
            else: parts.append(' '.join(cur))
        n=sum(map(len,parts));a=t
        for p in parts: e=a+d*len(p)/n;cues.append((a,e,p));a=e
        aud+= [s,np.zeros(int(g*SR))];t=sum(map(len,aud))/SR;lst.append((f"{os.getcwd()}/png/{i}-{j:02d}.png",t-prev));prev=t
    a=np.concatenate(aud);a=a/max(1e-6,abs(a).max())*.89;sf.write('/tmp/a.wav',a,SR)
    with open('/tmp/c.txt','w') as f:
        for p,d in lst: f.write(f"file '{p}'\nduration {d:.3f}\n")
        f.write(f"file '{lst[-1][0]}'\n")
    with open(f'out/{i}.vtt','w') as f: f.write('WEBVTT\n\n'+''.join(f"{ts(a)} --> {ts(e)} line:3%\n{p}\n\n" for a,e,p in cues))
    subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i','/tmp/c.txt','-i','/tmp/a.wav','-vf','fps=10,format=yuv420p','-c:v','libx264','-profile:v','high','-preset','slow','-tune','stillimage','-crf','30','-g','250','-af','loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100','-c:a','aac','-b:a','40k','-ac','1','-t',f'{t:.3f}','-movflags','+faststart','-metadata',f"title=WSM Pro Academy {x['course']}.{x['position']}: {x['title']}",'-metadata','comment=Narration: computer voice (Kokoro-82M, Apache 2.0). Invented records only.',f'out/{i}.mp4'],check=True)
    print(i,round(t,1),os.path.getsize(f'out/{i}.mp4')//1024,'KB',flush=True)
