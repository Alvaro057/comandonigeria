from temas import *
import re
# ── Instrumentos de fiesta ──
def ks(n,d=1.6,v=1,br=.5,decay=.996):   # cuerda pulsada
    f=hz(n); p=int(round(SR/f-.5*(1-br*.8))); x=rng.uniform(-1,1,p); x=lp(np.tile(x,3),2200+6000*br)[p:2*p]; N_=int(d*SR); y=np.zeros(N_+p); y[:p]=x
    # retardo realimentado por bloques de un periodo
    for i in range(p,N_,p): a=y[i-p:i]; b=np.roll(a,1); y[i:i+p]=(decay*(a*(.5+br*.4)+b*(.5-br*.4)))[:len(y[i:i+p])]
    t=np.arange(N_)/SR; return y[:N_]*v*np.minimum(1,(N_-np.arange(N_))/900)*.8
def strum(ns,d,v=1,up=False,br=.5):
    ns=sorted(ns,key=hz,reverse=up); o=np.zeros((int((d+.4)*SR),2))
    for i,n in enumerate(ns): y=ks(n,d+.25,v,br); k=int(i*.011*SR); y=y*np.minimum(1,np.maximum(0,(d-T(d+.25)[:len(y)])/.06)); o[k:k+len(y),0]+=y*(1-.1*i); o[k:k+len(y),1]+=y*(.7+.1*i)
    return o*.5
def brass(n,d,v=1):
    f=hz(n); e=adsr(d,.035,.3,.8,.1); t=np.arange(len(e))/SR; y=sum(saw(f*2**(c/1200)*np.ones(1)[0],t,rng.random()) for c in(-6,0,7)); b=lp(y,900); h=lp(y,3300); w=np.minimum(1,t/.07)*(.55+.45*np.exp(-t*3)); return (b*(1-w)+h*w)*e*v*.24
def corn(n,d,v=1):   # corneta
    f=hz(n); e=adsr(d,.06,.8,.85,.2); t=np.arange(len(e))/SR; p=np.cumsum(f*(1+.006*np.sin(PI2*5*t)*np.minimum(1,t*1.5)))/SR; b=np.minimum(1,t/.12); return sum(np.sin(PI2*k*p)*(b**(k*.35))/k**.95 for k in range(1,11))*e*v*.2
def flut(n,d,v=1):
    f=hz(n); e=adsr(d,.05,1,.9,.12); t=np.arange(len(e))/SR; p=np.cumsum(f*(1+.007*np.sin(PI2*5.2*t)*np.minimum(1,t*2)))/SR; return (np.sin(PI2*p)+.22*np.sin(PI2*2*p)+.07*np.sin(PI2*3*p)+bp(rng.standard_normal(len(t)),f*.9,min(9000,f*2.4),1)*.16)*e*v*.42
def silb(n,d,v=1):   # silbido
    f=hz(n); e=adsr(d,.03,1,.9,.08); t=np.arange(len(e))/SR; p=np.cumsum(f*(1-.03*np.exp(-t*45)+.006*np.sin(PI2*6*t)*np.minimum(1,t*3)))/SR; return (np.sin(PI2*p)+bp(rng.standard_normal(len(t)),f*.95,f*1.1,1)*.12)*e*v*.42
def ther(n,d,v=1,fr=None):
    f=hz(n); e=adsr(d,.08,1,.95,.25); t=np.arange(len(e))/SR; g=f if fr is None else f*(hz(fr)/f)**np.exp(-t*13); p=np.cumsum(g*(1+.014*np.sin(PI2*5.8*t)*np.minimum(1,t*3)))/SR; return (np.sin(PI2*p)+.3*np.sin(PI2*2*p)+.1*np.sin(PI2*3*p))*e*v*.38
def clav(n,d=.9,v=1): f=hz(n); t=T(d); return lp(saw(f,t)+.6*saw(f*2.002,t,.2),5200)*np.exp(-t*6)*v*.26*np.minimum(1,t*2500)
def stee(n,v=1): f=hz(n); t=T(1.3); return (np.sin(PI2*f*t+.7*np.sin(PI2*f*2*t)*np.exp(-t*7))*np.exp(-t*4)+.4*np.sin(PI2*f*2.01*t)*np.exp(-t*5)+.16*np.sin(PI2*f*3.02*t)*np.exp(-t*9))*(1+.12*np.sin(PI2*7*t))*v*.48*np.minimum(1,t*700)
def glo(n,v=1): f=hz(n); t=T(2); return (np.sin(PI2*f*t)*np.exp(-t*2.8)+.4*np.sin(PI2*f*2.76*t)*np.exp(-t*7)+.18*np.sin(PI2*f*5.4*t)*np.exp(-t*15))*v*.42*np.minimum(1,t*1500)
def orga(ns,d,v=1): 
    e=adsr(d,.02,1,1,.1); t=np.arange(len(e))/SR; y=sum(sum(a*np.sin(PI2*hz(n)*h*t) for h,a in((1,1),(2,.6),(3,.35),(4,.25),(.5,.5))) for n in ns); w=.2*np.sin(PI2*6.3*t); return np.stack([y*(1-w),y*(1+w)],1)*e[:,None]*v*.07
def choir(ns,d,v=1):
    e=adsr(d,.7,3,.9,1.3); t=np.arange(len(e))/SR; o=np.zeros((len(e),2))
    for n in ns:
        for k in range(4): y=saw(hz(n)*2**((rng.random()*18-9)/1200),t,rng.random()); o[:,k%2]+=y*(1+.0*k)
    return (bp(o,500,900,1)*1.2+bp(o,1000,1300,1)*.6+lp(o,420)*.7)*e[:,None]*v*.09
def pizz(n,d=.4,v=1): f=hz(n); t=T(.5); return (np.sin(PI2*f*t)+.5*np.sin(PI2*2*f*t)*np.exp(-t*9)+.25*np.sin(PI2*3*f*t)*np.exp(-t*16))*np.exp(-t*9)*v*.7*np.minimum(1,t*900)
def sleigh(v=1): t=T(.2); y=sum(np.sin(PI2*f*t+rng.random()*6) for f in(5210,6130,7050,8240,9400)); return (y*.12+hp(rng.standard_normal(len(t)),6500)*.35)*np.exp(-t*24)*v*.55*np.minimum(1,t*300)
def cast(v=1): t=T(.05); return (np.sin(PI2*2350*t)+.6*np.sin(PI2*3600*t)+rng.standard_normal(len(t))*.2)*np.exp(-t*140)*v*.6
def ago(f,v=1): t=T(.28); return (np.sin(PI2*f*t)+.6*np.sin(PI2*f*2.71*t))*np.exp(-t*17)*v*.42
def surdo(f=62,v=1): t=T(.6); g=f*(1+.5*np.exp(-t*30)); return np.sin(PI2*np.cumsum(g)/SR)*np.exp(-t*6)*v*.95
def bird(v=1): 
    o=np.zeros(int(.7*SR))
    for k in range(rng.integers(2,5)): t=T(.09); f=3000+1500*rng.random(); y=np.sin(PI2*(f*t+900*np.sin(t*40)*t))*np.sin(np.pi*t/.09); i=int(k*.13*SR); o[i:i+len(t)]+=y
    return o*v*.22
# ── Acordes y melodías escritas ──
Q={'':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'M7':(0,4,7,11),'m9':(0,3,7,10,14),'dim':(0,3,6)}
def ch(name,low=55):
    k=re.match(r'([A-G]b?)(.*)',name); r=N[k[1]]; o=[]
    for i in Q[k[2]]: x=(r+i)%12; x+=12*int(np.ceil((low-x)/12)); o.append(x)
    b=36+r; b=b-12 if b>45 else b; return sorted(o),b
def mel(txt):
    o=[]; b=0
    for bar in txt.split('|'):
        s=0
        for tok in bar.split(): n,d=tok.split(':'); d=int(d); (n!='-') and o.append((b*16+s,n,d*.92,1 if s==0 else .9 if s%4==0 else .78)); s+=d
        assert s==16,(bar,s); b+=1
    return o
def cancion(bpm,cs,ml,secs,lead_,comp,bajo,perc,sends,sw=0,ir=None,target=-17.3,alt=None,tone=(1.15,1.15,.8),duckd=.3,gan={}):
    cs=cs.split(); ml=mel(ml); nb=len(cs); B=nb*len(secs); m=Mix(bpm,B); ks_=[]
    for si,sec in enumerate(secs):
        for i in range(nb):
            b=si*nb+i; c,r=ch(cs[i]); nx=ch(cs[(i+1)%nb])[1]; comp(m,b,c,sec,i); 
            if 'b' in sec: bajo(m,b,r,nx,sec,i)
            perc(m,b,sec,i,ks_)
        if 'm' in sec: lead_(m,si*nb,ml,sec)
        if 'c' in sec: (alt or contra)(m,si*nb,[ch(x)[0] for x in cs])
    G={'comp':1.9,'per':1.6,'alt':1.6,'mel':.82,'cl':1.4,**gan}
    for k in m.b: m.b[k]*=G.get(k,1)
    return master(m,eq(mix(m,ks_,sends,('pad','comp'),duckd,.17,ir=ir,ech=60/bpm*.75),*tone),target)
def contra(m,b0,cc):
    for i,c in enumerate(cc):
        for s,k in ((0,0),(4,2),(8,1),(12,2)): m.add('alt',glo(c[k%len(c)]+24,.7),m.at(b0+i,s),.55,.3)
SEN={'mel':(.24,.16),'alt':(.4,.25),'comp':(.14,0),'pad':(.35,0),'cl':(.16,0),'per':(.08,0),'fx':(.3,0)}
def L(fn,g=.7,pan=-.08,bus='mel',up=0): return lambda m,b0,ml,sec: line(m,bus,lambda n,d,v:fn(hz_n(n,up),d,v),b0,ml,g,pan)

def navidad():
    def lead_(m,b0,ml,sec):
        line(m,'mel',lambda n,d,v:glo(n,v),b0,ml,.72,-.1,.2); line(m,'mel',lambda n,d,v:bell(hz_n(n,12),1.4,v),b0,ml,.12,.3,.2)
        if 'f' in sec: line(m,'mel',lambda n,d,v:flut(hz_n(n,-12),d,v),b0,ml,.4,.2,.2)
    def comp(m,b,c,sec,i):
        for s in (4,12): m.add('comp',strum(c,.22,.8,br=.35),m.at(b,s),.5,.2)
        m.add('pad',pad(c,m.bar*.98,1500,.25,.7),m.at(b),.75)
        if 'f' in sec: [m.add('comp',ep(x,m.bar*.2,.6),m.at(b,s)+k*.005,.2) for s in(0,6,10) for k,x in enumerate(c)]
    def bajo(m,b,r,nx,sec,i): [m.add('low',pizz(x+12,.5,v),m.at(b,s),.85) for s,x,v in((0,r,1),(8,r+7-12*(r>43),.8),(14,nx,.55))]
    def perc(m,b,sec,i,k):
        drum(m,'per',sleigh,b,1,[(s,1 if s%8==4 else .6 if s%4==0 else .42) for s in range(0,16,2)],.6,.25,.2)
        if 'd' in sec: [ (k.append(m.at(b,s)),m.add('kick',kick(.7,55,90,.25),m.at(b,s),.7)) for s in(0,8)]; drum(m,'cl',snap,b,1,[4,12],.8); drum(m,'per',hat,b,1,[(3,.4),(7,.4),(11,.4),(15,.5)],.3,-.3,.2)
    return cancion(112,'Bb Gm Eb F Bb Dm Eb F Eb Ebm Bb Gm Cm F Bb F','F5:4 D5:2 F5:2 Bb5:4 F5:4|G5:4 D5:2 G5:2 Bb5:6 A5:2|G5:4 Eb5:2 G5:2 Bb5:4 G5:4|F5:3 G5:1 A5:4 F5:8|D5:4 F5:2 D5:2 Bb5:4 F5:4|A5:4 F5:2 A5:2 D6:6 C6:2|Bb5:3 A5:1 G5:4 Eb5:4 G5:4|F5:4 A5:4 C6:8|G5:6 F5:2 Eb5:4 G5:4|Gb5:6 F5:2 Eb5:4 Gb5:4|F5:6 Bb5:2 D6:4 Bb5:4|D6:3 C6:1 Bb5:4 G5:8|Eb5:4 G5:2 C6:2 Bb5:4 G5:4|A5:3 G5:1 F5:4 C6:4 A5:4|Bb5:6 F5:2 D5:4 F5:4|A5:4 F5:4 C5:2 D5:2 Eb5:2 E5:2',['mb','mbdf'],lead_,comp,bajo,perc,SEN,tone=(1.3,1.2,.7),gan={'comp':1.25})
def valentin():
    def comp(m,b,c,sec,i):
        for s,d,v in((0,7,.75),(8,3,.5),(11,5,.55)): [m.add('comp',ep(x,d*m.bar/16,v),m.at(b,s)+k*.012,.3,(k-1.5)*.15) for k,x in enumerate(c)]
        m.add('pad',pad(c,m.bar*.98,1100,.6,1),m.at(b),.7)
    def bajo(m,b,r,nx,sec,i): m.add('low',logd(r+12,m.bar*.42,.9),m.at(b),.55); m.add('low',logd(r+12,m.bar*.18,.7),m.at(b,10),.5); m.add('low',logd(nx+12,m.bar*.1,.55),m.at(b,14),.45)
    def perc(m,b,sec,i,k): drum(m,'cl',snap,b,1,[4,12],.95); drum(m,'per',shk,b,1,[(s,.7 if s%4==2 else .4) for s in range(0,16,2)],.4,.3); [(k.append(m.at(b,s)),m.add('kick',kick(.7,50,80,.3),m.at(b,s),.7)) for s in(0,7,10)]
    return cancion(78,'EbM7 Dm7 Gm9 Cm9 EbM7 F BbM7 D7','-:2 G5:2 Bb5:6 A5:2 G5:4|F5:6 D5:2 F5:8|-:2 D5:2 G5:4 A5:2 Bb5:6|G5:6 Eb5:2 D5:4 C5:4|-:2 G5:2 Bb5:4 D6:4 C6:4|A5:6 G5:2 F5:4 C5:4|D5:8 F5:4 A5:4|Gb5:6 A5:2 D5:8',['mb','mbcd'],L(flut,.75),comp,bajo,perc,{**SEN,'mel':(.34,.3)},tone=(1.4,1.7,.8),gan={'comp':.95})
def carnaval():
    def lead_(m,b0,ml,sec):
        line(m,'mel',brass,b0,ml,.95,-.1); line(m,'mel',lambda n,d,v:brass(hz_n(n,-12),d,v),b0,ml,.6,.2)
        if 'f' in sec: line(m,'mel',lambda n,d,v:silb(hz_n(n,12),d,v),b0,ml,.2,.35)
    def comp(m,b,c,sec,i): [m.add('comp',strum(c,.13,v,k%2,.75),m.at(b,s),.62,.25) for k,(s,v) in enumerate(((0,1),(3,.7),(4,.8),(6,.9),(9,.8),(11,.7),(12,.8),(14,.9)))]
    def bajo(m,b,r,nx,sec,i): [m.add('low',logd(x+12,m.bar/16*d,v),m.at(b,s),.5) for s,x,d,v in((0,r,3,1),(3,r+7-12*(r>43),1,.6),(4,r+7-12*(r>43),3,.9),(8,r,3,1),(11,r+7-12*(r>43),1,.6),(12,nx,3,.85))]
    def perc(m,b,sec,i,k):
        drum(m,'low2',lambda v:surdo(58,v),b,1,[(4,1),(12,1)],.75); drum(m,'low2',lambda v:surdo(78,v),b,1,[(0,.6),(8,.6),(15,.4)],.6); drum(m,'per',shk,b,1,[(s,1 if s%4 in(0,3) else .55) for s in range(16)],.5,.35)
        drum(m,'per',rim,b,1,[(s,.8) for s in((0,2,5,7,9,12,14) if b%2==0 else (1,3,5,8,10,13,15))],.3,-.4)
        if 'd' in sec: [m.add('per',ago(f,v),m.at(b,s),.5,.45) for s,f,v in((0,910,1),(3,680,.8),(6,680,.8),(8,910,1),(11,910,.7),(14,680,.8))]; drum(m,'cl',snare,b,1,[(s,.75 if s%4==3 else .3) for s in range(16)],.32); k.extend([m.at(b,4),m.at(b,12)])
        if i==7: drum(m,'per',lambda v:silb('G6',.07,v),b,1,[(8,1),(10,.8),(11,.8),(12,1)],.4)
    return cancion(128,'Bb G7 Cm F7 Bb Bb7 Eb F7','F4:2 Bb4:2 D5:2 F5:4 D5:2 F5:4|G5:3 F5:3 D5:2 B4:4 D5:4|Eb5:2 D5:2 C5:2 G4:4 C5:2 Eb5:4|F5:3 Eb5:3 C5:2 A4:8|Bb4:2 D5:2 F5:2 Bb5:4 F5:2 D5:4|Ab5:3 F5:3 D5:2 Bb4:4 D5:4|G5:2 F5:2 Eb5:2 Bb5:4 G5:2 Eb5:4|A5:3 G5:3 F5:2 Eb5:2 C5:2 A4:4',['mb','mbdf','bdc','mbdf'],lead_,comp,bajo,perc,SEN,tone=(1.1,1.2,.55))
def semanasanta():
    def lead_(m,b0,ml,sec):
        line(m,'mel',corn,b0,ml,.8,-.1)
        if 'f' in sec: line(m,'mel',lambda n,d,v:corn(hz_n(n,-12),d,v),b0,ml,.5,.25)
    def comp(m,b,c,sec,i): m.add('pad',choir(c+[c[0]+12],m.bar*.99,.9),m.at(b),1.); m.add('comp',orga([c[0]-12,c[1],c[2]],m.bar*.96,.5),m.at(b),.55)
    def bajo(m,b,r,nx,sec,i): m.add('low',bas(r+12,m.bar*.46,.6,260),m.at(b),.5); m.add('low',bas(r+12,m.bar*.4,.5,260),m.at(b,8),.45)
    def perc(m,b,sec,i,k):
        drum(m,'low2',lambda v:surdo(48,v),b,1,[(0,1),(8,.75)],.95); drum(m,'cl',snare,b,1,[(0,.7),(4,.45),(6,.35),(7,.35),(8,.7),(12,.45),(13,.3),(14,.4),(15,.45)],.3,.1,0,.008)
        if i in(3,7): [m.add('cl',snare(.16+.02*q),m.at(b,8)+q*m.bar/64,.45,.1) for q in range(32)]
    return cancion(66,'Gm Cm D Gm Eb Cm D D','G4:6 A4:2 Bb4:8|C5:6 Bb4:2 Eb5:8|D5:4 C5:2 Bb4:2 A4:4 Gb4:4|G4:12 D5:4|Eb5:6 D5:2 G5:8|Eb5:4 D5:2 C5:2 Bb4:4 C5:4|A4:4 Bb4:2 C5:2 D5:8|Gb4:6 G4:2 A4:8',['mb','mbf'],lead_,comp,bajo,perc,{**SEN,'mel':(.5,.12),'pad':(.5,0),'cl':(.35,0),'low2':(.2,0)},ir=IRL,target=-18.3,tone=(1.1,1.3,.8))
def sanjuan():
    def comp(m,b,c,sec,i):
        for q,s in enumerate(range(0,16,2)): m.add('comp',ks(sorted(c+[c[0]+12])[(q*3)%4],.7,.9 if s%4==0 else .65,.4),m.at(b,s),.42,.3 if q%2 else -.3)
        m.add('pad',pad(c,m.bar*.98,1000,.5,1),m.at(b),.65)
    def bajo(m,b,r,nx,sec,i): [m.add('low',logd(x+12,m.bar/16*d,v),m.at(b,s),.58) for s,x,d,v in((0,r,5,1),(6,r,2,.7),(10,r,3,.8),(14,nx,2,.6))]
    def perc(m,b,sec,i,k):
        for f,p,l in((165,-.3,((0,1),(6,.8),(8,.7),(14,.8))),(235,.35,((3,.8),(4,.6),(10,.8),(11,.6),(12,.8))),(110,0,((0,.9),(8,.7)))): drum(m,'per',lambda v,f=f:conga(f,v),b,1,l,.6,p)
        drum(m,'per',shk,b,1,[(s,.9 if s%4==2 else .45) for s in range(16)],.42,.2)
        if 'd' in sec: [(k.append(m.at(b,s)),m.add('kick',kick(.85),m.at(b,s),.72)) for s in(0,4,8,12)]; drum(m,'cl',clap,b,1,[(4,.7),(12,.8)],.55)
        if b%4==1: t=T(1.4); m.add('fx',lp(hp(rng.standard_normal(len(t))*(rng.random(len(t))>.9985)*9,900),6000)+0,m.at(b),.5,.3)
    return cancion(118,'Gm F Eb F Gm F Cm D','G5:3 A5:3 Bb5:4 A5:2 G5:4|F5:3 G5:3 A5:4 C6:6|Bb5:3 A5:3 G5:4 Eb5:6|F5:3 G5:3 A5:4 F5:6|D6:3 C6:3 Bb5:4 A5:2 Bb5:4|C6:3 A5:3 F5:4 A5:6|G5:3 Bb5:3 C6:4 Eb6:6|D6:3 C6:3 A5:4 Gb5:6',['b','mb','mbd','bdc','mbd'][1:],L(flut,.72,-.1),comp,bajo,perc,{**SEN,'mel':(.34,.26)},tone=(1.2,1.5,.7),gan={'per':1})
def hispanidad():
    def lead_(m,b0,ml,sec):
        line(m,'mel',corn,b0,ml,.95,-.12)
        if 'f' in sec: line(m,'mel',lambda n,d,v:corn(hz_n(n,-12),d,v),b0,ml,.55,.25)
    def comp(m,b,c,sec,i):
        c2=[c[0]-12]+c; [m.add('comp',strum(c2,d*m.bar/16,v,u,.8),m.at(b,s),.68,.2) for s,d,v,u in((0,1.6,1,0),(2,.8,.55,1),(3,.8,.6,0),(4,1.8,.9,1),(6,1.8,.7,0),(8,1.6,1,0),(10,.8,.55,1),(11,.8,.6,0),(12,1.8,.9,1),(14,1.8,.75,0))]
    def bajo(m,b,r,nx,sec,i): [m.add('low',pizz(x+12,.5,v),m.at(b,s),.95) for s,x,v in((0,r,1),(4,r+7-12*(r>43),.75),(8,r,.95),(12,r+7-12*(r>43),.75))]
    def perc(m,b,sec,i,k):
        drum(m,'per',cast,b,1,[(0,.9),(2,.5),(3,.5),(4,.8),(8,.9),(10,.5),(11,.5),(12,.8),(14,.6)],.5,.35)
        if 'd' in sec: drum(m,'cl',clap,b,1,[(2,.6),(6,.7),(10,.6),(12,.5),(14,.7)],.42,-.3); drum(m,'cl',snare,b,1,[(4,.6),(12,.7),(14,.3),(15,.3)],.4); [(k.append(m.at(b,s)),m.add('kick',kick(.8,56,90,.25),m.at(b,s),.7)) for s in(0,8)]
    def gt(m,b0,cc):
        for i,c in enumerate(cc): q=sorted(c+[c[0]+12]); [m.add('alt',ks(q[[0,2,3,2,1,2,3,1][s//2]]+12,.6,.8,.7),m.at(b0+i,s),.6,-.25) for s in range(0,16,2)]
    return cancion(120,'Gm F Eb D Gm Cm D D','D5:2 D5:1 D5:1 D5:4 Eb5:2 D5:2 C5:4|C5:2 C5:1 C5:1 C5:4 D5:2 C5:2 Bb4:4|Bb4:2 Bb4:1 Bb4:1 Bb4:4 C5:2 Bb4:2 A4:4|D5:3 Eb5:1 D5:2 C5:2 A4:4 Gb4:4|G4:2 A4:2 Bb4:4 D5:4 G5:4|G5:3 F5:1 Eb5:4 C5:4 Eb5:4|D5:2 Eb5:2 Gb5:4 A5:4 Gb5:4|D5:4 C5:2 Bb4:2 A4:8',['mb','mbdf','bdc','mbdf'],lead_,comp,bajo,perc,{**SEN,'mel':(.32,.14)},alt=gt,tone=(1.3,1.1,.7))
def halloween():
    def lead_(m,b0,ml,sec):
        pr=None
        for st,n,d,v in ml: m.add('mel',ther(n,d*m.bar/16,v,pr),m.at(b0,0)+st*m.bar/16,.72,-.1); pr=n
        if 'f' in sec: line(m,'mel',lambda n,d,v:glo(hz_n(n,12),v),b0,ml,.22,.35)
    def comp(m,b,c,sec,i):
        q=sorted(c+[c[0]+12]); [m.add('comp',clav(q[[0,2,1,3,2,1,3,2][s//2]],.6,.9 if s%8==0 else .6),m.at(b,s),.62,.25 if s%4 else -.25) for s in range(0,16,2)]
        m.add('pad',orga([c[0]-12]+c,m.bar*.95,.55),m.at(b),.6)
    def bajo(m,b,r,nx,sec,i): [m.add('low',pizz(x+12,.5,v),m.at(b,s),1.) for s,x,v in((0,r,1),(6,r,.6),(8,r+7-12*(r>43),.85),(12,r+6-12*(r>43),.55),(14,nx-1,.6))]
    def perc(m,b,sec,i,k):
        drum(m,'per',rim,b,1,[(0,.5),(4,.35),(8,.5),(12,.35)],.4,.4); drum(m,'cl',snap,b,1,[4,12],.75)
        if 'd' in sec: [(k.append(m.at(b,s)),m.add('kick',kick(.8,50,100,.3),m.at(b,s),.75)) for s in(0,7,8)]; drum(m,'per',hat,b,1,[(s,.6 if s%4==2 else .35) for s in range(0,16)],.32,-.3,.2)
        if i==3: t=T(m.bar); m.add('fx',bp(rng.standard_normal(len(t)),350,800)*np.sin(np.pi*t/m.bar)**2,m.at(b),.6,-.3)
    return cancion(104,'Gm Gm Eb D Cm Gm A7 D','G5:8 Gb5:4 G5:4|Bb5:8 A5:2 Ab5:2 G5:4|Eb5:6 G5:2 Bb5:4 A5:4|Gb5:8 D5:8|Eb5:8 D5:4 C5:4|D5:6 G5:2 Bb5:8|A5:4 G5:4 E5:4 Db5:4|D5:8 Gb5:4 A5:4',['mb','mbdf','bdc'],lead_,comp,bajo,perc,{**SEN,'mel':(.4,.24),'pad':(.4,0)},ir=IRL,tone=(1.3,1.1,.8))
def primavera():
    def lead_(m,b0,ml,sec):
        line(m,'mel',silb,b0,ml,.62,-.1)
        if 'f' in sec: line(m,'mel',lambda n,d,v:glo(n,v),b0,ml,.42,.3)
    def comp(m,b,c,sec,i): [m.add('comp',strum([x+12 for x in c]+[c[0]],d*m.bar/16,v,u,.55),m.at(b,s),.68,.2) for s,d,v,u in((0,3,1,0),(4,1.8,.7,0),(6,1.8,.8,1),(10,1.8,.75,1),(12,1.8,.85,0),(14,1.8,.7,1))]
    def bajo(m,b,r,nx,sec,i): [m.add('low',pizz(x+12,.5,v),m.at(b,s),.95) for s,x,v in((0,r,1),(6,r,.5),(8,r+7-12*(r>43),.8),(14,nx,.5))]
    def perc(m,b,sec,i,k):
        drum(m,'per',shk,b,1,[(s,.8 if s%4==2 else .4) for s in range(0,16,2)],.45,.3); drum(m,'cl',snap,b,1,[4,12],.7)
        if 'd' in sec: [(k.append(m.at(b,s)),m.add('kick',kick(.7,56,80,.25),m.at(b,s),.7)) for s in(0,8,10)]; drum(m,'cl',clap,b,1,[4,12],.45)
        if b%4==2: m.add('fx',bird(),m.at(b,6),.45,.5); m.add('fx',bird(),m.at(b,13),.3,-.5)
    return cancion(100,'F C Dm Bb F C Bb C','A5:3 G5:1 F5:4 C5:4 F5:4|G5:3 E5:1 C5:4 E5:4 G5:4|A5:3 G5:1 F5:4 D5:4 F5:4|D6:3 C6:1 Bb5:4 F5:8|C6:3 A5:1 F5:4 A5:4 C6:4|Bb5:3 G5:1 E5:4 G5:8|D5:3 F5:1 Bb5:4 A5:4 G5:4|G5:6 A5:2 G5:4 E5:4',['mb','mbdf','bdc'],lead_,comp,bajo,perc,SEN,tone=(1.4,1.3,.7))
def verano():
    def lead_(m,b0,ml,sec):
        line(m,'mel',lambda n,d,v:stee(n,v),b0,ml,.8,-.1)
        if 'f' in sec: line(m,'mel',lambda n,d,v:mar(hz_n(n,-12),v),b0,ml,.5,.25)
    def comp(m,b,c,sec,i): [m.add('comp',strum(c,.12,v,1,.7),m.at(b,s),.72,.25) for s,v in((2,.9),(6,.9),(10,.9),(14,1))]; m.add('pad',pad(c,m.bar*.98,1500,.3,.7),m.at(b),.7)
    def bajo(m,b,r,nx,sec,i): [m.add('low',logd(x+12,m.bar/16*d,v),m.at(b,s),.58) for s,x,d,v in((0,r,3,1),(3,r,2,.7),(6,r+7-12*(r>43),3,.85),(11,r,2,.75),(14,nx,2,.6))]
    def perc(m,b,sec,i,k):
        drum(m,'per',shk,b,1,[(s,.9 if s%4==2 else .45) for s in range(16)],.42,.3)
        if 'd' in sec: [(k.append(m.at(b,s)),m.add('kick',kick(.9),m.at(b,s),.8)) for s in(0,4,8,12)]; drum(m,'cl',snare,b,1,[(3,.7),(6,.8),(11,.7),(14,.8)],.4); drum(m,'cl',rim,b,1,[(3,.8),(6,.8),(11,.8),(14,.8)],.3)
        else: drum(m,'cl',snap,b,1,[4,12],.7)
        if b%8==0: t=T(m.bar*1.6); q=t/t[-1]; m.add('fx',lp(rng.standard_normal((len(t),2)),1800)*(np.sin(np.pi*q)**2)[:,None],m.at(b),.42)
    return cancion(96,'Bb F Gm Eb Bb F Cm F','D5:3 F5:3 Bb5:4 A5:2 F5:4|C5:3 F5:3 A5:4 G5:2 F5:4|D5:3 G5:3 Bb5:4 C6:2 Bb5:4|G5:3 Bb5:3 G5:4 Eb5:6|F5:3 Bb5:3 D6:4 C6:2 Bb5:4|A5:3 C6:3 A5:4 F5:6|Eb5:3 G5:3 C6:4 Bb5:2 G5:4|A5:3 G5:3 F5:4 C5:6',['mb','mbdf','bdc'],lead_,comp,bajo,perc,SEN,tone=(1.3,1.3,.7))
def cumple():
    def lead_(m,b0,ml,sec):
        line(m,'mel',brass,b0,ml,.85,-.15); line(m,'mel',lambda n,d,v:mar(hz_n(n,12),v),b0,ml,.4,.25)
    def comp(m,b,c,sec,i): [m.add('comp',ep(x,m.bar/16*1.4,v),m.at(b,s)+k*.003,.36,(k-1)*.25) for s,v in((0,.9),(3,.7),(6,.8),(10,.8),(12,.6),(14,.7)) for k,x in enumerate(c)]
    def bajo(m,b,r,nx,sec,i): [m.add('low',bas(r+(24 if s%4==2 else 12),m.bar/16*1.5,1 if s%4==0 else .75,650),m.at(b,s),.5) for s in range(0,16,2)]
    def perc(m,b,sec,i,k):
        [(k.append(m.at(b,s)),m.add('kick',kick(.95),m.at(b,s),.82)) for s in(0,4,8,12)]; drum(m,'cl',clap,b,1,[4,12],.75)
        if 'd' in sec: drum(m,'per',lambda v:hat(v,True),b,1,[2,6,10,14],.36,.15); drum(m,'per',hat,b,1,[(s,.5) for s in range(16)],.28,-.25); drum(m,'per',lambda v:conga(230,v),b,1,[(3,.7),(7,.7),(10,.8),(15,.7)],.4,.4)
        if i==7: drum(m,'cl',snare,b,1,[(s,.4+.05*s) for s in range(8,16)],.4); t=T(.5); m.add('fx',np.sin(PI2*np.cumsum(500+900*np.minimum(1,t*5)+60*np.sin(t*190))/SR)*np.exp(-t*3)*.35,m.at(b,12),.4,.4)
    return cancion(126,'Bb Eb F Bb Gm Eb Cm F7','Bb4:2 D5:2 F5:4 D5:2 F5:2 G5:4|G5:3 F5:1 Eb5:4 G5:4 Bb5:4|A5:2 G5:2 F5:4 C5:2 F5:2 A5:4|Bb5:6 F5:2 D5:8|D5:2 G5:2 Bb5:4 A5:2 G5:2 D5:4|Eb5:3 G5:1 Bb5:4 G5:4 Eb5:4|C5:2 Eb5:2 G5:4 F5:2 Eb5:2 C5:4|A4:2 C5:2 Eb5:4 F5:8',['mb','mbd','bdc','mbd'],lead_,comp,bajo,perc,SEN,tone=(1.15,1.2,.6),duckd=.45,gan={'comp':.55,'per':1,'mel':1})
TODAS=['navidad','valentin','carnaval','semanasanta','sanjuan','hispanidad','halloween','primavera','verano','cumple']
if __name__=='__main__':
    for k in sys.argv[1:] or TODAS: save(k,globals()[k]())
