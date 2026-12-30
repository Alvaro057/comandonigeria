# La Pinacoteca: Re menor, 76. Un clave viejo que toca solo, cuerdas lentas y el reloj de la sala
from zt import *
from zmet import guit
BP=8; CP=[('D2',['D3','F3','A3']),('A2',['Db3','E3','A3']),('Bb2',['D3','F3','Bb3']),('F2',['C3','F3','A3']),('G2',['Bb2','D3','G3']),('D2',['D3','F3','A3']),('E2',['Bb2','D3','E3']),('A2',['Db3','E3','G3'])]
def clave(n,d,v=1):
    n=hz_(n) if isinstance(n,str) else n; f=440*2**((n-69)/12); t=T(max(.5,d*1.5)); x=sum(np.sin(PI2*f*k*t*(1+k*k*6e-5))*np.exp(-t*(1.5+k*.55))*(1/k**.7)*(1 if k%5 else .2) for k in range(1,15)); x+=bp(rng.standard_normal(len(t)),2200,6500)*np.exp(-t*160)*.5; return x*np.minimum(1,t*900)*v*.28
def tic(v=1): t=T(.12); return (np.sin(PI2*1900*t)*np.exp(-t*90)+bp(rng.standard_normal(len(t)),2500,6000)*np.exp(-t*140))*v*.5
FR=[[(0,'A4',.9),(1,'D5',.9),(2,'F5',1.4),(3.5,'E5',.4)],[(0,'E5',1.4),(1.5,'Db5',.4),(2,'A4',1.8)],[(0,'D5',.9),(1,'F5',.9),(2,'Bb4',1.4),(3.5,'C5',.4)],[(0,'A4',2.6)],[(.5,'G4',.9),(1.5,'Bb4',.4),(2,'D5',1.8)],[(0,'F4',.9),(1,'A4',.9),(2,'D5',1.8)],[(0,'E5',1.4),(1.5,'D5',.4),(2,'Bb4',1.8)],[(0,'Db5',1.8),(2,'A4',1.8)]]
def pinaco():
    m=Mix(76,BP,6)
    for b in range(BP):
        r,c=CP[b]; bt=m.bar/4; m.add('pad',choir([hz_(x) for x in c],m.bar*1.02,.42,((420,90),(900,120),(2400,220)),1.2,1.6),m.at(b),.4); m.add('low',sub(r,m.bar*.95,.4),m.at(b),.3)
        for q,n,d in FR[b]: m.add('cla',clave(n,d*bt),m.at(b,q*4)+rng.random()*.015,.62,-.15)
        for i in range(8): m.add('arp',clave(hz_([r,c[0],c[1],c[2],c[1],c[2],c[0],c[1]][i],12),bt*.5,.5),m.at(b,i*2)+rng.random()*.01,.4,.3)
        for q in range(4): m.add('tic',tic(.5 if q%2 else .8),m.at(b,q*4),.22,.6 if q%2 else .5)
    st(m,'pin1',{'pad':(.7,0),'cla':(.55,.22),'arp':(.5,.1),'low':(0,0),'tic':(.6,0)},-23,ir=DARK,ech=m.bar*3/16)
    m=Mix(152,BP*2,6); ks=[]
    for b in range(BP*2):
        r,c=CP[b//2]; 
        for s,v in((0,1),(6,.7),(8,.9),(14,.6)): ks.append(m.at(b,s)); m.add('kik',taiko(v),m.at(b,s),.46)
        for i in range(8): m.add('str',strs(hz_(c[[0,1,2,1][i%4]],(1 if i==7 else 0)),m.bar/8*.7,.92 if i in(0,3,6) else .55,2800),m.at(b,i*2),.58,.28 if i%2 else -.28); m.add('bas',bas(hz_(r,[0,0,12,0,7,0,12,0][i]),m.bar/8*.75,1 if i%3==0 else .72,1000),m.at(b,i*2),.42)
        for i in range(8): m.add('cla',clave(hz_(c[[2,1,0,1,2,0,1,2][i]],12),m.bar/8,.8),m.at(b,i*2),.34,-.3)
        for s in range(0,16,4): m.add('tic',tic(.9),m.at(b,s),.5,.4)
        for s in(4,12): m.add('hat',hat(.7),m.at(b,s),.45,.3)
        if b%4==0: m.add('brs',np.stack([brass(hz_(r,12),m.bar*.8,.9)]*2,1),m.at(b),.5)
    st(m,'pin2',{'str':(.3,.08),'bas':(.05,0),'cla':(.4,.15),'hat':(.12,0),'tic':(.2,0),'brs':(.6,.1),'kik':(.2,0)},-19.5,ks,('bas','str'),ech=m.bar*3/16)
    m=Mix(152,BP*2,6); ks=[]
    for b in range(BP*2):
        r,c=CP[b//2]; sh=1 if b>=12 else 0
        m.add('cho',choir([hz_(x,sh) for x in c]+[hz_(c[0],12+sh)],m.bar*.97,1,a=.1),m.at(b),.95); m.add('org',organ([hz_(r,12+sh)]+[hz_(x,sh) for x in c],m.bar*.95,1),m.at(b),.42)
        for i in range(8): m.add('str',strs(hz_(c[[0,2,1,2][i%4]],sh+(12 if i%4==3 else 0)),m.bar/8*.72,.95 if i%4==0 else .65,3300),m.at(b,i*2),.6,-.28 if i%2 else .28); m.add('cla',clave(hz_(c[i%3],12+sh),m.bar/8,.9),m.at(b,i*2),.36,.3)
        for s,v in((0,1),(4,.7),(6,.8),(8,1),(12,.8),(14,.75)): ks.append(m.at(b,s)); m.add('kik',taiko(v),m.at(b,s),.48)
        for s in(0,10): m.add('brs',np.stack([brass(hz_(r,12+sh),m.bar/16*(7 if s==0 else 5),1,.02)]*2,1),m.at(b,s),.46)
        if b%4==0: m.add('cra',crash(.9),m.at(b),.6)
        if b%4==0: m.add('cam',tubular(hz_('D3',sh),.9),m.at(b),.5)
    st(m,'pin3',{'cho':(.8,.1),'org':(.45,0),'str':(.25,0),'cla':(.35,.1),'kik':(.25,0),'brs':(.45,0),'cra':(.6,0),'cam':(.7,.1)},-18.5,ks,('str','cho','org'),.35)
def sala():   # 24 s que casan: aire de sala grande, un reloj, madera que cruje y pasos lejos
    L=24; n=L*SR; k=int(1.5*SR); t=np.arange(n+k)/SR; o=np.zeros((n+k,2))
    for c in(0,1): w=rng.standard_normal(len(t)); o[:,c]=lp(w,260)*(.55+.2*np.sin(PI2*t/12+c))+bp(rng.standard_normal(len(t)),420,520)*.05*(1+np.sin(PI2*t/8+c))
    o/=abs(o).max()*2.2
    def pon(s,x,p,g): a=int(s*SR); m_=min(len(x),len(o)-a); o[a:a+m_]+=np.stack([x*(1-p)/2,x*(1+p)/2],1)[:m_]*g
    for i in range(int((L+1.4))): pon(i,tic(.5 if i%2 else .8),.6,.12)
    for s,p in((5.3,-.7),(5.95,-.6),(6.6,-.5),(7.25,-.4)): x=T(.3); pon(s,np.sin(PI2*78*x)*np.exp(-x*22),p,.32)
    for s,p in((11.6,.5),(18.4,-.4)): x=T(.9); f=np.cumsum(190+60*np.sin(x*9))/SR; pon(s,np.sign(np.sin(PI2*f))*np.sin(np.pi*x/.9)**2*(rng.random(len(x))>.4),p,.035)
    f=np.linspace(0,1,k)[:,None]; y=o[:n].copy(); y[:k]=o[:k]*np.sqrt(f)+o[n:]*np.sqrt(1-f); y=y/abs(y).max()*.3; h=SR//2; z=np.vstack([y[-h:],y,y[:h]]); sf.write('/tmp/zt.wav',z,SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-i','/tmp/zt.wav','-c:a','libmp3lame','-b:a','96k',OUT+'pin0.mp3'],check=True); print('pin0',L)
if __name__=='__main__': pinaco(); sala()
