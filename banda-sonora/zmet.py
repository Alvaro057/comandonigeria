# Metro de Madrid: La menor, 104. Un acordeón que toca un chotis cada vez más despacio, y las ruedas del tren debajo
from zt import *
BM=12; SW=1/3
CH_=[('A1',['A3','C4','E4']),('A1',['A3','C4','E4']),('E1',['Ab3','B3','E4']),('E1',['Ab3','D4','E4']),('D2',['A3','D4','F4']),('A1',['A3','C4','E4']),('E1',['Ab3','B3','D4']),('A1',['A3','C4','E4'])]
def acord(n,d,v=1,a=.05,seco=.12):
    f=hz(n); e=adsr(d,a,.3,.85,seco); t=np.arange(len(e))/SR; o=np.zeros((len(e),2))
    for i,c in enumerate((-9,0,10)):
        p=(np.cumsum(np.full(len(t),f*2**(c/1200)))/SR+rng.random())%1; y=np.where(p<.32,1.,-.47)+.35*(2*p-1); o[:,i%2]+=y; o[:,1-i%2]+=y*.6
    o=lp(hp(o,170),2600); return o*(e*(1+.09*np.sin(PI2*5.2*t)))[:,None]*v*.16
def guit(n,d,v=1):
    f=hz(n); N_=int(SR/f); m=int(SR*(d+.9)); b=lp(rng.standard_normal(N_),5200); y=np.zeros(m); y[:N_]=b
    from scipy.signal import lfilter
    a=np.zeros(N_+2); a[0]=1; a[N_]=-.4975; a[N_+1]=-.4975; y=lfilter([1],a,y); t=np.arange(m)/SR; return y*np.where(t>d,np.exp(-(t-d)*9),1)*v*.42
def rueda(v=1): # junta del raíl: ta-tán
    t=T(.5); y=np.zeros(len(t))
    for s,g in((0,1),(.105,.75)):
        q=np.maximum(0,t-s); y+=(t>=s)*(np.sin(PI2*78*q)*np.exp(-q*22)+lp(rng.standard_normal(len(t)),1500)*np.exp(-q*50)*.9+np.sin(PI2*640*q)*np.exp(-q*46)*.22)*g
    return y*v*.7
def roce(d,v=1): t=T(d); y=bp(rng.standard_normal(len(t)),60,420)*(1+.4*np.sin(PI2*2.3*t)); return y*np.minimum(1,np.minimum(t,d-t)*4)*v
MEL=[[(0,'E5',2),(2.67,'E5',.6),(3.33,'F5',.6)],[(0,'E5',1.5),(2,'C5',1.5)],[(0,'D5',2),(2.67,'D5',.6),(3.33,'E5',.6)],[(0,'D5',1.4),(2,'B4',1.6)],[(0,'F5',1.4),(1.67,'E5',.3),(2,'D5',1.2),(3.33,'A5',.6)],[(0,'E5',2.8)],[(0,'B4',.9),(1,'C5',.9),(2,'D5',.9),(3,'Ab4',.9)],[(0,'A4',3)],
 [(0,'A5',2),(2.67,'G5',.6),(3.33,'F5',.6)],[(0,'E5',2),(2.67,'C5',1)],[(0,'F5',.9),(1,'E5',.9),(2,'D5',.9),(3,'B4',.9)],[(0,'A4',3.4)]]
def at(m,b,q=0): return m.at(b,q*4)
def metro():
    m=Mix(104,BM,6)
    for b in range(BM):
        r,c=CH_[b%8]; bt=m.bar/4
        m.add('pad',choir([hz_(x,-12) for x in c],m.bar*1.02,.5,((400,90),(850,120),(2300,220)),.9,1.4),m.at(b),.42); m.add('low',sub(r,m.bar*.95,.4),m.at(b),.32)
        for q,n,d in MEL[b]:
            if b not in(5,): m.add('aco',acord(n,d*bt*.94,.8+rng.random()*.2),at(m,b,q)+rng.random()*.03,.62,-.18)
        for q in(0,2): m.add('gui',guit(hz_(r,12) if q==0 else hz_(r,19),bt*.9,.8),at(m,b,q),.6,.3)
        for q in(1,1.67,3): 
            for i,n in enumerate(c): m.add('gui',guit(n,bt*.4,.42),at(m,b,q)+i*.012,.5,.35)
        if b%4==2: m.add('rue',rueda(.5),at(m,b,2),.3,-.5)
    st(m,'met1',{'pad':(.7,0),'aco':(.75,.3),'gui':(.55,.15),'low':(0,0),'rue':(1,.2)},-23,ir=DARK,ech=m.bar*3/16)
    m=Mix(104,BM,6); ks=[]
    for b in range(BM):
        r,c=CH_[b%8]; bt=m.bar/4
        for q in range(4): m.add('rue',rueda(1 if q%2==0 else .8),at(m,b,q),.55,(-1)**q*.12); ks.append(at(m,b,q))
        for i in range(16):
            if i%4!=0: m.add('str',strs(hz_(c[[0,1,2,1][i%4]],-12+(12 if i in(7,14) else 0)),m.bar/16*.72,.85 if i%4==2 else .6,2500),m.at(b,i),.62,.3 if i%2 else -.3)
        for i,s in enumerate((0,0,12,0,0,7,12,7)): m.add('bas',bas(hz_(r,s),m.bar/8*.78,1 if i%4==0 else .75,1100),m.at(b,i*2),.42)
        for s in(4,12): m.add('sn',snare(.85),m.at(b,s),.66); m.add('sn',metal(.6,230),m.at(b,s),.5)
        for s in range(0,16,2): m.add('hat',hat(.45 if s%4 else .7),m.at(b,s),.45,.35)
        if b%2==1:
            for q in(2,2.67,3.33): 
                for n in c: m.add('aco',acord(hz_(n,12),bt*.35,.7,.02,.05),at(m,b,q),.36,-.35)
        if b%4==0: m.add('brs',np.stack([brass(hz_(r,12),m.bar*.4,.9)]*2,1),m.at(b),.5)
        if b%4==3:
            for s in range(8,16): m.add('kik',taiko(.35+s*.035),m.at(b,s),.5,.3*(-1)**s)
    st(m,'met2',{'rue':(.3,0),'str':(.3,.08),'bas':(.05,0),'sn':(.35,0),'hat':(.12,0),'aco':(.5,.25),'brs':(.6,.1),'kik':(.2,0)},-19.5,ks,('bas','str'),ech=m.bar*3/16)
    m=Mix(104,BM,6); ks=[]
    for b in range(BM):
        r,c=CH_[b%8]; sh=1 if b>=8 else 0
        m.add('cho',choir([hz_(x,sh) for x in c]+[hz_(c[0],12+sh)],m.bar*.97,1,a=.12),m.at(b),.95); m.add('org',organ([hz_(r,12+sh)]+[hz_(x,sh) for x in c],m.bar*.95,1),m.at(b),.42)
        for i in range(16): m.add('str',strs(hz_(c[[0,2,1,2][i%4]],sh+(12 if i%8==6 else 0)),m.bar/16*.72,.95 if i%4==0 else .62,3300),m.at(b,i),.6,-.28 if i%2 else .28)
        for s,v in((0,1),(3,.7),(4,.6),(6,.9),(8,1),(11,.7),(12,.6),(14,.85)): ks.append(m.at(b,s)); m.add('kik',taiko(v),m.at(b,s),.46)
        for q in range(8): m.add('rue',rueda(.8),at(m,b,q/2),.34)
        for s in(0,7,10): m.add('brs',np.stack([brass(hz_(r,12+sh),m.bar/16*(5 if s==0 else 2),1,.02)]*2,1),m.at(b,s),.5)
        if b%4==0: m.add('cra',crash(.9),m.at(b),.6); m.add('cra',tubular('A2',.9),m.at(b),.6)
    st(m,'met3',{'cho':(.8,.1),'org':(.4,0),'str':(.25,0),'kik':(.25,0),'rue':(.2,0),'brs':(.45,0),'cra':(.6,0)},-18.5,ks,('str','cho','org'),.35)
    print('final',.5+m.len/SR)
def sala(y,wet=.5,ir=DARK): z=np.stack([y,y],1) if y.ndim==1 else y; r=verb(np.vstack([z,np.zeros((SR,2))]),ir)[:len(z)+SR]; o=np.vstack([z,np.zeros((SR,2))]); return o+r[:len(o)]*wet
def guarda(y,name,k='96k',pk=.9): y=y/np.abs(y).max()*pk; sf.write('/tmp/zm.wav',y,SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-i','/tmp/zm.wav','-c:a','libmp3lame','-b:a',k,OUT+name+'.mp3'],check=True)
def ambiente(): # 24 s que se repiten: aire del túnel, goteras, un zumbido de fluorescente y un tren muy lejos
    L=24*SR; n=L+3*SR; t=np.arange(n)/SR; o=np.zeros((n,2))
    for c in(0,1): o[:,c]+=bp(rng.standard_normal(n),70,340)*(.5+.25*np.sin(PI2*t/12+c))*.5+np.sin(PI2*100*t)*.012+np.sin(PI2*300*t+c)*.005
    e=np.exp(-((t-13)/3.2)**2); o+=(lp(rng.standard_normal(n),150)*e*1.6)[:,None]
    for k in range(9): s=int((1.3+k*2.55+rng.random())*SR); q=T(.4); d=np.sin(PI2*(900+rng.random()*700)*q*(1+q*.8))*np.exp(-q*34)*.22; p=rng.random(); o[s:s+len(d),0]+=d*p; o[s:s+len(d),1]+=d*(1-p)
    s=int(18*SR); q=T(1.6); y=sum(np.sin(PI2*f*q+f)*np.exp(-q*3) for f in(1240,1870,2510))*.02*np.sin(PI2*7*q); o[s:s+len(y)]+=y[:,None]
    o+=verb(o,DARK)[:n]*.5; o[:3*SR]=o[:3*SR]*np.linspace(0,1,3*SR)[:,None]+o[L:L+3*SR]*np.linspace(1,0,3*SR)[:,None]; o=o[:L]; h=SR//2; guarda(np.vstack([o[-h:],o,o[:h]]),'met0','80k',.55)
def efectos():   # tren.mp3: 0 pasa (5 s), 5.5 bocina (1.6 s), 7.6 aviso (1.9 s), 10 frenos (2.4 s), 13 puertas (1.2 s), 14.6 silbato (1 s)
    o=np.zeros((int(16.2*SR),2)); 
    def pon(y,s): y=y if y.ndim==2 else np.stack([y,y],1); a=int(s*SR); y=y[:len(o)-a]; o[a:a+len(y)]+=y
    d=5; t=T(d); e=np.exp(-((t-2)/1.25)**2); y=(bp(rng.standard_normal(len(t)),40,900)*1.1+hp(rng.standard_normal(len(t)),2500)*.12+np.sin(PI2*np.cumsum(230-50*np.tanh((t-2)*1.4))/SR)*.12)*e
    for k in range(17): s=.35+k*.235; r=rueda(1.5)*np.exp(-((s-2)/1.3)**2); a=int(s*SR); r=r[:len(y)-a]; y[a:a+len(r)]+=r
    pan=np.tanh((t-2)*1.1); pon(np.stack([y*(1-pan*.5),y*(1+pan*.5)],1)*.9,0)
    t=T(1.5); y=sum(np.sin(PI2*f*t+.3*np.sin(PI2*5*t)) + .5*np.sin(PI2*2*f*t)+.3*np.sin(PI2*3*f*t) for f in(311,370,466)); pon(np.tanh(y*.5)*adsr(1.1,.03,.2,.9,.35)[:len(t)][:,None][:len(t),0]*.5 if len(adsr(1.1,.03,.2,.9,.35))>=len(t) else np.tanh(y[:len(adsr(1.1,.03,.2,.9,.35))]*.5)*adsr(1.1,.03,.2,.9,.35)*.5,5.5)
    for i,n in enumerate(('E5','C5','G4')): pon(tubular(n,.9)[:int(1.4*SR)],7.6+i*.32)
    t=T(2.3); f=2300-900*t/2.3+60*np.sin(PI2*31*t); y=(np.sin(PI2*np.cumsum(f)/SR)*.3+bp(rng.standard_normal(len(t)),1800,5200)*.22)*np.minimum(1,t*3)*np.minimum(1,(2.3-t)*3)*(.7+.3*np.sin(PI2*17*t)); pon(y,10)
    t=T(1.1); y=bp(rng.standard_normal(len(t)),900,5200)*np.exp(-((t-.25)/.16)**2)*.6; y+=(t>.7)*lp(rng.standard_normal(len(t)),700)*np.exp(-np.maximum(0,t-.7)*30)*1.4; pon(y,13)
    t=T(.95); y=(np.sin(PI2*2650*t+9*np.sin(PI2*34*t))+.4*bp(rng.standard_normal(len(t)),2300,3300))*np.minimum(1,t*60)*np.minimum(1,(.95-t)*14)*.45; pon(y,14.6)
    o+=verb(o,HALL)[:len(o)]*.22; guarda(o,'tren','96k')
if __name__=='__main__': metro(); ambiente(); efectos()
