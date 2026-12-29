# python3 render.py out.mp4 [start end] | stills t t t...   Daniel's footage: film/<n>.mp4 for each run of camera lines, else a marked still.
import cv2,numpy as np,json,sys,subprocess,functools,os,glob
from PIL import Image,ImageDraw,ImageFont
from plan import C as CUES,TOTAL
FPS=30;WD,HT=1920,1080;NAVY=(14,27,54);GOLD=(201,162,78);WHITE=(255,255,255);SAND=(240,214,150)
B=json.load(open('boxes.json'));q=lambda x,y,w,h:dict(x=x,y=y,width=w,height=h)
B['dash2']['figs']=q(293,170,958,304);B['menu']=dict(a=q(100,250,90,1),b=q(100,560,90,1));B['con'].update(sum=q(294,180,956,136),bar=q(312,450,920,57))
B['person']=dict(details=q(293,326,306,394),next=q(293,177,958,136));B['pipe']['heads']=q(292,176,960,68);B['pipe2']=dict(moved=q(548,248,206,178))
for k,a in dict(ctask=(350,228),cdue=(578,170),cwho=(958,108)).items():B['tasks'][k]=q(a[0],258,a[1],458)
B['done'].update(r2=q(315,370.3,914,66),r3=q(315,437,914,66))
bx=lambda n:B[n.split('.')[0]][n.split('.')[1]]
@functools.lru_cache(None)
def font(px,w=700): f=ImageFont.truetype('ps.ttf',px);f.set_variation_by_axes([w]);return f
ease=lambda x:0 if x<=0 else 1 if x>=1 else x*x*(3-2*x)
load=lambda p:cv2.cvtColor(cv2.imread(p),cv2.COLOR_BGR2RGB)
S={n:load(f'shots/{n}.png') for n in {c[k] for c in CUES for k in('s','pre') if c.get(k)}};H={n:cv2.resize(v,(1920,1080),interpolation=cv2.INTER_AREA) for n,v in S.items()}
D=load('/tmp/pub/r/daniel-morgan-instructor.png')
def view(n,cx,cy,z):
    z=max(z,1);w,h=1280/z,720/z;x=min(max(cx-w/2,0),1280-w);y=min(max(cy-h/2,0),720-h);k=WD/w
    W=lambda im,s:cv2.warpAffine(im,np.float32([[k/s,0,-x*k],[0,k/s,-y*k]]),(WD,HT),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    f=min(max((z-1)/.45,0),1);im=W(H[n],1.5) if f==0 else W(S[n],3) if f==1 else cv2.addWeighted(W(H[n],1.5),1-f,W(S[n],3),f,0);return im,(x,y,k)
CAM={'wide':(836,470,1.0),'medium':(880,440,1.1),'close':(600,370,1.75)}   # on a 1672x941 picture
RUNS=[];
for c in CUES:
    if c['m']=='A':
        if RUNS and abs(RUNS[-1][1]-c['t'])<.05:RUNS[-1][1]=c['t']+c['d']
        else:RUNS.append([c['t'],c['t']+c['d']])
FILM={i:cv2.VideoCapture(f'film/{i}.mp4') for i in range(1,len(RUNS)+1) if os.path.exists(f'film/{i}.mp4')};POS={}
def person(t):
    for i,(a,b) in enumerate(RUNS,1):
        if a-.02<=t<b+1 and i in FILM:
            v=FILM[i];f=int((t-a)*v.get(cv2.CAP_PROP_FPS)+1e-3);p=POS.get(i,(-1,None))
            if f<p[0]:v.set(cv2.CAP_PROP_POS_FRAMES,f);p=(f-1,None)
            while p[0]<f:
                ok,im=v.read()
                if not ok:break
                p=(p[0]+1,im)
            POS[i]=p
            if p[1] is not None:return cv2.cvtColor(p[1],cv2.COLOR_BGR2RGB),False
    return D,True
def dan(t,cx,cy,z):
    im,still=person(t);h0,w0=im.shape[:2];s=w0/1672;w=w0/z;h=w*9/16
    if h>h0:h=h0;w=h*16/9
    x=min(max(cx*s-w/2,0),w0-w);y=min(max(cy*s-h/2,0),h0-h);k=WD/w
    return cv2.warpAffine(im,np.float32([[k,0,-x*k],[0,k,-y*k]]),(WD,HT),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),still
def put(fr,im,x,y,a=1.0):
    x,y=int(round(x)),int(round(y));h,w=im.shape[:2];x0,y0=max(x,0),max(y,0);x1,y1=min(x+w,WD),min(y+h,HT)
    if x1<=x0 or y1<=y0 or a<=0:return
    s=im[y0-y:y1-y,x0-x:x1-x];al=s[:,:,3:].astype(np.float32)/255*a;r=fr[y0:y1,x0:x1];r[:]=(r*(1-al)+s[:,:,:3]*al).astype(np.uint8)
d0=ImageDraw.Draw(Image.new('L',(9,9)))
def card(w,h,fill=NAVY+(240,),rad=20,edge=None):
    im=Image.new('RGBA',(int(w),int(h)));d=ImageDraw.Draw(im);d.rounded_rectangle([0,0,w-1,h-1],rad,fill=fill)
    if edge:d.rounded_rectangle([0,0,11,h-1],6,fill=edge+(255,))
    return im,ImageDraw.Draw(im)
@functools.lru_cache(None)
def words(t,px,edge=True,fill=NAVY+(240,)):
    f=font(px,800);ls=t.split('|');im,d=card(max(d0.textlength(l,font=f) for l in ls)+px*1.7,len(ls)*px*1.25+px*.9,fill,edge=GOLD if edge else None)
    for i,l in enumerate(ls):d.text((px*.95,px*.36+i*px*1.25),l,font=f,fill=WHITE if i==0 else SAND)
    return np.array(im)
def name():
    im,d=card(760,146,edge=GOLD);d.text((48,18),'DANIEL MORGAN',font=font(58,800),fill=WHITE);d.text((50,92),'WSM PRO ACADEMY INSTRUCTOR',font=font(31,600),fill=SAND);return np.array(im)
NAME=name()
def cursor():
    s=4;im=Image.new('RGBA',(60*s,80*s));d=ImageDraw.Draw(im);p=[(4,4),(4,56),(17,45),(26,66),(37,61),(28,41),(46,40)];d.polygon([(a*s,b*s) for a,b in p],fill=WHITE+(255,));d.line([(a*s,b*s) for a,b in p+[p[0]]],fill=(10,19,38,255),width=4*s,joint='curve');return np.array(im.resize((60,80),Image.LANCZOS))
CUR=cursor()
def closing():
    im=Image.new('RGB',(WD,HT),NAVY);d=ImageDraw.Draw(im);lg=Image.fromarray(S['dash'][int(16*3):int(58*3),int(16*3):int(60*3)]).resize((264,252),Image.LANCZOS);im.paste(lg,((WD-264)//2,150))
    for y,t,f,c in[(440,'WSM Pro Academy',font(112,800),WHITE),(590,'WhatsApp Sales Machine Pro',font(48,600),SAND),(730,'Every enquiry needs an owner, a stage and a date.',font(50,700),WHITE),(960,'Daniel Morgan is the Academy’s instructor character, presented with AI. The records shown are invented.',font(27,500),(170,184,210))]:d.text(((WD-d.textlength(t,font=f))/2,y),t,font=f,fill=c)
    d.rectangle([WD/2-90,680,WD/2+90,685],fill=GOLD);return np.array(im)
END=closing()
lerp=lambda a,b,x:tuple(p+(r-p)*x for p,r in zip(a,b));mid=lambda b:(b['x']+b['width']*.55,b['y']+b['height']*.55)
def raw(i,t):
    c=CUES[i];p=CUES[i-1] if i else None;u=t-c['t'];same=p and p['m']==c['m'];live=lambda st,ln=.45:ease((u-st)/ln)*ease((c['d']-u)/.3)
    if c['m']=='E':return END.copy()
    if c['m']=='A':
        z=lerp(CAM[p['cam']] if same else CAM[c['cam']],CAM[c['cam']],ease(u/1.8));fr,still=dan(t,z[0],z[1],z[2])
        if c.get('g'):put(fr,NAME,110-50*(1-live(.3)),800,live(.3))
        if still:put(fr,words('PLACEHOLDER: Daniel’s speaking footage goes here',30,False,(179,38,30,240)),50,40)
    else:
        cm=lerp(p['cam'] if same else F0,c['cam'],ease(u/1.3));clk=c.get('click',9e9);src=c['pre'] if c.get('pre') and u<clk else c['s'];fr,(vx,vy,k)=view(src,*cm);to=lambda X,Y:((X-vx)*k,(Y-vy)*k)
        if c.get('pre') and clk<=u<clk+.25:fr=cv2.addWeighted(view(c['pre'],*cm)[0],1-ease((u-clk)/.25),fr,ease((u-clk)/.25),0)
        elif same and p['s']!=c.get('pre',c['s']) and u<.4:fr=cv2.addWeighted(view(p['s'],*cm)[0],1-ease(u/.4),fr,ease(u/.4),0)
        for n,st in((c.get('box'),.7),(c.get('after'),clk+.35)):
            if n and u>st:
                b=bx(n);(x0,y0),(x1,y1)=to(b['x']-4,b['y']-4),to(b['x']+b['width']+4,b['y']+b['height']+4);o=fr.copy();cv2.rectangle(o,(int(x0),int(y0)),(int(x1),int(y1)),GOLD,7,cv2.LINE_AA);a=1 if same and p.get('box')==n else ease((u-st)/.35);fr=cv2.addWeighted(o,a,fr,1-a,0)
        if c.get('cur'):
            g=mid(bx(c['cur']));st=mid(bx(p['cur'])) if same and p.get('cur') else (g[0]+170,g[1]+110);ar=min(clk-.15,c['d']) if clk<99 else 2;X,Y=to(*lerp(st,g,ease(u/ar)));put(fr,CUR,X-4,Y-4,ease(u/.25))
            if 0<=u-clk<.45:cv2.circle(fr,(int(X),int(Y)),int(18+90*(u-clk)),GOLD,6,cv2.LINE_AA)
        if c.get('label'):im=words(c['label'],46);put(fr,im,WD-im.shape[1]-60,HT-im.shape[0]-60,ease((u-.2)/.4)*ease((c['d']+.0-u)/.3))
        if c.get('real'):im=words('Real WSM Pro screens, invented records',28,False,(11,110,79,240));put(fr,im,WD-im.shape[1]-60,24)
        if c.get('big'):im=words(c['big'],84);put(fr,im,WD-im.shape[1]-90,HT-im.shape[0]-80,live(.1))
    if c.get('key'):im=words(c['key'],62);put(fr,im,(WD-im.shape[1])/2,HT-im.shape[0]-70,live(.5))
    return fr
F0=(640,360,1.06)
def frame(t):
    i=max(k for k,c in enumerate(CUES) if c['t']<=t+1e-6);fr=raw(i,t);u=t-CUES[i]['t']
    if i and CUES[i-1]['m']!=CUES[i]['m'] and u<.45:fr=cv2.addWeighted(raw(i-1,CUES[i]['t']-.34),1-ease(u/.45),fr,ease(u/.45),0)
    e=min(ease(t/.4),ease((TOTAL-t)/.6));return fr if e>=1 else (fr*e).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='stills':
        for n,t in enumerate(map(float,sys.argv[2:])):cv2.imwrite(f'st/{n:02d}.jpg',cv2.cvtColor(cv2.resize(frame(t),(960,540),interpolation=cv2.INTER_AREA),cv2.COLOR_RGB2BGR))
    else:
        a,b=map(float,sys.argv[2:4]) if len(sys.argv)>3 else (0,TOTAL);ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','30','-i','-','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
        for n in range(round(a*FPS),round(b*FPS)):ff.stdin.write(frame(n/FPS).tobytes())
        ff.stdin.close();ff.wait()
