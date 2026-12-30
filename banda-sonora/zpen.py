# El Penal del Levante: Mi frigio, 92. Una guitarra sola en el patio, la campana de la capilla y el mar debajo
from zt import *
from zmet import guit
BP=12; CP=[('E2',['E3','G3','B3']),('F2',['F3','A3','C4']),('E2',['E3','G3','B3']),('D2',['D3','F3','A3']),('C2',['C3','E3','G3']),('F2',['F3','A3','C4']),('E2',['E3','Ab3','B3']),('E2',['E3','G3','D4'])]
def golpe(v=1): t=T(.35); return (np.sin(PI2*(96+50*np.exp(-t*50))*t)*np.exp(-t*20)+bp(rng.standard_normal(len(t)),500,2600)*np.exp(-t*70)*.7)*v*.8
def remo(v=1): t=T(.9); return bp(rng.standard_normal(len(t)),180,1300)*np.minimum(1,t*9)*np.exp(-t*4.5)*v*.8
FR=[[(0,'B4',1.4),(1.5,'C5',.4),(2,'B4',1.8)],[(0,'A4',1),(1,'G4',.9),(2,'F4',1.8)],[(.5,'E4',.9),(1.5,'G4',.9),(2.5,'B4',1.4)],[(0,'A4',2.6)],[(0,'E5',1.4),(1.5,'D5',.4),(2,'C5',1.8)],[(0,'C5',.9),(1,'A4',.9),(2,'F4',1.8)],[(0,'Ab4',1.9),(2,'B4',1.8)],[(0,'E4',3.6)],
 [(0,'G4',.9),(1,'B4',.9),(2,'E5',1.8)],[(0,'F5',1.4),(1.5,'E5',.4),(2,'C5',1.8)],[(0,'D5',.9),(1,'C5',.9),(2,'B4',1.8)],[(0,'E4',3.6)]]
def q_(m,b,q=0): return m.at(b,q*4)
def penal():
    m=Mix(92,BP,6)
    for b in range(BP):
        r,c=CP[b%8]; bt=m.bar/4
        m.add('pad',choir([hz_(x,-12) for x in c],m.bar*1.02,.5,((380,90),(800,120),(2200,220)),1.2,1.6),m.at(b),.46); m.add('low',sub(r,m.bar*.95,.4),m.at(b),.34)
        for q,n,d in FR[b]: m.add('gui',guit(n,d*bt,.95),q_(m,b,q)+rng.random()*.02,.78,-.12)
        for i,q in enumerate((0,.5,1,2,2.5,3)): m.add('arp',guit([hz_(r,12),c[0],c[1],hz_(r,12),c[2],c[1]][i],bt*.8,.55),q_(m,b,q)+rng.random()*.012,.5,.32)
        if b%4==3: m.add('cam',tubular('E3',.55),q_(m,b,2),.45,.3)
        if b%2==1: m.add('rem',remo(.5),q_(m,b,1),.35,-.5)
    st(m,'pen1',{'pad':(.7,0),'gui':(.7,.25),'arp':(.6,.1),'low':(0,0),'cam':(1,.3),'rem':(.6,0)},-23,ir=DARK,ech=m.bar*3/16)
    m=Mix(92,BP,6); ks=[]
    for b in range(BP):
        r,c=CP[b%8]
        for s,v in((0,1),(3,.6),(6,.85),(8,1),(10,.7),(12,.75)): ks.append(m.at(b,s)); m.add('kik',taiko(v),m.at(b,s),.46)
        for s in(3,6,8,10,12): m.add('pal',golpe(.7),m.at(b,s),.5,.25)
        for i in range(16): m.add('str',strs(hz_(c[[0,1,0,2][i%4]],-12+(1 if i%16==14 else 0)),m.bar/16*.7,.9 if i in(0,3,6,8,10,12) else .5,2500),m.at(b,i),.6,.28 if i%2 else -.28)
        for i,s in enumerate((0,0,1,0,7,0,1,0)): m.add('bas',bas(hz_(r,s),m.bar/8*.78,1 if i%3==0 else .75,1000),m.at(b,i*2),.42)
        for s in range(0,16,2): m.add('hat',hat(.4 if s%4 else .65),m.at(b,s),.42,.35)
        if b%2: 
            for i,n in enumerate(c[::-1]): m.add('gui',guit(hz_(n,12),.3,.8),m.at(b,8+i*2),.5,-.3)
        if b%4==0: m.add('brs',np.stack([brass(hz_(r,12),m.bar*.4,.9)]*2,1),m.at(b),.5)
        if b%4==3:
            for s in range(8,16): m.add('kik',taiko(.35+s*.035),m.at(b,s),.5,.3*(-1)**s)
    st(m,'pen2',{'str':(.3,.08),'bas':(.05,0),'pal':(.35,.1),'hat':(.12,0),'gui':(.5,.2),'brs':(.6,.1),'kik':(.2,0)},-19.5,ks,('bas','str'),ech=m.bar*3/16)
    m=Mix(92,BP,6); ks=[]
    for b in range(BP):
        r,c=CP[b%8]; sh=1 if b>=8 else 0
        m.add('cho',choir([hz_(x,sh) for x in c]+[hz_(c[0],12+sh)],m.bar*.97,1,a=.12),m.at(b),.95); m.add('org',organ([hz_(r,12+sh)]+[hz_(x,sh) for x in c],m.bar*.95,1),m.at(b),.36)
        for i in range(16): m.add('str',strs(hz_(c[[0,1,2,1][i%4]],sh+(12 if i%8==5 else 0)),m.bar/16*.72,.95 if i%4==0 else .62,3300),m.at(b,i),.6,-.28 if i%2 else .28)
        for s,v in((0,1),(2,.6),(3,.8),(6,.9),(8,1),(10,.8),(12,.85),(14,.7)): ks.append(m.at(b,s)); m.add('kik',taiko(v),m.at(b,s),.47)
        for s in(3,6,8,10,12): m.add('pal',golpe(.9),m.at(b,s),.42,-.25)
        for s in(0,6,10): m.add('brs',np.stack([brass(hz_(r,12+sh),m.bar/16*(5 if s==0 else 3),1,.02)]*2,1),m.at(b,s),.5)
        if b%4==0: m.add('cra',crash(.9),m.at(b),.6)
        if b%2==0: m.add('cam',tubular(hz_('E3',sh),.9),m.at(b),.62)
    st(m,'pen3',{'cho':(.8,.1),'org':(.4,0),'str':(.25,0),'kik':(.25,0),'pal':(.3,0),'brs':(.45,0),'cra':(.6,0),'cam':(.7,.1)},-18.5,ks,('str','cho','org'),.35)
def mar():   # 24 s que casan: olas, viento, una cadena y una boya
    L=24; n=L*SR; k=int(1.5*SR); t=np.arange(n+k)/SR; o=np.zeros((n+k,2))
    for c in(0,1):
        ol=sum(np.maximum(0,np.sin(PI2*t/p+f+c*.5))**2.2*g for p,f,g in((8,0,1),(6,1.3,.6),(12,2.2,.7))); w=rng.standard_normal(len(t)); o[:,c]=lp(w,900)*ol*.55+bp(w,1800,5200)*ol**2*.05+bp(rng.standard_normal(len(t)),240,620)*(.35+.25*np.sin(PI2*t/12+c))*.45
    for s,p in((3.2,-.6),(3.45,-.6),(14.6,.5),(14.95,.5)): x=metal(.35,520); a=int(s*SR); o[a:a+len(x)]+=np.stack([x*(1-p)/2,x*(1+p)/2],1)*.5
    for s in(8.5,20): x=tubular('A3',.22); a=int(s*SR); m_=min(len(x),len(o)-a); o[a:a+m_]+=x[:m_,None]*.4
    f=np.linspace(0,1,k)[:,None]; y=o[:n].copy(); y[:k]=o[:k]*np.sqrt(f)+o[n:]*np.sqrt(1-f); y=y/abs(y).max()*.32; h=SR//2; z=np.vstack([y[-h:],y,y[:h]]); sf.write('/tmp/zt.wav',z,SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-i','/tmp/zt.wav','-c:a','libmp3lame','-b:a','96k',OUT+'pen0.mp3'],check=True); print('pen0',L)
if __name__=='__main__': penal(); mar()
