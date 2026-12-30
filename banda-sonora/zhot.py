# El Gran Hotel: Do menor. Un vals de 1926 que sigue sonando en un salón vacío; el ascensor debajo
from zt import *
from zmet import guit
BH=16; CH=[('C2',['Eb3','G3','C4']),('C2',['Eb3','G3','C4']),('F2',['Ab3','C4','F4']),('F2',['Ab3','C4','F4']),('G2',['B3','D4','F4']),('G2',['B3','D4','G4']),('C2',['Eb3','G3','C4']),('C2',['Eb3','G3','Bb3']),('Ab1',['Eb3','Ab3','C4']),('Ab1',['Eb3','Ab3','C4']),('F2',['Ab3','C4','F4']),('D2',['Ab3','C4','D4']),('G2',['B3','D4','F4']),('G2',['B3','D4','F4']),('C2',['Eb3','G3','C4']),('G2',['B3','D4','G4'])]
ML=[[(0,'G5',2),(2,'Eb5',1)],[(0,'C5',3)],[(0,'Ab5',2),(2,'F5',1)],[(0,'C5',3)],[(0,'B4',1),(1,'D5',1),(2,'F5',1)],[(0,'Ab5',2),(2,'G5',1)],[(0,'Eb5',3)],[(1,'G5',1),(2,'Gb5',1)],[(0,'G5',2),(2,'Eb5',1)],[(0,'C5',2),(2,'Eb5',1)],[(0,'Ab5',2),(2,'C6',1)],[(0,'Ab5',3)],[(0,'G5',1),(1,'F5',1),(2,'D5',1)],[(0,'B4',2),(2,'D5',1)],[(0,'C5',3)],[]]
Q=16/3
def disco(L):   # el roce de la aguja
    n=int(L*SR); y=hp(rng.standard_normal(n),3000)*.02; k=(rng.random(n)>.99985)*rng.standard_normal(n)*1.4; return y+bp(k,1200,6000)
def hotel():
    m=Mix(138*4/3,BH,6); bt=m.bar/3
    for b in range(BH):
        r,c=CH[b]; m.add('low',sub(r,m.bar*.9,.36),m.at(b),.32); m.add('pi',piano(hz_(r,12) if 0 else r,bt*1.4,.8,14),m.at(b),.44,-.15)
        for q in(1,2):
            for i,x in enumerate(c): m.add('pi',piano(x,bt*.8,.42,14),m.at(b,q*Q)+i*.008,.36,-.15)
        if b%2==0: m.add('pad',choir([hz_(x) for x in c],m.bar*2.02,.34,((420,90),(900,120),(2400,220)),1.1,1.5),m.at(b),.32)
        for q,n,d in ML[b]: m.add('vio',vibes(n,.7)[:int(SR*min(3,bt*d*1.7))],m.at(b,q*Q)+rng.random()*.02,.42,.25); m.add('caj',box(n,.4),m.at(b,q*Q)+.02,.24,.4)
    m.add('dis',disco(m.bar*BH*.999),0,.8)
    st(m,'hot1',{'pi':(.65,.05),'pad':(.7,0),'vio':(.7,.2),'caj':(.6,.2),'low':(0,0),'dis':(0,0)},-23,ir=DARK,ech=m.bar/3)
    m=Mix(138*4/3,BH,6); ks=[]
    for b in range(BH):
        r,c=CH[b]
        for s,v in((0,1),(Q*1.5,.6),(Q*2,.8)): ks.append(m.at(b,s)); m.add('kik',taiko(v),m.at(b,s),.46)
        for i in range(6): m.add('str',strs(hz_(c[[0,2,1,2,1,2][i]],12 if i==5 else 0),m.bar/6*.72,.95 if i%2==0 else .6,2900),m.at(b,i*Q/2),.6,.28 if i%2 else -.28); m.add('bas',bas(hz_(r,[0,12,7,12,0,7][i]),m.bar/6*.75,1 if i%2==0 else .7,1000),m.at(b,i*Q/2),.42)
        for q in(1,2): m.add('pi',piano(c[1],bt*.5,.9,20),m.at(b,q*Q),.34,-.3); m.add('hat',hat(.7),m.at(b,q*Q),.42,.3)
        for q,n,d in ML[b]: m.add('caj',box(n,.8),m.at(b,q*Q),.36,.35)
        if b%4==0: m.add('brs',np.stack([brass(hz_(r,12),m.bar*1.6,.9)]*2,1),m.at(b),.5)
        if b%8==7: m.add('tim',timp('G2',.8),m.at(b,Q*2),.6)
    st(m,'hot2',{'str':(.3,.08),'bas':(.05,0),'pi':(.4,.1),'hat':(.12,0),'caj':(.5,.15),'brs':(.6,.1),'kik':(.2,0),'tim':(.4,0)},-19.5,ks,('bas','str'),ech=m.bar/3)
    m=Mix(138*4/3,BH,6); ks=[]
    for b in range(BH):
        r,c=CH[b]; sh=1 if b>=8 else 0
        m.add('cho',choir([hz_(x,sh) for x in c]+[hz_(c[0],12+sh)],m.bar*.97,1,a=.08),m.at(b),.95); m.add('org',organ([hz_(r,12+sh)]+[hz_(x,sh) for x in c],m.bar*.95,1),m.at(b),.42)
        for i in range(6): m.add('str',strs(hz_(c[[0,2,1,2,0,1][i]],sh+(12 if i%3==2 else 0)),m.bar/6*.72,.95 if i%2==0 else .65,3300),m.at(b,i*Q/2),.6,-.28 if i%2 else .28)
        for s,v in((0,1),(Q,.75),(Q*1.5,.6),(Q*2,.95)): ks.append(m.at(b,s)); m.add('kik',taiko(v),m.at(b,s),.48)
        for q,n,d in ML[b]: m.add('brs',np.stack([brass(hz_(n,sh-12),bt*d*.9,1,.02)]*2,1),m.at(b,q*Q),.44)
        if b%4==0: m.add('cra',crash(.9),m.at(b),.6); m.add('cam',tubular(hz_('C3',sh),.9),m.at(b),.5)
    st(m,'hot3',{'cho':(.8,.1),'org':(.45,0),'str':(.25,0),'kik':(.25,0),'brs':(.45,.05),'cra':(.6,0),'cam':(.7,.1)},-18.5,ks,('str','cho','org'),.35)
def ambiente():   # 24 s que casan: pasillo vacío, cables del ascensor, un timbre lejos y pasos arriba
    L=24; n=L*SR; k=int(1.5*SR); t=np.arange(n+k)/SR; o=np.zeros((n+k,2))
    for c in(0,1): w=rng.standard_normal(len(t)); o[:,c]=lp(w,220)*(.6+.2*np.sin(PI2*t/12+c))+bp(rng.standard_normal(len(t)),180,260)*.12*(1+np.sin(PI2*t/6+c))
    o+= (np.sin(PI2*48*t)*.02*(1+np.sin(PI2*t/8)))[:,None]; o/=abs(o).max()*2.1
    def pon(s,x,p,g): a=int(s*SR); m_=min(len(x),len(o)-a); o[a:a+m_]+=np.stack([x*(1-p)/2,x*(1+p)/2],1)[:m_]*g
    for s,p in((3.2,-.6),(3.9,-.5),(4.6,-.35),(5.3,-.2),(6,0)): x=T(.3); pon(s,np.sin(PI2*70*x)*np.exp(-x*20),p,.3)
    x=T(2.4); pon(10.5,sum(np.sin(PI2*f*x)*np.exp(-x*3.4) for f in(1318,2637,3960))*.3,.7,.05)
    for s,p in((14,.4),(20.2,-.5)): x=T(1.6); f=np.cumsum(120+50*np.sin(x*5))/SR; pon(s,lp(np.sign(np.sin(PI2*f)),900)*np.sin(np.pi*x/1.6)**2*(rng.random(len(x))>.5),p,.05)
    f=np.linspace(0,1,k)[:,None]; y=o[:n].copy(); y[:k]=o[:k]*np.sqrt(f)+o[n:]*np.sqrt(1-f); y=y/abs(y).max()*.3; h=SR//2; z=np.vstack([y[-h:],y,y[:h]]); sf.write('/tmp/zt.wav',z,SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-i','/tmp/zt.wav','-c:a','libmp3lame','-b:a','96k',OUT+'hot0.mp3'],check=True); print('hot0',L)
if __name__=='__main__': hotel(); ambiente()
