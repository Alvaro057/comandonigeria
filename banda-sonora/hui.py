# Carreras de noche: rumba eléctrica en La menor, dos capas que suenan a la vez (paseo y persecución)
from tv import *
from zt import *
BH=16
CA=[('A1',['E3','A3','C4','E4']),('G1',['D3','G3','B3','D4']),('F1',['C3','F3','A3','C4']),('E1',['B2','E3','Ab3','B3'])]
ML=[[(0,'E5',.45),(.5,'C5',.45),(1,'A4',.9),(2.5,'B4',.45),(3,'C5',.9)],[(0,'D5',.9),(1,'B4',.45),(1.5,'G4',1.4)],[(0,'C5',.45),(.5,'A4',.45),(1,'F4',.9),(2.5,'G4',.45),(3,'A4',.9)],[(0,'B4',1.4),(2,'Ab4',.45),(2.5,'B4',.45),(3,'E5',.9)]]
def hui():
    m=Mix(108,BH,6); bt=m.bar/4; ks=[]
    for b in range(BH):
        r,c=CA[b%4]; m.add('pad',pad([hz_(x,0) for x in c[:3]],m.bar*1.02,800),m.at(b),.5)
        for i,s in enumerate((0,3,6,8,11,14)): m.add('bas',bas(hz_(r,(12,12,24,12,19,12)[i]),m.bar/16*2.2,.95 if i%3==0 else .7,420),m.at(b,s),.5)
        for i,s in enumerate((0,2,3,5,6,8,10,11,13,14)):
            m.add('gui',lira(hz_(c[(0,2,1,3,2,0,2,1,3,2)[i]],0),.8 if s%8==0 else .5),m.at(b,s),.62,.25*(-1)**i)
        for s in (0,8): ks.append(m.at(b,s)); m.add('kik',kick(.8,46,120),m.at(b,s),.55)
        for s in (4,12): m.add('pal',clap(.6),m.at(b,s),.34,.15)
        for s in (6,10,14): m.add('pal',clap(.35),m.at(b,s),.24,-.25)
        for i,(s,f) in enumerate(((3,200),(7,240),(11,200),(15,250))): m.add('con',conga(f,.5),m.at(b,s),.4,.35)
        for s in range(0,16,2): m.add('shk',shk(.4 if s%4 else .6),m.at(b,s),.2,-.4)
        if b%8>=4:
            for q,n,d in ML[b%4]: m.add('mel',ep(hz_(n,0),d*bt,.7),at(m,b,q),.42,.1)
    st(m,'hui1',{'pad':(.5,0),'bas':(.05,0),'gui':(.4,.15),'kik':(.05,0),'pal':(.35,0),'con':(.25,0),'shk':(.1,0),'mel':(.5,.3)},-21,ks,('bas','pad'),.3,ech=m.bar*3/16)
    m=Mix(108,BH,6); ks=[]
    for b in range(BH):
        r,c=CA[b%4]
        for q in range(4): ks.append(m.at(b,q*4)); m.add('kik',kick(1),m.at(b,q*4),.6)
        for s in (4,12): m.add('sn',snare(.8),m.at(b,s),.45); m.add('sn',clap(.7),m.at(b,s),.3)
        for s in range(2,16,4): m.add('hat',hat(.5,True),m.at(b,s),.26,.3)
        for s in range(16): m.add('hat',hat(.3 if s%4 else .15),m.at(b,s),.26,.2)
        for i in range(16): m.add('str',pluck(hz_(c[(0,2,1,3,2,1,3,2)[i%8]],12),m.bar/16*.7,.75 if i%4==0 else .45,2300),m.at(b,i),.3,.3*(-1)**i)
        for i in range(8): m.add('bas',bas(hz_(r,(12,12,24,12)[i%4]),m.bar/8*.7,.8,700),m.at(b,i*2),.32)
        if b%8 in (0,1,2,3,6,7):
            for q,n,d in ML[b%4]: m.add('led',brass(hz_(n,-12),d*bt*.9,.7,.02),at(m,b,q),.34,-.1)
        if b%8==0: m.add('cra',crash(.7),m.at(b),.4)
        if b%8==7: m.add('cra',rise(m.bar*.9,.5),m.at(b),.4)
    st(m,'hui2',{'kik':(.05,0),'sn':(.3,0),'hat':(.1,0),'str':(.3,.2),'bas':(.05,0),'led':(.45,.15),'cra':(.5,0)},-19,ks,('bas','str'),.4,ech=m.bar*3/16)
hui()
