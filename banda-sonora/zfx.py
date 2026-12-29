from zt import *
from syn import *
def nz(n): return rng.standard_normal(n)
def fadeo(x,k=300): x=x.copy(); k=min(k,len(x)//2); x[-k:]*=np.linspace(1,0,k); x[:20]*=np.linspace(0,1,20); return x
def mono_room(x,sec,br,g,pre=.01):
    t=T(sec); h=lp(nz(len(t))*np.exp(-t*6.5/sec),br); h[:int(pre*SR)]=0; h/=np.sqrt((h**2).sum()); y=np.concatenate([x,np.zeros(len(t))]); c=S.fftconvolve(x,h); y[:len(c)]+=c[:len(y)]*g; return y
def gun(body,crack,tail,f0,f1,dur,sat=2.2,br=2600,rm=.5,sec=.5):
    t=T(dur); f=f1+(f0-f1)*np.exp(-t*38); y=np.sin(PI2*np.cumsum(f)/SR)*np.exp(-t*(9/dur*.55))*body; y+=hp(nz(len(t)),1800)*np.exp(-t*240)*crack*1.4; y+=lp(nz(len(t)),br)*np.exp(-t*(6/dur))*tail+bp(nz(len(t)),350,1300)*np.exp(-t*(9/dur))*tail*.9; y=np.tanh(y*sat); return mono_room(y,sec,br*.8,rm)
def click(f,v=1,d=.05): t=T(d); return (sum(np.sin(PI2*f*r*t+r)*np.exp(-t*(90+r*30)) for r in(1,1.73,2.6,3.9))*.3+bp(nz(len(t)),f,min(f*4,15000))*np.exp(-t*170))*v
def seq(*q):
    n=max(int(a*SR)+len(x) for a,x in q); o=np.zeros(n)
    for a,x in q: i=int(a*SR); o[i:i+len(x)]+=x
    return o
def voz(d,f0,vow,grow=.5,breath=.25,pitch=None,shake=.05,seed=0):   # garganta: pulso glotal roto, formantes que se mueven y aliento
    r=np.random.default_rng(seed); t=T(d); k=t/d; n=len(t); jit=lp(r.standard_normal(n),14)*28; f=f0*(1+(pitch(k) if pitch else .25*np.sin(np.pi*k)-.15*k))*(1+shake*jit); p=np.cumsum(f)/SR; src=(2*(p%1)-1)+.7*(2*((p*.5)%1)-1); gr=1-grow*(.5+.5*np.sin(PI2*np.cumsum(27+9*lp(r.standard_normal(n),6)*20)/SR)); src=np.tanh(src*gr*1.6)+r.standard_normal(n)*breath*(.4+.6*gr); o=np.zeros(n)
    m=len(vow)-1; 
    for fi,(bw,g) in enumerate(((90,1),(130,.7),(200,.35),(280,.18))):
        c=np.interp(k,np.linspace(0,1,m+1),[v[fi] for v in vow]); H=512; y=np.zeros(n+2*H); w=np.hanning(2*H)
        for i in range(0,n,H): a=src[max(0,i-H):i+H+400]; q=c[min(n-1,i)]; a=np.pad(a,(max(0,H-i),0))[:2*H]; a=np.pad(a,(0,2*H-len(a))); z=S.lfilter(*S.iirpeak(min(q,9000),max(1.2,q/bw),fs=SR),a); y[i:i+2*H]+=z*w
        o+=y[H:H+n]*g
    e=np.minimum(1,t/(.09*d+.02))*np.minimum(1,(d-t)/(.35*d)); return np.tanh(o*1.4)*e
A=(700,1150,2500,3400); O=(430,820,2400,3200); U=(330,700,2200,3000); E=(520,1700,2500,3500); AR=(620,1350,1900,3000); I=(340,2100,2800,3600)
def meat(v=1,d=.2,s=0): t=T(d); return np.tanh((lp(nz(len(t)),700)*np.exp(-t*30)*1.6+bp(nz(len(t)),1200,4200)*np.exp(-t*(60))*(.6+.4*np.sin(PI2*70*t))+np.sin(PI2*(90+90*np.exp(-t*50))*t)*np.exp(-t*22))*1.3)*v
def grains(d,n,lo,hi,dec,seed=0,ln=.02):
    r=np.random.default_rng(seed); o=np.zeros(int((d+.1)*SR))
    for _ in range(n): a=r.random()**1.6*d; m=int(SR*ln*(.4+r.random())); i=int(a*SR); o[i:i+m]+=bp(r.standard_normal(m+60),lo,hi)[:m]*np.exp(-np.arange(m)/m*5)*np.exp(-a*dec)*(.4+r.random())
    return o
def wood(f,v=1,d=.16): t=T(d); return (np.sin(PI2*f*t)*np.exp(-t*34)+.5*np.sin(PI2*f*2.32*t)*np.exp(-t*55)+lp(nz(len(t)),2400)*np.exp(-t*120)*.8)*v
def glass(d=.7,seed=0,v=1): r=np.random.default_rng(seed); t=T(d); return sum(np.sin(PI2*r.uniform(1800,7800)*t)*np.where(t>(a:=r.random()*.25),np.exp(-(t-a)*r.uniform(9,26)),0)*r.random() for _ in range(26))*.13*v+hp(nz(len(t)),5000)*np.exp(-t*24)*.5
X={}
X['pistola']=gun(.8,.9,.5,330,95,.16,2,3600,.35,.4); X['recortada']=seq((0,gun(1.3,.8,1.2,220,48,.34,2.6,2400,.7,.8)),(.42,click(900,.35)),(.55,click(1300,.4)))
X['subfusil']=gun(.55,.8,.35,360,130,.09,2,4200,.25,.25); X['fusil']=gun(.8,1,.6,300,82,.15,2.3,3600,.4,.45); X['barredora']=gun(1.1,.7,1,240,56,.24,2.4,2600,.5,.5); X['as']=gun(1.4,1.4,1.1,420,42,.42,2.8,4200,1.1,1.5)
X['ases']=gun(.6,1,.4,420,140,.12,2,4600,.35,.35); X['casa']=gun(1,.8,.7,210,60,.14,2.6,2600,.35,.35)
t=T(.3); X['baraja']=seq((0,bp(nz(len(t)),2500,9000)*np.exp(-((t-.06)/.045)**2)*.9),(.01,click(3400,.8,.25)))
X['fichas']=seq((0,gun(1.1,.3,.5,190,62,.22,1.8,1400,.5,.5)),(.3,click(700,.3)))
t=T(.5); X['rayo']=np.tanh((np.sin(PI2*np.cumsum(300+1900*np.exp(-t*11)+140*np.sign(np.sin(PI2*58*t)))/SR)*np.exp(-t*7)+hp(nz(len(t)),3000)*np.exp(-t*12)*(np.sin(PI2*90*t)>0)*.7)*1.6)
X['carbon']=seq((0,gun(1.3,.6,1.3,170,44,.4,2.6,1900,.7,.7)),(.02,grains(.5,60,900,5200,4,3)*.7))
t=T(.35); X['ballesta']=seq((0,wood(210,1,.2)),(0,np.sin(PI2*(180+260*np.exp(-t*40))*t)*np.exp(-t*13)*.7),(.015,bp(nz(len(t)),1800,6500)*np.exp(-t*20)*.4)); X['bolas']=seq((0,gun(.7,.2,.5,300,90,.18,1.6,1800,.3,.3)),(.01,glass(.4,5,.5)))
for i in range(6): X[f'gemido{i}']=voz([1.3,1.7,1.1,1.9,1.5,.9][i],[78,62,95,70,86,104][i],[(U,O,A),(O,A,U),(E,A,O),(U,O,U),(A,AR,O),(O,E,A)][i],.55,.3,seed=i)
for i in range(4): X[f'ataque{i}']=voz([.6,.5,.7,.55][i],[130,155,115,140][i],[(O,A,E),(E,A),(U,A,AR),(A,E)][i],.75,.5,lambda k:.5*np.sin(np.pi*k)**.6,.09,seed=20+i)
for i in range(4): X[f'cae{i}']=seq((0,meat(.6,.2)),(.02,voz([.7,.9,.6,.8][i],[120,95,140,105][i],[(A,O,U),(AR,U),(E,O),(A,U)][i],.8,.6,lambda k:-.55*k,.1,seed=40+i)*.85),(.1,grains(.35,26,300,1800,4,i)*.6))
for i in range(3): X[f'elfo{i}']=voz([1,.8,1.2][i],[190,230,170][i],[(E,A,O),(I,E,A),(A,E,U)][i],.55,.35,seed=60+i)
for i in range(2): X[f'perro{i}']=seq((0,voz(.28,150+40*i,(AR,A,O),.8,.7,lambda k:.6*np.exp(-k*6)-.2,.1,seed=70+i)),(.34,voz(.3,140+30*i,(A,AR,U),.8,.7,lambda k:.5*np.exp(-k*6)-.2,.1,seed=75+i))) if i else voz(1,72,(AR,O,AR,U),.95,.7,None,.09,seed=77)
X['aullido']=mono_room(voz(2.6,300,(U,O,O,U),.12,.2,lambda k:.5*np.sin(np.pi*np.minimum(1,k*1.4))**.7-.15*k,.012,seed=80),2,2600,.8); X['reno']=voz(1,120,(O,AR,A,U),.9,.6,lambda k:.7*np.sin(np.pi*k)-.2*k,.12,seed=81)
X['jefe']=mono_room(voz(2.2,52,(U,AR,A,O,U),.85,.6,lambda k:.6*np.sin(np.pi*k),.08,seed=90),2.2,2000,.9); X['jefa']=mono_room(voz(2,330,(U,O,A,E,A),.35,.35,lambda k:.7*k**2,.03,seed=91),2.2,3600,.8); X['muerejefe']=mono_room(seq((0,voz(2.4,80,(A,AR,O,U),.9,.7,lambda k:.3-.8*k,.1,seed=92)),(0,meat(1,.4))),2.4,2200,1)
for i in range(3): X[f'carne{i}']=meat(1,.16+.03*i)
X['cabeza']=seq((0,meat(1.2,.24)),(.005,wood(520,.7,.1)),(.02,grains(.25,30,700,4200,6,9)))
for i in range(3): X[f'madera{i}']=seq((0,wood(96+i*9,.8,.13)),(.05,grains(.05,3,1500,4200,0,i)*.25)); X[f'nieve{i}']=grains(.14,46,900,5200,5,10+i,.012)*.8+0; X[f'piedra{i}']=seq((0,wood(150+20*i,.35,.08)),(0,grains(.08,14,1600,6500,8,20+i,.01)*.7))
X['rompe0']=seq((0,wood(130,1,.2)),(.01,grains(.3,34,600,4600,5,30))); X['rompe1']=seq((0,wood(105,1,.2)),(.03,wood(190,.7)),(.02,grains(.35,40,500,4000,5,31)))
X['clava']=seq((0,wood(240,1,.12)),(0,click(1700,.4)),(.13,wood(260,.8,.12)),(.13,click(1800,.35)))
t=T(1.4); X['puerta']=mono_room(seq((0,np.tanh((np.sin(PI2*(46+50*np.exp(-t*20))*t)*np.exp(-t*4)+lp(nz(len(t)),500)*np.exp(-t*6))*2)),(.1,(2*((np.cumsum(70+45*np.sin(PI2*1.1*t)+30*lp(nz(len(t)),9)*9)/SR)%1)-1)*bp(np.ones(len(t)),200,900)*0+bp((2*((np.cumsum(62+30*np.sin(PI2*.9*t))/SR)%1)-1),500,1700)*np.sin(np.pi*t/1.4)*.45)),1.2,2200,.5)
for i in range(2): t=T(1.5); X[f'bum{i}']=mono_room(np.tanh((np.sin(PI2*np.cumsum(34+(120-25*i)*np.exp(-t*13))/SR)*np.exp(-t*3.6)*1.5+lp(nz(len(t)),1500-300*i)*np.exp(-t*5)*1.4+hp(nz(len(t)),2500)*np.exp(-t*55))*2)+grains(1.4,60,400,3600,2.5,33+i)*.4,1.8,1700,.7)
X['sacar']=seq((0,click(1100,.8)),(.05,bp(nz(int(.09*SR)),1500,5000)*np.linspace(1,0,int(.09*SR))*.4)); X['meter']=seq((0,wood(260,.6,.08)),(0,click(1500,1)),(.14,click(2300,.8)),(.2,click(1200,.9))); X['cartucho']=seq((0,click(1500,.8)),(.05,click(900,.6)))
for i in range(2): X[f'casq{i}']=seq((0,click(4600+500*i,.5,.12)),(.09,click(5200+300*i,.35,.1)),(.15,click(4900,.2,.08)))
X['seco']=seq((0,click(2100,.8)),(.035,click(1300,.5))); X['moneda']=seq((0,bell('B6',.5,.7)),(.06,bell('E7',.7,.8)))
t=T(1.3); X['trago']=seq((0,click(2600,.6)),(.05,hp(nz(int(.3*SR)),4000)*np.exp(-T(.3)*12)*.5),*[(.35+i*.2,np.sin(PI2*np.cumsum(240+260*T(.13)/.13)/SR)*np.sin(np.pi*T(.13)/.13)*.8) for i in range(3)],(.95,voz(.35,150,(A,O),.1,.5,None,.01,seed=95)*.4))
t=T(2.2); X['mejora']=mono_room(seq((0,np.sin(PI2*np.cumsum(110*2**(t*1.1))/SR)*t/2.2*np.exp(-np.maximum(0,t-1.7)*9)*.6),(0,bp(nz(len(t)),900,6000)*(t/2.2)**2*np.exp(-np.maximum(0,t-1.7)*14)*.5),*[(1.7+i*.05,bell(n,1.6,.6)) for i,n in enumerate(('D5','A5','D6','F6'))]),2,5000,.6)
X['luz']=mono_room(seq((0,wood(80,1.2,.3)),(0,click(600,1)),(.12,np.tanh(sum(np.sin(PI2*50*k*T(1.8)+k)/k for k in(1,2,3,5,7,9))*2)*np.minimum(1,T(1.8)*3)*np.exp(-T(1.8)*1.4)*.6),(.3,grains(.8,26,2500,9000,2,35)*.8)),1.4,3000,.5)
t=T(1.8); X['trueno']=mono_room(hp(nz(len(t)),1500)*np.exp(-t*30)+np.tanh(lp(nz(len(t)),420)*np.exp(-t*2.1)*(1+.6*lp(nz(len(t)),8)*20)*5),2,1400,.5); X['chispa']=np.tanh(hp(nz(int(.4*SR)),2500)*np.exp(-T(.4)*7)*(lp(nz(int(.4*SR)),60)*14>.2)*2)
X['hielo']=glass(.9,7,1.1); X['migas']=seq((0,grains(.4,70,700,5500,6,36,.016)),(0,wood(170,.5))); X['cascabel']=seq(*[(a,sum(np.sin(PI2*f*T(.5)+f)*np.exp(-T(.5)*11) for f in(2790,3520,4180,5240))*.25*v) for a,v in((0,1),(.09,.8),(.17,.9),(.28,.6))])
X['cadena']=seq(*[(i*.07+.02*np.sin(i*5),click(1400+300*(i%3),.7,.12)) for i in range(9)]); X['corazon']=seq((0,taiko(.8)[:int(.3*SR)]),(.17,taiko(.5)[:int(.3*SR)])); X['bruma']=lp(nz(int(2.4*SR)),700)*np.sin(np.pi*T(2.4)/2.4)**2
X['suelta']=seq((0,lp(nz(int(.18*SR)),2600)*np.sin(np.pi*T(.18)/.18))); X['pasa']=bp(nz(int(.3*SR)),500,2600)*np.exp(-((T(.3)-.13)/.07)**2)
def cre(x): return x if x.ndim==1 else x.mean(1)
X['ronda']=mono_room(seq((0,taiko(1.2)),(0,cre(brass('D2',1.8,1,.04))*1.1),(0,cre(brass('A2',1.8,.8,.05))*.7),(.75,taiko(1)),(.75,cre(brass('Ab2',2.2,1,.05))),(0,cre(tubular('D3',.8)))),3,2400,.7)
X['rondan']=mono_room(seq((0,timp('E2',1.2)),(0,cre(organ(['E2','B2','G3'],1.2,1))*.8),(0,tubular('E4',1)),(.65,tubular('B3',.8)),(1.3,tubular('Bb3',1)),(1.3,cre(organ(['Bb1','E3','Bb3'],1.6,1))*.8),(1.3,timp('Bb1',1))),3,3200,.7)
X['libre']=mono_room(seq((0,cre(piano('D3',2,.8))),(0,cre(piano('A3',2,.7))),(.5,cre(piano('F4',2,.7))),(1,cre(piano('E4',2.4,.6)))),2.6,2600,.6); X['libren']=mono_room(seq(*[(i*.28,box(n,1)) for i,n in enumerate(('E5','G5','B5','Gb5','E5'))]),2.4,5000,.6)
X['fin']=mono_room(seq((0,taiko(1.3)),(0,cre(choir(['D3','Ab3','D4'],3,1.2,a=.1))*2),(.5,cre(piano('A3',2,.8))),(1.1,cre(piano('F3',2,.7))),(1.8,cre(piano('D2',3,1)))),3.4,2000,.8); X['finn']=mono_room(seq((0,timp('E2',1.3)),(0,cre(choir(['E3','Bb3','E4'],3,1.2,a=.1))*2),*[(.4+i*.42*(1+i*.13),box(n,1)) for i,n in enumerate(('B5','G5','E5','C5','B4'))]),3.4,2600,.8)
# niveles por familia (LUFS aprox. con RMS del tramo fuerte)
L=lambda k:{'gemido':-22,'elfo':-23,'ataque':-19,'cae':-19,'madera':-27,'nieve':-26,'piedra':-27,'carne':-20,'casq':-31,'clava':-20,'rompe':-18,'suelta':-26,'pasa':-24,'moneda':-24,'seco':-24,'sacar':-24,'meter':-23,'cartucho':-24,'corazon':-19,'bruma':-24,'cascabel':-22,'libre':-21,'chispa':-22,'perro':-19}.get(re.sub(r'\d','',k) if k!='libren' else 'libre',-16.5)
import re,json
cur=np.zeros(int(.1*SR)); idx={}
for k,x in X.items():
    x=np.asarray(x,float); x=x-x.mean(); e=np.convolve(x**2,np.ones(1500)/1500,'same'); on=np.where(e>e.max()*1e-4)[0]; x=fadeo(x[max(0,on[0]-60):on[-1]+200]); e=np.sort(np.convolve(x**2,np.ones(2200)/2200,'same')); r=10*np.log10(e[int(len(e)*.9)]+1e-12); g=10**((L(k)+3-r)/20); x=x*g; p=abs(x).max(); 
    if p>.9: x=np.tanh(x/p*1.6)/np.tanh(1.6)*.9
    idx[k]=[round(len(cur)/SR,4),round(len(x)/SR,3)]; cur=np.concatenate([cur,x,np.zeros(int(.06*SR))])
sf.write('/tmp/fx.wav',cur,SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-i','/tmp/fx.wav','-ac','1','-c:a','libmp3lame','-b:a','96k',OUT+'fx.mp3'],check=True)
# ambiente continuo: edificio viejo que cruje, y viento del polo
def amb(name,fn,d=24):
    n=int(d*SR); x=fn(n+SR*2); f=np.linspace(0,1,SR*2)[:,None]; x[:SR*2]=x[:SR*2]*np.sqrt(f)+x[n:n+SR*2]*np.sqrt(1-f); x=x[:n]; x=x/np.sqrt((x**2).mean())*.07; x=np.tanh(x*1.0); h=SR//2; y=np.vstack([x[-h:],x,x[:h]]); sf.write('/tmp/a.wav',y,SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-i','/tmp/a.wav','-c:a','libmp3lame','-b:a','64k',OUT+name+'.mp3'],check=True)
def viejo(n):
    r=np.random.default_rng(3); o=lp(r.standard_normal((n,2)),140)*3; t=np.arange(n)/SR; o*=(1+.4*np.sin(PI2*t/12))[:,None]
    def put(x,a,p): i=int(a*SR); x=x[:max(0,n-i)]; o[i:i+len(x),0]+=x*(1-p); o[i:i+len(x),1]+=x*p
    for a in (2.2,7.5,9,14.4,19.8): d=.5+r.random()*.6; u=T(d); put(mono_room(bp(2*((np.cumsum((90+r.random()*80)*(1+.3*np.sin(PI2*r.uniform(.6,1.6)*u)))/SR)%1)-1,400,1800)*np.sin(np.pi*u/d)*.12,2,1800,.9),a,r.random())
    for a in np.arange(.8,23,1.9): f=r.uniform(900,1500); u=T(.12); put(mono_room(np.sin(PI2*np.cumsum(f*(1+u*3))/SR)*np.exp(-u*40)*.1,1.8,4000,1.2),a+r.random()*.3,.75)
    for a in(5,16.5): put(mono_room(metal(.35,140),2.6,1200,1.4),a,.2)
    return o
def viento(n):
    r=np.random.default_rng(4); t=np.arange(n)/SR; o=np.zeros((n,2))
    for c in(0,1):
        w=r.standard_normal(n); a=.5+.5*np.sin(PI2*t/8+c)*np.sin(PI2*t/24*5); o[:,c]=lp(w,320)*1.2
        for f0,k in((420,1),(760,.6),(1250,.3)):
            y=np.zeros(n); H=2048; W=np.hanning(2*H)
            for i in range(0,n-2*H,H): f=f0*(1+.35*np.sin(PI2*(i/SR)/6+f0+c)); y[i:i+2*H]+=S.lfilter(*S.iirpeak(f,9,fs=SR),w[i:i+2*H])*W
            o[:,c]+=y*k*(.25+a**2)*2.2
    return o
amb('cas0',viejo); amb('nav0',viento)
print(len(X),'sonidos',round(len(cur)/SR,1),'s',os.path.getsize(OUT+'fx.mp3')//1024,'KB'); json.dump(idx,open('zfx.json','w')); print(json.dumps(idx).replace(' ',''))
