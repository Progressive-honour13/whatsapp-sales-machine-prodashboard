import json,subprocess,os,textwrap,sys
T=json.load(open('timing.json'));R=json.load(open('rec.json'));L=R['list'];os.makedirs('seg',exist_ok=True);vtt=['WEBVTT','']
run=lambda *a:subprocess.run(['ffmpeg','-y','-loglevel','error',*map(str,a)],check=True)
fmt=lambda t:f"{int(t//3600):02d}:{int(t%3600//60):02d}:{t%60:06.3f}"
at=0;n=0
for g in T:
    i=g['id'];d=round(g['seconds']*30)/30;rows=[]
    if g['who']=='S':
        a=R['out'][i][0];b=a+d;before=[x for x in L if x[0]<=a];cur=[(a,before[-1][1] if before else L[0][1])]+[(t,f) for t,f in L if a<t<b]
        for k,(t,f) in enumerate(cur):rows.append((f,(cur[k+1][0] if k+1<len(cur) else b)-t))
    else:
        m=[x[0] for x in g['marks']]+[d]
        for k in range(len(m)-1):rows.append((f"slates/{i}-{k}.png",m[k+1]-m[k]))
    with open('c.txt','w') as f:
        for p,s in rows:f.write(f"file '{os.path.abspath(p)}'\nduration {max(s,.001):.4f}\n")
        f.write(f"file '{os.path.abspath(rows[-1][0])}'\n")
    run('-f','concat','-safe',0,'-i','c.txt','-i',f'wav/{i}.wav','-vf','scale=1920:1080:flags=lanczos,fps=30,format=yuv420p','-af','loudnorm=I=-16:TP=-1.5:LRA=11,apad,aresample=48000','-t',f'{d:.3f}','-c:v','libx264','-preset','medium','-crf',21,'-c:a','aac','-b:a','128k','-ac',2,f'seg/{n:02d}.mp4')
    ms=g['marks']
    for k,(t,say) in enumerate(ms):
        e=ms[k+1][0]-.15 if k+1<len(ms) else d-.1;ls=textwrap.wrap(say,76);tot=sum(map(len,ls));u=t
        for l in ls:
            w=u+(e-t)*len(l)/tot;vtt+=[f"{fmt(at+u)} --> {fmt(at+w)}",l,''];u=w
    at+=d;n+=1
open('c.txt','w').write(''.join(f"file 'seg/{k:02d}.mp4'\n" for k in range(n)));open('out/captions.vtt','w').write('\n'.join(vtt))
run('-f','concat','-safe',0,'-i','c.txt','-c','copy','-movflags','+faststart','out/pilot.mp4');print(at)
