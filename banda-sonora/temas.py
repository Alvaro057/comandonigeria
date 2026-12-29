from syn import *
import sys
V=1
def eq(x,lo=1.,mid=1.,hi=1.): return x+(lo-1)*lp(x,75)+(mid-1)*bp(x,1200,3600,1)+(hi-1)*hp(x,7000)
IR=room(); IRL=room(2.8,4200)
def line(m,bus,fn,start,seq,g=1,pan=0,sw=0,hum=.004):   # seq: [(paso, nota, dur en pasos, fuerza)]
    for st,n,d,v in seq: b,s=divmod(st,16); off=sw*m.bar/16 if s%2 else 0; m.add(bus,fn(n,d*m.bar/16,v),m.at(start+b,s)+off+rng.random()*hum,g,pan)
def drum(m,bus,fn,start,bars,steps,g=1,pan=0,sw=0,hum=.003):
    for b in range(bars):
        for q in steps: s,v=(q if isinstance(q,tuple) else (q,1)); m.add(bus,fn(v*(.93+rng.random()*.12)),m.at(start+b,s)+(sw*m.bar/16 if s%2 else 0)+rng.random()*hum,g,pan)
fk=lambda n,d,v:kal(n,v); fm=lambda n,d,v:mar(n,v); fb=lambda n,d,v:bell(n,2.4,v)
def mix(m,ks,sends,duckb=(),dep=.5,rel=.18,ir=None,ech=None,wet=1):
    if 'V' in globals(): print({k:round(20*np.log10(np.sqrt((x[m.len//4:m.len]**2).mean())+1e-9),1) for k,x in m.b.items()})
    dk=duck(m,ks,dep,rel); out=np.zeros((m.n,2)); rv=np.zeros((m.n,2)); ec=np.zeros((m.n,2))
    for k,x in m.b.items(): y=x*dk if k in duckb else x; out+=y; a=sends.get(k,(0,0)); rv+=y*a[0]; ec+=y*a[1]
    if ech: e=echo(ec,ech); out+=e; rv+=e*.3
    return out+verb(rv,ir if ir is not None else IR)*wet

def noche():   # Menú: afro tranquilo, 106
    m=Mix(106,32); ch=[(['G3','Bb3','D4','F4','A4'],'G1'),(['Eb3','G3','Bb3','D4','F4'],'Eb1'),(['D3','F3','Bb3','C4','F4'],'Bb1'),(['C3','F3','A3','C4','E4'],'F1')]
    A=[(0,'D5',3,1),(3,'F5',3,.8),(6,'G5',4,.95),(12,'F5',2,.7),(14,'D5',2,.8),(16,'Bb4',3,.95),(19,'D5',3,.75),(22,'F5',6,.9),(32,'D5',3,1),(35,'F5',3,.8),(38,'Bb5',4,1),(44,'A5',2,.75),(46,'F5',2,.75),(48,'G5',6,.95),(58,'F5',2,.6),(60,'D5',2,.7),(62,'C5',2,.6)]
    B=[(0,'G5',2,1),(3,'G5',2,.7),(6,'Bb5',4,.95),(11,'A5',2,.7),(14,'G5',2,.8),(16,'F5',4,.9),(22,'D5',4,.85),(28,'F5',4,.75),(32,'Bb5',2,1),(35,'A5',2,.75),(38,'F5',4,.9),(43,'D5',3,.7),(48,'C5',3,.9),(51,'D5',3,.8),(54,'F5',5,.9),(60,'A5',4,.7)]
    for c in range(8):
        for i,(n,r) in enumerate(ch):
            b=c*4+i; m.add('pad',pad(n[1:4],m.bar*.98,900 if c%8 in(0,1,6) else 1500),m.at(b),.8)
            for s,d,v in [(0,5,.8),(6,3,.5),(10,5,.65)] if c not in(6,) else [(0,14,.75)]:
                for k,x in enumerate(n): m.add('ep',ep(x,d*m.bar/16,v),m.at(b,s)+k*.007,.2,(k-2)*.12)
            if c not in(0,6):
                nx=ch[(i+1)%4][1]; q=[(0,4,1,None),(6,3,.8,None),(10,2,.75,None),(13,3,.85,nx)]
                for s,d,v,to in q: m.add('low',logd(hz_n(r,12),d*m.bar/16*.95,v,hz_n(to,12) if to else None),m.at(b,s),.62)
    ks=[]
    for b in range(32):
        c=b//4; full=c not in(0,6)
        if full:
            for s in (0,8): ks.append(m.at(b,s)); m.add('kick',kick(.95),m.at(b,s),.8)
            if b%4==3: m.add('kick',kick(.6),m.at(b,14),.7)
        drum(m,'per',shk,b,1,[(s,1 if s%4==2 else .55 if s%2==0 else .38) for s in range(16)],.42,.3,.12)
        if c>0: drum(m,'per',rim,b,1,[(3,.9),(6,.75),(11,.9),(14,.7)],.3,-.25,.12)
        if full: drum(m,'cl',snap if c<4 else clap,b,1,[(4,.9),(12,1)],.85)
        if c in(2,3,4,5,7): drum(m,'per',lambda v:conga(232,v),b,1,[(2,.6),(7,.8),(10,.7)],.42,.42,.1); drum(m,'per',lambda v:conga(172,v),b,1,[(5,.6),(13,.85)],.42,-.42,.1)
        if c in(4,5): drum(m,'per',lambda v:hat(v,True),b,1,[(2,.5),(6,.5),(10,.5),(14,.6)],.35,.15)
    for s0,sq in [(4,A),(8,A),(12,B),(16,A),(20,B),(28,A)]: line(m,'mel',fk,s0,sq,.76,-.12,.1)
    for s0 in (16,20): line(m,'mel2',fb,s0,[(8,'D6',4,.5),(24,'Bb5',4,.45),(40,'F6',4,.5),(56,'C6',4,.45)],.85,.4)
    line(m,'mel',fk,24,[(0,'G5',4,.8),(8,'D5',4,.6),(16,'F5',4,.75),(24,'Bb4',4,.55),(32,'D5',4,.7),(40,'F5',4,.6),(48,'C5',4,.7),(54,'D5',2,.55),(56,'F5',2,.6),(58,'G5',2,.65),(60,'A5',2,.7),(62,'C6',2,.75)],.6)
    m.add('fx',rise(m.bar*2,.6),m.at(26),.5); m.add('fx',crash(.8),m.at(28),.6); m.add('fx',crash(.6),m.at(16),.5)
    return master(m,eq(mix(m,ks,{'ep':(.2,0),'pad':(.35,0),'mel':(.3,.34),'mel2':(.5,.3),'per':(.1,0),'cl':(.16,0),'fx':(.3,0)},('pad','ep','low'),.42,.2,ech=3*60/106/4),1.35,1.9,.7))

def hz_n(n,up=0):   # nombre de nota a número, con octavas
    if n is None: return None
    p=n.rstrip('0123456789'); return N[p]+12*(int(n[len(p):])+1)+up

def mercado():   # Tienda: marimba juguetona, 98
    m=Mix(98,24); sw=.24; ch=[(['Bb3','D4','Eb4','G4'],'C2'),(['A3','C4','Eb4','G4'],'F1'),(['A3','C4','D4','F4'],'Bb1'),(['Bb3','D4','F4','A4'],'G1')]
    R1=[(0,'G4',2,1),(2,'Bb4',2,.7),(4,'C5',2,.9),(7,'Eb5',1,.7),(8,'D5',2,.95),(10,'C5',2,.65),(12,'Bb4',2,.8),(16,'A4',2,.95),(18,'C5',2,.7),(20,'Eb5',3,.95),(24,'F5',2,.9),(26,'Eb5',1,.6),(28,'C5',2,.8),(32,'D5',2,1),(34,'F5',2,.7),(36,'D5',2,.8),(39,'Bb4',1,.7),(40,'C5',2,.9),(42,'Bb4',2,.65),(44,'A4',2,.75),(48,'Bb4',3,.95),(52,'D5',2,.8),(54,'G4',4,.85),(60,'F4',2,.6),(62,'Gb4',2,.6)]
    R2=[(0,'G5',1,1),(2,'G5',1,.7),(4,'Eb5',2,.85),(8,'C5',2,.9),(11,'Eb5',1,.7),(12,'G5',2,.9),(16,'F5',1,1),(18,'F5',1,.7),(20,'Eb5',2,.85),(24,'C5',2,.9),(28,'A4',2,.8),(32,'D5',1,1),(34,'D5',1,.7),(36,'F5',2,.85),(40,'Bb5',2,1),(43,'A5',1,.7),(44,'F5',2,.85),(48,'G5',4,1),(56,'D5',2,.7),(58,'F5',2,.7),(60,'G5',2,.8)]
    ks=[]
    for c in range(6):
        for i,(n,r) in enumerate(ch):
            b=c*4+i; br=c==4
            for s,d,v in ([(2,1.6,.7),(6,1.2,.55),(10,1.6,.7),(15,1.2,.5)] if not br else [(0,12,.7)]):
                for k,x in enumerate(n): m.add('ep',ep(x,d*m.bar/16,v),m.at(b,s)+(sw*m.bar/16 if s%2 else 0)+k*.003,.24,(k-1.5)*.2)
            r0=hz_n(r,12); nx=hz_n(ch[(i+1)%4][1],12); 
            for s,x,d,v in [(0,r0,3,1),(4,r0+7,2,.7),(7,r0+12,1,.6),(8,r0,2,.85),(11,r0+10,1,.6),(12,r0+7,2,.75),(14,nx-1,2,.7)]:
                if c>0 or i>1: m.add('low',logd(x,d*m.bar/16*.8,v),m.at(b,s)+(sw*m.bar/16 if s%2 else 0),.5)
            if br: m.add('pad',pad(n,m.bar*.97,1300),m.at(b),.75)
            if not br:
                for s in (0,7,10) if b%2 else (0,8): t=m.at(b,s)+(sw*m.bar/16 if s%2 else 0); ks.append(t); m.add('kick',kick(.85,52,120,.28),t,.72)
            drum(m,'cl',snap,b,1,[(4,1),(12,1)],1.05,.1); drum(m,'per',shk,b,1,[(s,.9 if s%4==0 else .5) for s in range(0,16)],.36,-.3,sw)
            if c>0 and not br: drum(m,'per',hat,b,1,[(2,.7),(6,.7),(10,.7),(13,.4),(14,.8)],.34,.3,sw); drum(m,'per',rim,b,1,[(3,.6),(9,.5),(15,.7)],.22,-.4,sw)
            if c in(2,3,5): drum(m,'per',lambda v:conga(250,v,True),b,1,[(6,.7),(14,.8)],.36,.45,sw); drum(m,'per',lambda v:conga(185,v),b,1,[(11,.7)],.4,.45,sw)
    line(m,'mel',fm,0,R1,.72,-.1,sw); line(m,'mel',fm,4,R1,.72,-.1,sw); line(m,'mel',fm,8,R2,.7,-.1,sw); line(m,'mel',fm,12,R2,.7,-.1,sw); line(m,'mel',fm,20,R1,.72,-.1,sw)
    for s0 in (12,20): line(m,'mel2',fk,s0,[(6,'C6',2,.6),(14,'G5',2,.5),(22,'A5',2,.6),(30,'Eb6',2,.5),(38,'F6',2,.6),(46,'D6',2,.5),(54,'Bb5',2,.6),(62,'D6',2,.5)],.42,.45,sw)
    line(m,'mel2',fb,16,[(0,'G5',6,.8),(8,'Bb5',6,.7),(16,'A5',6,.8),(24,'C6',6,.7),(32,'F5',6,.8),(40,'A5',6,.7),(48,'D6',6,.8),(56,'Bb5',6,.7)],.42,.1)
    m.add('fx',crash(.55),m.at(8),.5); m.add('fx',rise(m.bar,.5),m.at(19),.5); m.add('fx',crash(.6),m.at(20),.5)
    return master(m,eq(mix(m,ks,{'ep':(.16,0),'mel':(.2,.16),'mel2':(.4,.3),'cl':(.2,0),'per':(.08,0),'pad':(.3,0),'fx':(.3,0)},('ep','pad'),.3,.16,ech=60/98*.75),1.4,1.9,.7))

def partida():   # Asedio, Defensa y demás: 124, con empuje
    m=Mix(124,32); ch=[('G',['G3','Bb3','D4'],'G1'),('Eb',['G3','Bb3','Eb4'],'Eb1'),('Bb',['F3','Bb3','D4'],'Bb1'),('F',['F3','A3','C4'],'F1')]; ch2=[('G',['G3','Bb3','D4'],'G1'),('Eb',['G3','Bb3','Eb4'],'Eb1'),('C',['G3','C4','Eb4'],'C2'),('D',['Gb3','A3','D4'],'D2')]
    H1=[(0,'G4',3,1),(3,'Bb4',3,.85),(6,'D5',4,1),(12,'C5',2,.8),(14,'Bb4',2,.8),(16,'G4',3,.95),(19,'Bb4',3,.85),(22,'Eb5',6,1),(30,'D5',2,.75),(32,'D5',3,1),(35,'Bb4',3,.85),(38,'F5',6,1),(46,'D5',2,.7),(48,'C5',3,.95),(51,'A4',3,.85),(54,'C5',4,.95),(60,'D5',4,.85)]
    H2=[(0,'D5',3,1),(3,'G5',3,.95),(6,'F5',4,.95),(12,'D5',4,.85),(16,'Eb5',3,1),(19,'G5',3,.95),(22,'Bb5',6,1),(30,'A5',2,.8),(32,'G5',3,1),(35,'Eb5',3,.9),(38,'C5',5,.95),(44,'Eb5',4,.85),(48,'D5',6,1),(54,'Gb5',4,.95),(60,'A5',4,.95)]
    ks=[]
    for b in range(32):
        c=b//4; _,n,r=(ch2 if c in(3,5,7) else ch)[b%4]; br=c==4; hi=c in(2,3,6,7); r0=hz_n(r,12)
        arp=[n[0],n[1],n[2],n[1]]; 
        for s in range(16):
            x=hz_n(arp[(s*3)%4 if c%2 else s%4])+(12 if s%8>=4 else 0); m.add('arp',pluck(x,m.bar/16*.8,.95 if s%4==0 else .62,1500+ (2600 if hi else 1100)*(.5+.5*np.sin((b*16+s)/128*PI2))),m.at(b,s),.85,.45 if s%2 else -.45)
        m.add('pad',pad(n+[hz_n(n[0],12)],m.bar*.98,2300 if hi else 1300,.08,.4),m.at(b),.62)
        if not br and c>0:
            for s in range(0,16,2):
                v=1 if s%4==2 else .72; x=r0+(12 if s in(6,14) else 0); m.add('low',bas(x,m.bar/16*1.5,v,700 if hi else 430),m.at(b,s),.62)
        elif br: m.add('low',logd(r0,m.bar*.9,.8),m.at(b),.5)
        if not br and c>0 or c==0 and b>=2:
            for s in (0,4,8,12): ks.append(m.at(b,s)); m.add('kick',kick(1),m.at(b,s),.86)
        if c>0 and not br:
            drum(m,'cl',clap,b,1,[(4,1),(12,1)],.6); drum(m,'cl',snare,b,1,[(4,.6),(12,.6)]+([(15,.4)] if b%2 else []),.5); drum(m,'per',lambda v:hat(v,True),b,1,[(2,.8),(6,.8),(10,.8),(14,.8)],.4,.1); drum(m,'per',hat,b,1,[(s,.5 if s%2 else .7) for s in range(16)],.3,-.2)
        if hi: drum(m,'per',lambda v:conga(225,v),b,1,[(3,.8),(6,.7),(11,.8),(14,.7)],.4,.4); drum(m,'per',rim,b,1,[(0,.5),(3,.7),(6,.7),(10,.7),(13,.6)],.22,-.4)
        if b%8==7: drum(m,'cl',snare,b,1,[(s,.4+.6*(s-8)/8) for s in range(8,16)],.42)
    line(m,'mel',lead,8,H1,.74); line(m,'mel',lead,12,H2,.74); line(m,'mel',lead,24,H1,.74); line(m,'mel',lead,28,H2,.74)
    for s0,sq in ((24,H1),(28,H2)): line(m,'mel2',lambda n,d,v:pluck(hz_n(n,-12),d,v,2400,9),s0,sq,.8)
    line(m,'mel2',fb,16,[(0,'D6',4,.8),(6,'Bb5',4,.6),(12,'G5',4,.6),(16,'Eb6',4,.8),(22,'Bb5',4,.6),(28,'G5',4,.6),(32,'D6',4,.8),(38,'F5',4,.6),(44,'Bb5',4,.6),(48,'C6',4,.8),(54,'A5',4,.6),(60,'F5',4,.6)],.45,.2)
    for b in (7,15,22): m.add('fx',rise(m.bar*(2 if b==22 else 1),.7),m.at(b),.55)
    for b in (4,8,16,24): m.add('fx',crash(.8),m.at(b),.55)
    return master(m,eq(mix(m,ks,{'arp':(.16,.22),'pad':(.25,0),'mel':(.22,.26),'mel2':(.3,.2),'cl':(.14,0),'per':(.05,0),'fx':(.35,0)},('pad','arp','low','mel2'),.62,.17,ech=60/124*.75),1.1,1.,.65))

def duelo():   # Combates: medio tiempo tenso, 140
    m=Mix(140,24); ch=[(['G3','Bb3','D4'],'G1'),(['G3','Bb3','D4'],'G1'),(['G3','Bb3','Eb4'],'Eb1'),(['Gb3','A3','D4'],'D1')]
    M=[(0,'G5',4,1),(6,'D5',4,.7),(12,'Eb5',4,.85),(16,'D5',4,.9),(22,'Bb4',4,.7),(28,'C5',4,.8),(32,'Eb5',4,1),(38,'Bb4',4,.7),(44,'G4',4,.8),(48,'Gb4',6,.95),(56,'A4',4,.8),(60,'D5',4,.85)]
    L=[(0,'G4',6,1),(6,'A4',2,.8),(8,'Bb4',6,1),(14,'A4',2,.8),(16,'G4',8,1),(24,'D5',8,.95),(32,'Eb5',6,1),(38,'D5',2,.8),(40,'C5',6,.95),(46,'Bb4',2,.8),(48,'A4',8,1),(56,'Gb4',4,.9),(60,'A4',4,.9)]
    ks=[]
    for b in range(24):
        c=b//4; n,r=ch[b%4]; r0=hz_n(r,0)+12; nx=hz_n(ch[(b+1)%4][1],0)+12; br=c==3
        for s,d,v in ([(0,2.5,1),(3,2,.8),(6,2.5,.9),(10,2,.8),(14,2,.85)] if not br else [(0,14,.8)]):
            for k,x in enumerate(n): m.add('str',pad([hz_n(x,-12),hz_n(x)],d*m.bar/16,1900 if d<5 else 1100,.012,.16,3),m.at(b,s),.62*v*(.75 if c==0 else 1),(k-1)*.35)
        if c in(1,2,4,5):
            for s,d,v,to in [(0,6,1,None),(7,3,.8,None),(10,5,.95,nx if b%2 else None)]: m.add('low',sub(r0,d*m.bar/16*.95,v,to),m.at(b,s),.52)
            for s in ((0,7,10) if b%2==0 else (0,3,10)): ks.append(m.at(b,s)); m.add('kick',kick(1,46,190,.3),m.at(b,s),.72)
            drum(m,'cl',snare,b,1,[(8,1)],.95); drum(m,'cl',clap,b,1,[(8,1)],.7)
            for s in range(0,16,2 if b%4!=3 else 1): drum(m,'per',hat,b,1,[(s,.85 if s%4==0 else .6)],.42,.18)
            if b%2: [m.add('per',hat(.35+.09*k),m.at(b,12)+k*m.bar/16/3*1.0,.42,.18) for k in range(6)]
            if b%4==1: [m.add('per',hat(.7-.07*k),m.at(b,6)+k*m.bar/32,.4,-.25) for k in range(4)]
            drum(m,'per',rim,b,1,[(3,.6),(11,.7),(14,.5)],.24,-.4); drum(m,'per',lambda v:conga(120,v),b,1,[(5,.8),(13,.9)],.45,.4)
        else:
            drum(m,'per',lambda v:conga(92,v),b,1,[(0,1),(6,.7),(10,.8)],.8); drum(m,'per',hat,b,1,[(s,.5) for s in range(0,16,4)],.34,.2); drum(m,'cl',snap,b,1,[(8,.8)],.5)
        if b%8==7 or b==11: drum(m,'cl',snare,b,1,[(s,.35+.65*(s-10)/6) for s in range(10,16)],.55)
    for s0 in (0,4,12,16): line(m,'mel',fb,s0,M,.82,.15)
    for s0 in (8,20): line(m,'ld',lead,s0,L,.6); line(m,'ld',lambda n,d,v:lead(hz_n(n,-12),d,v),s0,L,.26)
    for s0 in (16,20): line(m,'mel',lambda n,d,v:pluck(hz_n(n,-12),1.2*m.bar/16,v,2600),s0,[(s,['G4','D5','Bb4','D5'][s//2%4] if s//16%4<2 else ['G4','Eb5','Bb4','Eb5'][s//2%4] if s//16%4==2 else ['Gb4','D5','A4','D5'][s//2%4],2,.8 if s%8==0 else .5) for s in range(0,64,2)],.42,-.3)
    for b,d in ((3,1),(14,2)): m.add('fx',rise(m.bar*d,.8),m.at(b),.6)
    for b in (4,8,16,20): m.add('fx',crash(.9),m.at(b),.6)
    return master(m,mix(m,ks,{'str':(.22,.05),'mel':(.42,.3),'ld':(.28,.24),'cl':(.2,0),'per':(.08,0),'fx':(.4,0)},('str','mel'),.42,.14,ir=IRL,ech=60/140*1.5))
if __name__=='__main__':
    for k in sys.argv[1:] or ['noche','mercado','partida','duelo']: save(k,globals()[k]())
