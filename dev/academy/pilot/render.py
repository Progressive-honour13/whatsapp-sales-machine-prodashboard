import cv2,numpy as np,json,sys,subprocess,functools
from PIL import Image,ImageDraw,ImageFont
from plan import CUES,TOTAL
FPS=30;WD,HT=1920,1080;NAVY=(14,27,54);DEEP=(10,19,38);GOLD=(201,162,78);EM=(11,110,79);WHITE=(255,255,255);IVORY=(248,247,243);RED=(179,38,30);GREY=(140,150,170);MINT=(92,199,157)
BX=json.load(open('boxes.json'));BX['pipe']['heads']={'x':294,'y':178,'width':958,'height':66}
@functools.lru_cache(None)
def font(px,w=700): f=ImageFont.truetype('ps.ttf',px); f.set_variation_by_axes([w]); return f
ease=lambda x:0 if x<=0 else 1 if x>=1 else x*x*(3-2*x)
# ---- pictures, RGB
def load(p): return cv2.cvtColor(cv2.imread(p),cv2.COLOR_BGR2RGB)
S={n:load(n+'.png') for n in ['dash','dash2','tasks','late','six','pipe']};S2={n:cv2.resize(v,(1920,1080),interpolation=cv2.INTER_AREA) for n,v in S.items()}
D=load('/tmp/pub/r/daniel-morgan-instructor.png');DH,DW=D.shape[:2]
def view(big,half,cx,cy,z):
    z=max(z,1.0);w,h=1280/z,720/z;x=min(max(cx-w/2,0),1280-w);y=min(max(cy-h/2,0),720-h);k=WD/w
    def warp(im,s): return cv2.warpAffine(im,np.float32([[k/s,0,-x*k],[0,k/s,-y*k]]),(WD,HT),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    f=min(max((z-1)/.45,0),1)
    im=warp(half,1.5) if f==0 else warp(big,3) if f==1 else cv2.addWeighted(warp(half,1.5),1-f,warp(big,3),f,0)
    return im,(x,y,k)
# ---- Daniel's framings on the 1672x941 picture: centre x, centre y, zoom
CAM={'wide':(836,470,1.0),'medium':(740,415,1.3),'close':(690,330,1.75),'left':(905,455,1.12)}
def dan(cx,cy,z):
    w,h=DW/z,DW/z*9/16
    if h>DH:h=DH;w=h*16/9
    x=min(max(cx-w/2,0),DW-w);y=min(max(cy-h/2,0),DH-h);k=WD/w
    return cv2.warpAffine(D,np.float32([[k,0,-x*k],[0,k,-y*k]]),(WD,HT),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
R=150;F=D[40:560,430:950];FACE=cv2.resize(F,(R*2,R*2),interpolation=cv2.INTER_AREA)
def ring():
    s=4;n=(R+10)*2;m=Image.new('RGBA',(n*s,n*s));d=ImageDraw.Draw(m);d.ellipse([0,0,n*s-1,n*s-1],fill=NAVY+(255,));d.ellipse([4*s,4*s,n*s-4*s,n*s-4*s],fill=GOLD+(255,));im=m.resize((n,n),Image.LANCZOS)
    k=Image.new('L',(R*8,R*8));ImageDraw.Draw(k).ellipse([0,0,R*8-1,R*8-1],fill=255);im.paste(Image.fromarray(FACE),(10,10),k.resize((R*2,R*2),Image.LANCZOS));return np.array(im)
RING=ring()
def put(fr,im,x,y,a=1.0):
    x,y=int(round(x)),int(round(y));h,w=im.shape[:2];x0,y0=max(x,0),max(y,0);x1,y1=min(x+w,WD),min(y+h,HT)
    if x1<=x0 or y1<=y0 or a<=0:return
    s=im[y0-y:y1-y,x0-x:x1-x];al=(s[:,:,3:].astype(np.float32)/255*a);r=fr[y0:y1,x0:x1];r[:]=(r*(1-al)+s[:,:,:3]*al).astype(np.uint8)
def card(w,h,fill=NAVY+(238,),rad=22,edge=None):
    im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im);d.rounded_rectangle([0,0,w-1,h-1],rad,fill=fill)
    if edge:d.rounded_rectangle([0,0,11,h-1],6,fill=edge+(255,))
    return im,ImageDraw.Draw(im)
A=lambda im:np.array(im)
def wrap(d,t,f,w):
    out=[''];
    for x in t.split():
        if d.textlength((out[-1]+' '+x).strip(),font=f)<=w:out[-1]=(out[-1]+' '+x).strip()
        else:out.append(x)
    return out
@functools.lru_cache(None)
def keycard(t):
    f=font(58,800);ls=t.split('|');d0=ImageDraw.Draw(Image.new('L',(9,9)));w=int(max(d0.textlength(l,font=f) for l in ls))+110;h=len(ls)*72+58;im,d=card(w,h,edge=GOLD)
    for i,l in enumerate(ls):d.text((60,26+i*72),l,font=f,fill=WHITE if i==0 else (240,214,150))
    return A(im)
@functools.lru_cache(None)
def sub(t):
    f=font(34,600);d0=ImageDraw.Draw(Image.new('L',(9,9)));ls=wrap(d0,t,f,1080);w=int(max(d0.textlength(l,font=f) for l in ls))+48;h=len(ls)*44+22;im,d=card(w,h,(8,14,28,205),12)
    for i,l in enumerate(ls):d.text(((w-d.textlength(l,font=f))/2,9+i*44),l,font=f,fill=WHITE)
    return A(im)
def tag():
    im,d=card(690,46,(179,38,30,235),10);d.text((18,8),'DRAFT  Daniel’s film and voice go here',font=font(25,700),fill=WHITE);return A(im)
TAG=tag()
def tag2():
    im,d=card(690,46,(11,110,79,235),10);d.text((18,8),'Real WSM Pro screens, invented records',font=font(25,700),fill=WHITE);return A(im)
TAG2=tag2()
# ---- graphics on the right, drawn once for each cue; `was` keeps earlier parts visible
PW,PX,PY=760,1100,150
def dots(step):
    im,d=card(PW,560);d.text((44,34),'20 people asked',font=font(46,800),fill=WHITE);col=[MINT]*3+[GREY]*3+([(236,180,70)]*8+[(232,92,82)]*6 if step else [(60,76,110)]*14)
    for i in range(20):
        x,y=78+(i%10)*67,142+(i//10)*74;d.ellipse([x-24,y-24,x+24,y+24],fill=col[i]+(255,))
    rows=[(MINT,'3','bought'),(GREY,'3','said no')]+([((236,180,70),'8','waited a whole day'),((232,92,82),'6','were never answered')] if step else [])
    for i,(c,n,t) in enumerate(rows):
        y=285+i*64;d.text((54,y),n,font=font(48,800),fill=c);d.text((112,y+7),t,font=font(38,600),fill=WHITE)
    return A(im)
def rule(n):
    im,d=card(PW,560);d.text((44,34),'Every enquiry needs',font=font(46,800),fill=WHITE)
    for i,(h,s) in enumerate([('An owner','One person who will answer'),('A stage','Asking, comparing or ready'),('A date','A day and a time')]):
        y=132+i*138;on=i<n;d.ellipse([44,y,120,y+76],fill=(GOLD if on else (44,60,94))+(255,));f=font(44,800);d.text((82-d.textlength(str(i+1),font=f)/2,y+10),str(i+1),font=f,fill=NAVY if on else GREY)
        if on:d.text((150,y-8),h,font=font(48,800),fill=(240,214,150));d.text((150,y+48),s,font=font(33,500),fill=WHITE)
    return A(im)
def seven():
    im,d=card(PW,560);d.text((44,18),'nearly',font=font(44,600),fill=WHITE);d.text((40,52),'7×',font=font(210,800),fill=(240,214,150));f=font(38,700)
    for i,l in enumerate(['as likely to have a real conversation','when you try within one hour,','not one hour later']):d.text((44,308+i*50),l,font=f,fill=WHITE)
    for i,l in enumerate(['Online enquiries, United States. Harvard Business Review,','March 2011. Oldroyd, McElheran and Elkington.']):d.text((44,478+i*32),l,font=font(24,500),fill=(190,200,220))
    return A(im)
def todo(n):
    im,d=card(PW,560,edge=EM);d.text((52,34),'Do this today',font=font(50,800),fill=(240,214,150))
    for i,t in enumerate(['Write down your last ten enquiries','Beside each one: who answered, how quickly, and the next step with its date','Count the empty spaces']):
        if i>=n:break
        y=[136,246,436][i];d.rounded_rectangle([52,y,96,y+44],9,outline=GOLD+(255,),width=5)
        for j,l in enumerate(wrap(d,t,font(40,700),590)):d.text((124,y-3+j*52),l,font=font(40,700),fill=WHITE)
    return A(im)
def name():
    im,d=card(640,138,edge=GOLD);d.text((48,20),'Daniel Morgan',font=font(52,800),fill=WHITE);d.text((50,84),'WSM Pro Academy instructor',font=font(31,600),fill=(240,214,150));return A(im)
G={'dots0':dots(0),'dots1':dots(1),'rule1':rule(1),'rule2':rule(2),'rule3':rule(3),'seven':seven(),'todo1':todo(1),'todo2':todo(2),'todo3':todo(3),'name':name()}
fam=lambda g:g and g.rstrip('0123456789')
def cursor():
    s=4;im=Image.new('RGBA',(60*s,80*s));d=ImageDraw.Draw(im);p=[(4,4),(4,56),(17,45),(26,66),(37,61),(28,41),(46,40)];d.polygon([(a*s,b*s) for a,b in p],fill=WHITE+(255,));d.line([(a*s,b*s) for a,b in p+[p[0]]],fill=(10,19,38,255),width=4*s,joint='curve');return np.array(im.resize((60,80),Image.LANCZOS))
CUR=cursor()
box=lambda n:BX[n.split('.')[0]][n.split('.')[1]]
def lerp(a,b,x):return tuple(p+(q-p)*x for p,q in zip(a,b))
def frame(t):
    i=max(k for k,c in enumerate(CUES) if c['t']<=t+1e-6);c=CUES[i];p=CUES[i-1] if i else None;u=t-c['t']
    same=p and p['m']==c['m']
    if c['m']=='A':
        z0=CAM[p['cam']] if same else CAM[c['cam']];x=ease(u/1.5);cm=lerp(z0,CAM[c['cam']],x);drift=1+.012*min(u/8,1);fr=dan(cm[0],cm[1],cm[2]*drift)
        g=c.get('g')
        if g:
            new=not(same and fam(p.get('g'))==fam(g));a=ease(u/.5);end=ease((c['d']-u)/.35) if not(i+1<len(CUES) and fam(CUES[i+1].get('g'))==fam(g)) else 1;px,py=(110,760) if g=='name' else (PX,PY)
            if not new:put(fr,G[p['g']],px,py,1)
            put(fr,G[g],px+(0 if not new else 40*(1-a)),py,a*end)
        put(fr,TAG,60,40)
    else:
        prev=p['cam'] if same else (640,360,1.0);cm=lerp(prev,c['cam'],ease(u/1.4));clk=c.get('click');src=c['s']
        if c.get('pre') and u<clk:src=c['pre']
        fr,(vx,vy,k)=view(S[src],S2[src],*cm);to=lambda X,Y:((X-vx)*k,(Y-vy)*k)
        if c.get('pre') and clk<=u<clk+.3:
            o,_=view(S[c['pre']],S2[c['pre']],*cm);fr=cv2.addWeighted(o,1-ease((u-clk)/.3),fr,ease((u-clk)/.3),0)
        elif same and p['s']!=c['s'] and not c.get('pre') and u<.4:
            o,_=view(S[p['s']],S2[p['s']],*cm);fr=cv2.addWeighted(o,1-ease(u/.4),fr,ease(u/.4),0)
        if c.get('box'):
            b=box(c['box']);again=same and p.get('box')==c['box'];a=1 if again else ease((u-.9)/.4);x0,y0=to(b['x']-5,b['y']-5);x1,y1=to(b['x']+b['width']+5,b['y']+b['height']+5)
            if a>0:
                o=fr.copy();cv2.rectangle(o,(int(x0),int(y0)),(int(x1),int(y1)),GOLD,7,cv2.LINE_AA);m=np.full(fr.shape[:2],.72,np.float32) if 0 else None;cv2.addWeighted(o,a,fr,1-a,0,fr)
        if c.get('cur'):
            b=box(c['cur']);goal=(b['x']+b['width']*.6,b['y']+b['height']*.6);came=same and p.get('cur');st=(lambda q:(q['x']+q['width']*.6,q['y']+q['height']*.6))(box(p['cur'])) if came else (goal[0]+190,goal[1]+130);X,Y=to(*lerp(st,goal,ease((u-(0 if came else .8))/.9 if not(clk and clk<.8) else 1)));X-=4;Y-=4
            if clk and 0<=u-clk<.45:cv2.circle(fr,(int(X),int(Y)),int(18+90*(u-clk)),GOLD,6,cv2.LINE_AA)
            put(fr,CUR,X,Y)
        # The round window: bottom right, or bottom left when it would cover what is shown.
        side=lambda q:1.0 if q.get('circle')=='left' else 0.0
        s=side(c) if not same else side(p)+(side(c)-side(p))*ease(u/.8);rx=lerp((WD-2*R-60,),(430*0+60,),s)[0];grow=ease(u/.7) if not same else 1
        im=RING if grow==1 else cv2.resize(RING,None,fx=max(.05,grow),fy=max(.05,grow),interpolation=cv2.INTER_AREA);put(fr,im,rx+(R+10)*(1-grow),HT-2*R-60+(R+10)*(1-grow))
        put(fr,TAG2,WD-750,14)
    if c.get('key'):
        a=ease((u-1.2)/.45)*ease((c['d']-u)/.35);im=keycard(c['key']);sc=.94+.06*ease((u-1.2)/.7)
        if a>0:
            if sc<.999:im=cv2.resize(im,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA)
            put(fr,im,(WD-im.shape[1])/2,(760 if c['m']=='A' else 885)-im.shape[0]/2,a)
    # Subtitles: one sentence at a time.
    ss=[x.strip() for x in c['say'].replace('? ','?|').replace('. ','.|').split('|')];n=[len(x.split()) for x in ss];q=u/c['d']*sum(n);acc=0
    for x,w in zip(ss,n):
        acc+=w
        if q<acc or x is ss[-1]:break
    im=sub(x);put(fr,im,(WD-im.shape[1])/2,HT-46-im.shape[0])
    if same is not True and p and u<.5:
        o=frame.last
        if o is not None:fr=cv2.addWeighted(o,1-ease(u/.5),fr,ease(u/.5),0)
    else:frame.last=fr
    return fr
frame.last=None
if __name__=='__main__':
    if sys.argv[1]=='stills':
        for n,t in enumerate(map(float,sys.argv[2:])):cv2.imwrite(f'st{n:02d}.jpg',cv2.cvtColor(cv2.resize(frame(t),(960,540),interpolation=cv2.INTER_AREA),cv2.COLOR_RGB2BGR))
    else:
        out=sys.argv[1];a,b=(float(sys.argv[2]),float(sys.argv[3])) if len(sys.argv)>3 else (0,TOTAL)
        ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',out],stdin=subprocess.PIPE)
        for n in range(int(a*FPS),int(b*FPS)):ff.stdin.write(frame(n/FPS).tobytes())
        ff.stdin.close();ff.wait()
