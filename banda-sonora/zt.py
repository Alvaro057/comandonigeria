from syn import *
import soundfile as sf, subprocess, os, sys
OUT='/home/claude/comandonigeria/docs/audio/z/'; os.makedirs(OUT,exist_ok=True)
HALL=room(3.4,3600); DARK=room(4.5,1900)
def choir(ns,d,v=1,vow=((620,110),(1050,130),(2500,260)),a=.5,r=1):
    e=adsr(d,a,3,.9,r); t=np.arange(len(e))/SR; o=np.zeros((len(e),2))
    for n in ns:
        for k in range(4):
            f=hz(n)*2**(rng.normal(0,7)/1200); vib=1+.006*np.sin(PI2*(4.6+rng.random())*t+rng.random()*6)*np.minimum(1,t); p=np.cumsum(f*vib)/SR; y=2*((p+rng.random())%1)-1; o[:,k%2]+=y; o[:,1-k%2]+=y*.4
    q=sum(bp(o,c-w,c+w,1)*g for (c,w),g in zip(vow,(1,.6,.22)))+lp(o,300)*.25; q+=bp(rng.standard_normal(o.shape),2000,5000)*.03; return q*e[:,None]*v*.11
def strs(n,d,v=1,cut=2600,a=.012):   # cuerda corta y áspera
    f=hz(n); e=adsr(d,a,.12,.35,.1); t=np.arange(len(e))/SR; o=np.stack([sum(saw(f*2**(c/1200),t,rng.random()) for c in cs) for cs in((-11,2,9),(-5,6,13))],1); o=o+bp(rng.standard_normal(o.shape),1500,6000)*np.exp(-t*40)[:,None]*.6; w=np.exp(-t*9)[:,None]; return (lp(o,cut)*w+lp(o,cut*.4)*(1-w))*e[:,None]*v*.16
def brass(n,d,v=1,a=.05):
    f=hz(n); e=adsr(d,a,.4,.7,.25); t=np.arange(len(e))/SR; fr=f*(1-.03*np.exp(-t*20)); p=np.cumsum(fr)/SR; y=sum(np.sin(PI2*k*p+k)/k**.8*np.minimum(1,(e*6/k))**1.5 for k in range(1,14)); return np.tanh(lp(y,1500+900*v)*.5)*e*v*.5
def piano(n,d,v=1,det=9):   # piano viejo y desafinado
    f=hz(n); t=T(max(d,1.6)+1); o=np.zeros((len(t),2))
    for i,c in enumerate((-det,0,det*.7)):
        g=f*2**((c+rng.normal(0,1.5))/1200); y=sum(np.sin(PI2*g*k*np.sqrt(1+.0006*k*k)*t+rng.random()*6)/k**1.15*np.exp(-t*(1.1+.55*k)) for k in range(1,12)); o[:,i%2]+=y; o[:,1-i%2]+=y*.5
    h=lp(rng.standard_normal(len(t)),1400)*np.exp(-t*70)*.7; o=o+h[:,None]; return o*np.minimum(1,t*700)[:,None]*np.where(t>d+.25,np.exp(-(t-d-.25)*5),1)[:,None]*v*.2
def vibes(n,v=1): f=hz(n); t=T(3); y=(np.sin(PI2*f*t)*np.exp(-t*1.4)+.2*np.sin(PI2*f*3.98*t)*np.exp(-t*9))*(1+.35*np.sin(PI2*5.1*t)); return y*v*np.minimum(1,t*900)*.4
def box(n,v=1):    # caja de música
    f=hz(n)*2**(rng.normal(0,5)/1200); t=T(2.2); y=np.sin(PI2*f*t)*np.exp(-t*2.6)+.4*np.sin(PI2*f*2.01*t)*np.exp(-t*5)+.3*np.sin(PI2*f*5.43*t)*np.exp(-t*16)+.12*np.sin(PI2*f*9.1*t)*np.exp(-t*40); return y*v*np.minimum(1,t*1500)*.32
def organ(ns,d,v=1):
    e=adsr(d,.03,2,1,.4); t=np.arange(len(e))/SR; o=np.zeros((len(e),2))
    for n in ns:
        for i,(k,g) in enumerate(((.5,.7),(1,1),(2,.7),(3,.35),(4,.4),(6,.18),(8,.2))): y=np.sin(PI2*hz(n)*k*2**(rng.normal(0,2)/1200)*t+rng.random()*6)*g; o[:,i%2]+=y; o[:,1-i%2]+=y*.6
    return np.tanh(o*.22)*e[:,None]*v*.5*(1+.1*np.sin(PI2*6*t))[:,None]
def timp(n,v=1): f=hz(n); t=T(1.6); g=f*(1+.12*np.exp(-t*30)); p=np.cumsum(g)/SR; return (np.sin(PI2*p)*np.exp(-t*3.4)+.5*np.sin(PI2*1.5*p)*np.exp(-t*6)+.3*np.sin(PI2*1.99*p)*np.exp(-t*9)+lp(rng.standard_normal(len(t)),900)*np.exp(-t*60)*.8)*v*.7
def taiko(v=1): t=T(1.1); f=52+70*np.exp(-t*30); return np.tanh((np.sin(PI2*np.cumsum(f)/SR)*np.exp(-t*5)+lp(rng.standard_normal(len(t)),700)*np.exp(-t*45)*.9)*1.6)*v*.8
def metal(v=1,f0=310): t=T(1.4); return sum(np.sin(PI2*f0*r*t+r)*np.exp(-t*(3+r*1.6)) for r in(1,1.47,2.09,2.76,3.61,5.13))*v*.13*np.minimum(1,t*1200)
def sleigh(v=1): t=T(.22); return (hp(rng.standard_normal(len(t)),6500,3)*.5+sum(np.sin(PI2*f*t+f) for f in(4300,5170,6240,7480))*.16)*(np.exp(-t*26)+.5*np.where(t>.03,np.exp(-(t-.03)*30),0))*v*.5
def tubular(n,v=1): f=hz(n); t=T(4); return sum(np.sin(PI2*f*r*t)*g*np.exp(-t*q) for r,g,q in((.5,.4,.7),(1,1,.9),(1.19,.5,1.3),(1.5,.35,1.6),(2,.5,1.8),(2.74,.3,3),(3.0,.2,4)))*v*.28*np.minimum(1,t*600)
def tick(v=1): t=T(.05); return (np.sin(PI2*2600*t)*.5+hp(rng.standard_normal(len(t)),4000)*.4)*np.exp(-t*160)*v
def st(m,name,sends,target,ks=(),duckb=(),dep=.4,ir=HALL,ech=None,wet=.8):
    out=np.zeros((m.n,2)); rv=out.copy(); ec=out.copy(); dk=duck(m,ks,dep,.16) if ks else 1
    for k,x in m.b.items(): y=x*dk if k in duckb else x; a=sends.get(k,(.3,0)); out+=y; rv+=y*a[0]; ec+=y*a[1]
    if ech: e=echo(ec,ech); out+=e; rv+=e*.3
    PH=lambda x:round(lufs(hp(x,220)),1)
    x=master(m,out+verb(rv,ir)*wet,target); h=SR//2; y=np.vstack([x[-h:],x,x[:h]]); sf.write('/tmp/zt.wav',y,SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-i','/tmp/zt.wav','-c:a','libmp3lame','-b:a','96k',OUT+name+'.mp3'],check=True); sf.write(f'z_{name}.wav',x,SR,subtype='PCM_16'); print(name,round(.5+len(x)/SR,6),'LUFS',round(lufs(x),1),'en móvil',PH(x),'pico',round(abs(x).max(),2),os.path.getsize(OUT+name+'.mp3')//1024,'KB')

# ── Casino abandonado: Re menor, 96. Un piano de bar que nadie ha vuelto a afinar
B=12; CH=[('D2',['D3','F3','A3','B3']),('C2',['C3','F3','A3','D4']),('Bb1',['Bb2','D3','F3','A3']),('A1',['A2','C#3' if 0 else 'Db3','G3','Bb3'])]
def casino():
    m=Mix(96,B,6)
    M=[[(0,'A4',3),(3,'F4',3),(6,'E4',2),(8,'F4',6)],[(2,'D4',3),(5,'F4',3),(10,'A4',5)],[(0,'Bb4',4),(4,'A4',2),(6,'F4',4),(12,'D4',3)],[(0,'Db4',6),(8,'E4',3),(12,'G4',4)],[(0,'A4',3),(3,'D5',3),(6,'Db5',2),(8,'A4',6)],[(4,'F4',4),(10,'D4',5)],[(0,'F4',4),(6,'Bb4',4),(12,'A4',4)],[(0,'G4',4),(6,'E4',4),(12,'Bb3',4)],[],[(8,'A4',2),(10,'Ab4',6)],[],[(4,'Db4',4),(10,'E4',6)]]
    for b in range(B):
        r,c=CH[b%4]; m.add('pad',lp(pad(c[:3],m.bar*1.02,520,.8,1.6),800),m.at(b),.55); m.add('low',sub(r,m.bar*.9,.45),m.at(b),.35)
        for s,n,d in M[b]: m.add('pno',piano(n,d*m.bar/16,.7+rng.random()*.3),m.at(b,s)+rng.random()*.03,.8,-.15)
        if b%4 in(1,3): 
            for i,n in enumerate(c[::-1][:3]): m.add('vib',vibes(hz_(n,12),.5),m.at(b,4+i*3),.5,.4)
        if b in(2,8): # la bola de la ruleta
            t=0; g=.045
            while t<3.6: m.add('tick',tick(.35*(1-t/5)),m.at(b)+t,.5,np.sin(t*3)*.8); t+=g; g*=1.09
    st(m,'cas1',{'pad':(.6,0),'low':(.05,0),'pno':(.75,.25),'vib':(.7,.4),'tick':(.8,.2)},-23,ir=DARK,ech=m.bar*3/16)
    m=Mix(96,B,6); ks=[]
    O=['D2','D2','F2','D2','Ab2','D2','F2','E2']
    for b in range(B):
        r,c=CH[b%4]; sh=[0,0,-4,-5][b%4]
        for i,n in enumerate(O): m.add('bas',bas(hz_(n,sh),m.bar/8*.8,1 if i in(0,4) else .75,1100),m.at(b,i*2),.44)
        for i in range(16): 
            if i%4!=0: m.add('str',strs(hz_('D3',sh+(12 if i%8 in(3,6) else 0)),m.bar/16*.7,.5 if i%2 else .75,2600),m.at(b,i),.6,.3 if i%2 else -.3)
        for s in(0,6,8): ks.append(m.at(b,s)); m.add('kik',taiko(1 if s!=6 else .7),m.at(b,s),.5)
        for s in(4,12): m.add('sn',snare(.9)+0,m.at(b,s),.72); m.add('sn',metal(.7,180),m.at(b,s),.5)
        for s in range(0,16,2): m.add('hat',hat(.5 if s%4 else .8),m.at(b,s),.5,.35)
        if b%4==3: 
            for s in range(8,16): m.add('kik',taiko(.35+s*.03),m.at(b,s),.5,.3*(-1)**s)
        if b%2==0: m.add('brs',np.stack([sum(brass(n,m.bar*.35,.8)[:int(1.1*SR)] for n in (hz_(c[0],-12),c[0],c[1]))]*2,1),m.at(b),.5)
    st(m,'cas2',{'bas':(.05,0),'str':(.3,.1),'kik':(.2,0),'sn':(.35,0),'hat':(.15,0),'brs':(.6,.2)},-19.5,ks,('bas','str'),ech=m.bar*3/16)
    m=Mix(96,B,6); ks=[]
    for b in range(B):
        r,c=CH[b%4]; sh=[0,1,-4,-5][b%4]
        m.add('cho',choir([hz_('D3',sh),hz_('A3',sh),hz_('D4',sh),hz_('F4',sh) if b%2==0 else hz_('E4',sh)],m.bar*.96,1,a=.12),m.at(b),.95)
        for i in range(16): m.add('str',strs(hz_('D4',sh+[0,1,0,3,0,1,6,1][i%8]),m.bar/16*.7,.95 if i%4==0 else .6,3400),m.at(b,i),.66,-.25 if i%2 else .25)
        for s,v in((0,1),(3,.7),(6,.9),(8,1),(11,.7),(14,.8)): ks.append(m.at(b,s)); m.add('kik',taiko(v),m.at(b,s),.48)
        for s in range(0,16): m.add('dbl',kick(.45 if s%2 else .6,50,90,.14),m.at(b,s),.32)
        for s in(0,7,10): m.add('brs',np.stack([brass(hz_('D2',sh),m.bar/16*(5 if s==0 else 2),1,.02)+0]*2,1),m.at(b,s),.5)
        if b%4==0: m.add('cra',crash(.9),m.at(b),.6); m.add('cra',tubular('D3',.8),m.at(b),.7)
    st(m,'cas3',{'cho':(.8,.1),'str':(.25,0),'kik':(.25,0),'brs':(.45,0),'cra':(.6,0)},-18.5,ks,('str','cho'),.35)
def hz_(n,s=0):
    if isinstance(n,(int,float)): return n+s
    p=n.rstrip('0123456789-'); return N[p]+12*(int(n[len(p):])+1)+s

# ── Última Navidad: Mi menor, vals a 138. Una caja de música y lo que hay debajo
class Vals(Mix):
    def __init__(s,bpm,bars,tail=6): s.bpm=bpm; s.bar=180/bpm; s.len=int(round(bars*s.bar*SR)); s.n=s.len+int(tail*SR); s.b={}
    def at(s,b,q=0): return (b+q/3)*s.bar
CN=[('E2',['E3','G3','B3']),('C2',['E3','G3','C4']),('A1',['E3','A3','C4']),('B1',['Eb3','Gb3','A3','B3'])]; BN=24
MEL={0:[(0,'B4',1.5),(1.5,'E5',.5),(2,'G5',1)],1:[(0,'Gb5',2),(2,'E5',1)],2:[(0,'G5',1),(1,'E5',1),(2,'C5',1)],3:[(0,'B4',3)],4:[(0,'A4',1.5),(1.5,'C5',.5),(2,'E5',1)],5:[(0,'G5',2),(2,'Gb5',1)],6:[(0,'Eb5',1),(1,'Gb5',1),(2,'A5',1)],7:[(0,'B5',3)],
 8:[(0,'B5',1.5),(1.5,'G5',.5),(2,'E5',1)],9:[(0,'G5',2),(2,'B5',1)],10:[(0,'C6',1),(1,'B5',1),(2,'G5',1)],11:[(0,'E5',3)],12:[(0,'A5',1),(1,'G5',1),(2,'E5',1)],13:[(0,'C5',2),(2,'E5',1)],14:[(0,'Gb5',1),(1,'A5',.5),(1.5,'G5',.5),(2,'Gb5',1)],15:[(0,'Eb5',3)],
 18:[(0,'B4',1.5),(1.5,'E5',.5),(2,'G5',1)],19:[(0,'Gb5',2)],22:[(1,'B4',1),(2,'Eb5',1)],23:[(0,'E5',2)]}
def navidad():
    m=Vals(138,BN)
    for b in range(BN):
        r,c=CN[(b//2)%4]
        if b%2==0: m.add('pad',choir([hz_(x) for x in c[:3]],m.bar*2,.5,((420,90),(900,120),(2300,220)),1,1.6),m.at(b),.6); m.add('low',sub(r,m.bar*1.9,.4),m.at(b),.35)
        for q,n,d in MEL.get(b,[]): m.add('box',box(n,.8+rng.random()*.2),m.at(b,q)+rng.random()*.02,.9,.1)
        for q in(1,2): 
            for n in c[-2:]: m.add('box2',box(hz_(n,12),.35),m.at(b,q)+rng.random()*.02,.45,-.4)
    st(m,'nav1',{'pad':(.6,0),'box':(.7,.3),'box2':(.7,.1),'low':(0,0)},-23,ir=DARK,ech=m.bar/2)
    m=Vals(138,BN); ks=[]
    for b in range(BN):
        r,c=CN[(b//2)%4]; ks.append(m.at(b)); m.add('tim',timp(hz_(r,12) if hz_(r)<34 else r,1),m.at(b),.46); m.add('bas',bas(r,m.bar/3*.9,1,1000),m.at(b),.42)
        for q in(1,2): 
            for i,n in enumerate(c[:3]): m.add('str',strs(n,m.bar/3*.45,.8,2300),m.at(b,q),.56,(i-1)*.4)
        for q in range(6): m.add('ost',strs(hz_(c[[0,1,2,1,2,1][q]],-12),m.bar/6*.75,.8 if q%2==0 else .55,2300),m.at(b,q/2),.62,-.2)
        for q in range(6): m.add('sle',sleigh(.9 if q%2==0 else .5),m.at(b,q/2),.5,.3)
        for q,v in((1,.55),(2,.55),(2.5,.4)) if b%4!=3 else [(x/4,.35+x*.05) for x in range(12)]: m.add('sn',snare(v),m.at(b,q),.5)
        if b%4==0: m.add('bel',tubular('E4' if b%8==0 else 'B3',.5),m.at(b),.4)
        if b%2==1: m.add('tim',timp(hz_(r,19),.6),m.at(b,2),.45)
    st(m,'nav2',{'tim':(.35,0),'bas':(.05,0),'str':(.3,0),'ost':(.25,0),'sle':(.3,.1),'sn':(.3,0),'bel':(.8,0)},-19.5,ks,('bas','ost'),ech=m.bar/2)
    m=Vals(138,BN); ks=[]
    for b in range(BN):
        r,c=CN[(b//2)%4]
        if b%2==0: m.add('org',organ([hz_(r,12)]+[hz_(x) for x in c]+[hz_(c[0],12)],m.bar*1.9,1),m.at(b),.62); m.add('cho',choir([hz_(x,12) for x in c[:3]]+[hz_(c[0],24)],m.bar*1.95,1,a=.15),m.at(b),.8); m.add('brs',brass(r,m.bar*1.2,1,.02),m.at(b),.6)
        for q in range(12): m.add('str',strs(hz_(c[q%3],12+(12 if q%6==5 else 0)),m.bar/12*.8,.9 if q%4==0 else .6,3200),m.at(b,q/4),.6,.3*(-1)**q)
        for q,v in((0,1),(1,.6),(1.5,.8),(2,.7),(2.5,.9)): ks.append(m.at(b,q)); m.add('kik',taiko(v),m.at(b,q),.46)
        if b%4==0: m.add('bel',tubular('E3',1),m.at(b),.9); m.add('bel',crash(.7),m.at(b),.5)
        for q in range(3): m.add('sle',sleigh(1),m.at(b,q),.4,-.3)
    st(m,'nav3',{'org':(.5,0),'cho':(.7,0),'str':(.25,0),'kik':(.25,0),'brs':(.4,0),'bel':(.7,0),'sle':(.3,0)},-18.5,ks,('org','cho'),.3)
if __name__=='__main__': casino(); navidad()
