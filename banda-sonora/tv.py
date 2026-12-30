# Torreverso: dos universos, tres capas cada uno (calma, batalla y jefe) que suenan a la vez. Un tictac los une a todos
from zt import *
BM=12
def at(m,b,q=0): return m.at(b,q*4)
def fl(n,d,v=1): # flauta de caña
    f=hz(n); e=adsr(d,.05,.4,.8,.14); t=np.arange(len(e))/SR; fr=f*(1+.007*np.sin(PI2*5.2*t)*np.minimum(1,t*3)-.03*np.exp(-t*26)); p=np.cumsum(fr)/SR; y=np.sin(PI2*p)+.3*np.sin(PI2*2*p)+.12*np.sin(PI2*3*p)+bp(rng.standard_normal(len(t)),f*.9,min(9000,f*3))*.35; return y*e*v*.3
def lira(n,v=1): # cuerda pulsada
    f=hz(n); N_=int(SR/f); m=int(SR*1.8); b=lp(rng.standard_normal(N_),6500); y=np.zeros(m); y[:N_]=b
    from scipy.signal import lfilter
    a=np.zeros(N_+2); a[0]=1; a[N_]=-.498; a[N_+1]=-.498; return lfilter([1],a,y)*v*.5
PR=[('E2',['E3','G3','B3','D4']),('E2',['E3','G3','B3','D4']),('C2',['E3','G3','C4','D4']),('D2',['D3','A3','D4','E4']),('E2',['E3','G3','B3','D4']),('G2',['D3','G3','B3','D4']),('A2',['E3','A3','C4','E4']),('B1',['Eb3','A3','B3','Eb4'])]
MP=[[(0,'B4',1.4),(1.5,'D5',.5),(2,'E5',1.8)],[(.5,'G5',.5),(1,'E5',.9),(2,'D5',.5),(2.5,'B4',1.4)],[(0,'C5',1.4),(1.5,'D5',.5),(2,'E5',1),(3,'G5',.9)],[(0,'A5',1.9),(2,'E5',1.8)],[(0,'B5',1.4),(1.5,'A5',.5),(2,'G5',1),(3,'E5',.9)],[(0,'D5',1.4),(1.5,'E5',.5),(2,'G5',1.8)],[(0,'E5',.9),(1,'C5',.9),(2,'A4',1.8)],[(0,'B4',2.8)]]
def prehistoria():
    m=Mix(104,BM,6); bt=m.bar/4
    for b in range(BM):
        r,c=PR[b%8]; m.add('pad',pad([hz_(x,-12) for x in c[:3]],m.bar*1.02,900),m.at(b),.5)
        for i in range(16):
            if (i*5)%16<9: m.add('mar',mar(hz_(c[(i*3)%4],12 if i%4==2 else 0),.85 if i%4==0 else .55),m.at(b,i),.62,.3*(-1)**i)
        for q,n,d in MP[b%8]:
            if b<8 or b%2: m.add('fla',fl(n,d*bt*.95,.8),at(m,b,q)+rng.random()*.015,.62,-.15)
        for i,(s,f,sl) in enumerate(((0,170,0),(3,230,0),(6,200,1),(8,170,0),(11,230,0),(14,260,1))): m.add('con',conga(f,.8 if s%8==0 else .55,bool(sl)),m.at(b,s),.5,.35)
        for s in range(0,16,2): m.add('shk',shk(.5 if s%4 else .8),m.at(b,s),.28,-.4)
        for q in range(4): m.add('tic',tick(.7 if q%2==0 else .45),at(m,b,q),.3,.1)
        m.add('low',sub(r,m.bar*.6,.45),m.at(b),.34)
    st(m,'tpre1',{'pad':(.5,0),'mar':(.35,.15),'fla':(.6,.3),'con':(.25,0),'shk':(.15,0),'tic':(.4,.1),'low':(0,0)},-22,ech=m.bar*3/16)
    m=Mix(104,BM,6); ks=[]
    for b in range(BM):
        r,c=PR[b%8]
        for s,v in((0,1),(3,.6),(6,.8),(10,.9),(12,.55),(14,.7)): ks.append(m.at(b,s)); m.add('tai',taiko(v),m.at(b,s),.5,.1*(-1)**s)
        for s in(4,12): m.add('sn',clap(.8),m.at(b,s),.4); m.add('sn',snare(.6),m.at(b,s),.5)
        for i,s in enumerate((0,3,6,8,11,14)): m.add('bas',bas(hz_(r,(0,0,12,0,7,12)[i]),m.bar/16*2.4,1 if i%3==0 else .75,900),m.at(b,s),.46)
        for i in range(16):
            if i%4: m.add('str',strs(hz_(c[(0,1,2,1)[i%4]],12 if i in(7,15) else 0),m.bar/16*.7,.6,2400),m.at(b,i),.42,.3*(-1)**i)
        for s in range(0,16): m.add('hat',hat(.55 if s%4==2 else .3),m.at(b,s),.4,.3)
        if b%4==3:
            for s in range(8,16): m.add('tai',logd('E2',.2,.4+.05*s),m.at(b,s),.4,.4*(-1)**s)
        if b%2==0: m.add('brs',np.stack([brass(r,m.bar*.35,.8)]*2,1),m.at(b),.45); m.add('brs',np.stack([brass(hz_(r,7),m.bar*.2,.7)]*2,1),m.at(b,6),.35)
    st(m,'tpre2',{'tai':(.35,0),'sn':(.35,0),'bas':(.05,0),'str':(.3,.08),'hat':(.1,0),'brs':(.6,.1)},-19,ks,('bas','str'),ech=m.bar*3/16)
    jefe('tpre3',104,PR,0)
def jefe(name,bpm,CHs,tr):
    m=Mix(bpm,BM,6); ks=[]
    for b in range(BM):
        r,c=CHs[b%8]; sh=tr+(1 if b>=8 else 0); m.add('cho',choir([hz_(x,sh) for x in c[:3]]+[hz_(c[0],12+sh)],m.bar*.97,1,a=.1),m.at(b),.9)
        for i in range(16): m.add('str',strs(hz_(c[(0,2,1,2)[i%4]],sh),m.bar/16*.72,.95 if i%4==0 else .6,3000),m.at(b,i),.55,.28*(-1)**i)
        for s,v in((0,1),(2,.6),(4,.8),(6,.7),(8,1),(10,.6),(11,.7),(12,.8),(14,.9)): ks.append(m.at(b,s)); m.add('tai',taiko(v),m.at(b,s),.44)
        for s,n in((0,0),(6,1),(8,3),(12,0)): m.add('brs',np.stack([brass(hz_(r,12+sh+n),m.bar/16*4,1,.02)]*2,1),m.at(b,s),.48)
        for q in range(4): m.add('tic',metal(.5,480),at(m,b,q),.25)
        if b%4==0: m.add('cra',crash(.9),m.at(b),.6); m.add('cra',tubular('E2',.9),m.at(b),.6)
    st(m,name,{'cho':(.8,.1),'str':(.25,0),'tai':(.3,0),'brs':(.45,0),'tic':(.5,0),'cra':(.6,0)},-18,ks,('str','cho'),.35)
MI=[('D2',['D3','F3','A3','E4']),('G2',['D3','G3','B3','E4']),('D2',['D3','F3','A3','E4']),('C2',['C3','G3','C4','E4']),('Bb1',['D3','F3','Bb3','D4']),('F2',['C3','F3','A3','C4']),('G2',['D3','G3','B3','D4']),('A1',['C#3' if 0 else 'Db3','G3','A3','E4'])]
MM=[[(0,'A5',1.9),(2,'G5',.5),(2.5,'F5',.5),(3,'E5',.9)],[(0,'D5',1.9),(2,'B4',1.8)],[(0,'F5',.9),(1,'G5',.9),(2,'A5',1.8)],[(0,'G5',1.4),(1.5,'E5',2.2)],[(0,'F5',1.9),(2,'D5',.9),(3,'F5',.9)],[(0,'A5',1.9),(2,'C5',1.8)],[(0,'B4',.9),(1,'D5',.9),(2,'G5',1.8)],[(0,'E5',1.4),(1.5,'Db5',2.2)]]
def mitologia():
    m=Mix(100,BM,6); bt=m.bar/4
    for b in range(BM):
        r,c=MI[b%8]; m.add('cho',choir([hz_(x,0) for x in c[:3]],m.bar*1.02,.55,((400,90),(850,120),(2300,220)),.8,1.4),m.at(b),.5); m.add('low',sub(r,m.bar*.9,.36),m.at(b),.32)
        for i in range(16):
            k=(0,1,2,3,2,1,3,2)[i%8]
            if i%16!=15: m.add('lir',lira(hz_(c[k],12 if i>=8 else 0),.8 if i%4==0 else .5),m.at(b,i),.5,.35*np.sin(i))
        for q,n,d in MM[b%8]:
            if b<8 or b%2==0: m.add('fla',fl(n,d*bt*.95,.75),at(m,b,q)+rng.random()*.015,.55,.12)
        for q in range(4): m.add('tic',tick(.7 if q%2==0 else .45),at(m,b,q),.3,-.1)
        if b%4==0: m.add('bel',tubular(hz_(r,24),.5),m.at(b),.3)
    st(m,'tmit1',{'cho':(.8,0),'low':(0,0),'lir':(.5,.2),'fla':(.65,.3),'tic':(.4,.1),'bel':(.8,.2)},-22,ech=m.bar*3/16)
    m=Mix(100,BM,6); ks=[]
    for b in range(BM):
        r,c=MI[b%8]
        for s,v in((0,1),(4,.55),(6,.7),(8,.9),(12,.55),(14,.7),(15,.5)): ks.append(m.at(b,s)); m.add('tai',taiko(v),m.at(b,s),.46)
        for s in(4,12): m.add('sn',snare(.9),m.at(b,s),.55)
        for s in(10,11,13): m.add('sn',snare(.35),m.at(b,s),.4,.2)
        for i in range(16): m.add('str',strs(hz_(c[(0,0,2,1,0,0,3,1)[i%8]],0),m.bar/16*.72,.9 if i%4==0 else .58,2800),m.at(b,i),.5,.3*(-1)**i)
        for i in range(8): m.add('bas',bas(hz_(r,(0,0,12,0,0,7,12,7)[i]),m.bar/8*.75,1 if i%4==0 else .7,900),m.at(b,i*2),.42)
        for s in range(0,16,2): m.add('hat',hat(.5 if s%4 else .3),m.at(b,s),.4,.3)
        if b%2==0:
            for s,n in((0,0),(3,7),(6,12)): m.add('brs',np.stack([brass(hz_(r,12+n),m.bar/16*(3 if s<6 else 8),.85)]*2,1),m.at(b,s),.4)
        if b%4==3: m.add('sn',rise(m.bar*.9,.6),m.at(b),.5)
    st(m,'tmit2',{'tai':(.35,0),'sn':(.35,0),'str':(.3,.05),'bas':(.05,0),'hat':(.1,0),'brs':(.6,.12)},-19,ks,('bas','str'),ech=m.bar*3/16)
    jefe('tmit3',100,MI,0)
    print('finales',.5+240/104*BM,.5+240/100*BM)
if __name__=='__main__': prehistoria(); mitologia()
