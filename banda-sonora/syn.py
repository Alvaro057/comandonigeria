import numpy as np, scipy.signal as S
SR=44100; rng=np.random.default_rng(7); PI2=2*np.pi
N={'C':0,'Db':1,'D':2,'Eb':3,'E':4,'F':5,'Gb':6,'G':7,'Ab':8,'A':9,'Bb':10,'B':11}
def hz(n):
    if isinstance(n,(int,float)): return 440*2**((n-69)/12)
    p=n.rstrip('0123456789-'); return 440*2**((N[p]+12*(int(n[len(p):])+1)-69)/12)
def lp(x,f,o=2): return S.sosfilt(S.butter(o,min(f,SR*.45),'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2): return S.sosfilt(S.butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
def bp(x,a,b,o=2): return S.sosfilt(S.butter(o,[a,b],'band',fs=SR,output='sos'),x,axis=0)
def T(d): return np.arange(int(d*SR))/SR
def adsr(d,a,dc,s,r):
    n=int((d+r)*SR); t=np.arange(n)/SR; e=np.where(t<a,t/max(a,1e-4),s+(1-s)*np.exp(-(t-a)/max(dc,1e-4))); rel=t>d; e[rel]=e[rel]*np.exp(-(t[rel]-d)/(r/5)); return e*np.minimum(1,(n-np.arange(n))/200)
def saw(f,t,ph=0):
    # sierra sin dientes: PolyBLEP
    dt=f/SR; p=(f*t+ph)%1; y=2*p-1; a=p<dt; y[a]-=(lambda q:q+q-q*q-1)(p[a]/dt); b=p>1-dt; y[b]-=(lambda q:q*q+q+q+1)((p[b]-1)/dt); return y
class Mix:
    def __init__(s,bpm,bars,tail=4): s.bpm=bpm; s.bar=240/bpm; s.len=int(round(bars*s.bar*SR)); s.n=s.len+int(tail*SR); s.b={}
    def at(s,bar,step=0): return (bar+step/16)*s.bar
    def add(s,bus,x,t,g=1,pan=0):
        B=s.b.setdefault(bus,np.zeros((s.n,2))); i=int(t*SR); 
        if x.ndim==1: a=(pan+1)*np.pi/4; x=np.stack([x*np.cos(a),x*np.sin(a)],1)*1.414
        x=x[:max(0,s.n-i)]; B[i:i+len(x)]+=x*g
# ── Instrumentos ──
def ep(n,d,v=1):   # piano eléctrico
    f=hz(n); e=adsr(d,.004,.9,.25,.5); t=np.arange(len(e))/SR; m=np.sin(PI2*f*14*t)*np.exp(-t*14)*.5*v+np.sin(PI2*f*t)*1.1*np.exp(-t*2.2)*v; y=np.sin(PI2*f*t+m)*e+.25*np.sin(PI2*2*f*t)*e*np.exp(-t*3); tr=.12*np.sin(PI2*4.6*t); return np.stack([y*(1-tr),y*(1+tr)],1)*.5
def kal(n,v=1):   # kalimba
    f=hz(n); t=T(1.5); y=np.sin(PI2*f*t)*np.exp(-t*4.2)+.28*np.sin(PI2*f*5.4*t)*np.exp(-t*22)+.14*np.sin(PI2*f*2*t)*np.exp(-t*9); y+=lp(rng.standard_normal(len(t)),2600)*np.exp(-t*160)*.3; return y*v*np.minimum(1,t*900)*.55
def mar(n,v=1):   # marimba
    f=hz(n); t=T(.9); return (np.sin(PI2*f*t)*np.exp(-t*8)+.35*np.sin(PI2*f*3.93*t)*np.exp(-t*26)+.1*np.sin(PI2*f*9.2*t)*np.exp(-t*60))*v*np.minimum(1,t*1200)*.6
def bell(n,d=2.4,v=1):
    f=hz(n); t=T(d); m=np.sin(PI2*f*3.51*t)*2.2*np.exp(-t*2.6); return np.sin(PI2*f*t+m)*np.exp(-t*2.1)*v*.4*np.minimum(1,t*800)
def pad(ns,d,cut=1500,a=.5,r=1.2,mov=.35):
    e=adsr(d,a,3,.85,r); t=np.arange(len(e))/SR; o=np.zeros((len(e),2))
    for n in ns:
        f=hz(n)
        for k,c in enumerate((-9,-4,3,8)): y=saw(f*2**(c/1200),t,rng.random()); o[:,k%2]+=y; o[:,1-k%2]+=y*.35
    o=lp(o,cut); q=lp(o,cut*.45); w=(.5+.5*np.sin(PI2*mov*t+rng.random()*6))[:,None]; return (q*(1-w)+o*w)*e[:,None]*.09
def pluck(n,d,v=1,cut=3200,det=6):
    f=hz(n); e=adsr(d,.003,.13,.12,.12); t=np.arange(len(e))/SR; L=saw(f*2**(det/1200),t,rng.random())+saw(f/2,t,.3)*.4; R=saw(f*2**(-det/1200),t,rng.random())+saw(f/2,t,.3)*.4; y=np.stack([L,R],1); b=lp(y,cut*.32); h=lp(y,cut); w=np.exp(-t*16)[:,None]; return (b*(1-w)+h*w)*e[:,None]*v*.3
def lead(n,d,v=1,glide=None):
    f=hz(n); e=adsr(d,.012,.5,.65,.18); t=np.arange(len(e))/SR; fr=np.full(len(t),f); 
    if glide: g=hz(glide); fr=f*(g/f)**np.exp(-t*38)
    fr=fr*(1+.005*np.sin(PI2*5.4*t)*np.minimum(1,t*3)); p=np.cumsum(fr)/SR; y=sum(np.sin(PI2*k*p)/k**1.25 for k in range(1,9))+.25*np.sin(PI2*p*.5); return y*e*v*.3
def logd(n,d,v=1,to=None):   # tambor grave afinado
    f=hz(n); e=adsr(d,.002,.42,.18,.09); t=np.arange(len(e))/SR; g=f*(1+1.1*np.exp(-t*42)); 
    if to: k=np.clip((t-d*.35)/(d*.3),0,1); g=g*(hz(to)/f)**k
    y=np.sin(PI2*np.cumsum(g)/SR); y=np.tanh(y*1.9)*.8+.12*np.sin(PI2*np.cumsum(g*2)/SR)*np.exp(-t*9); return y*e*v*.8
def sub(n,d,v=1,to=None):   # 808
    f=hz(n); e=adsr(d,.003,1.3,.45,.12); t=np.arange(len(e))/SR; g=f*(1+2.4*np.exp(-t*55))
    if to: k=np.clip((t-d*.55)/(d*.3),0,1); g=g*(hz(to)/f)**k
    return np.tanh(np.sin(PI2*np.cumsum(g)/SR)*2.3)*e*v*.72
def bas(n,d,v=1,cut=520):
    f=hz(n); e=adsr(d,.004,.16,.45,.06); t=np.arange(len(e))/SR; y=saw(f,t)+saw(f*1.004,t,.4)+.9*np.sin(PI2*f*t)*2; return np.tanh(lp(y,cut)*.55)*e*v*.75
def kick(v=1,lo=48,p=165,l=.36): t=T(l); f=lo+p*np.exp(-t*38); return (np.tanh(np.sin(PI2*np.cumsum(f)/SR)*1.7)*np.exp(-t*9.5)+hp(rng.standard_normal(len(t)),2500)*np.exp(-t*420)*.25)*v*np.minimum(1,(len(t)-np.arange(len(t)))/400)
def snare(v=1): t=T(.24); return (bp(rng.standard_normal(len(t)),900,7800)*np.exp(-t*21)*.95+np.sin(PI2*(185+60*np.exp(-t*60))*t)*np.exp(-t*24)*.6)*v
def clap(v=1):
    t=T(.32); e=sum(np.where(t>=d,np.exp(-(t-d)*(190 if i<3 else 17)),0) for i,d in enumerate((0,.011,.021,.031))); return bp(rng.standard_normal(len(t)),800,4200)*e*v*.75
def rim(v=1): t=T(.09); return (np.sin(PI2*1720*t)*.6+np.sin(PI2*820*t)*.7+hp(rng.standard_normal(len(t)),2000)*.25)*np.exp(-t*78)*v
def hat(v=1,o=False): t=T(.3 if o else .07); return hp(rng.standard_normal(len(t)),7200,4)*np.exp(-t*(13 if o else 75))*v*.6
def shk(v=1): t=T(.11); return bp(rng.standard_normal(len(t)),4200,11000)*np.minimum(1,t/.022)*np.exp(-np.maximum(0,t-.022)*48)*v*.55
def conga(f=210,v=1,slap=False): t=T(.32); g=f*(1+.35*np.exp(-t*60)); return (np.sin(PI2*np.cumsum(g)/SR)*np.exp(-t*(26 if slap else 11))+bp(rng.standard_normal(len(t)),700,3200)*np.exp(-t*130)*(.7 if slap else .25))*v*.7
def snap(v=1): t=T(.16); return bp(rng.standard_normal(len(t)),1500,3900)*(np.exp(-t*210)+.4*np.where(t>.009,np.exp(-(t-.009)*52),0))*v*1.2
def rise(d,v=1):
    t=T(d); y=rng.standard_normal((len(t),2)); k=t/d
    # barrido de ruido hacia arriba
    out=lp(hp(y,500),2500)*(1-k)[:,None]+hp(y,3200)*k[:,None]; return out*(k**2.2)[:,None]*v*.4
def crash(v=1): t=T(2.2); return hp(rng.standard_normal((len(t),2)),4200)*np.exp(-t*2.6)[:,None]*v*.32
# ── Espacio y mezcla ──
def room(sec=1.7,bright=5200):
    t=T(sec); y=rng.standard_normal((len(t),2))*np.exp(-t*6.2/sec)[:,None]; y=lp(hp(y,260),bright); y[:int(.012*SR)]=0; return y/np.sqrt((y**2).sum(0))
def verb(x,ir): return np.stack([S.fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in (0,1)],1)
def echo(x,d,fb=.36,k=5):
    o=np.zeros_like(x); n=int(d*SR); y=x
    for i in range(1,k+1): y=lp(y,3600)[:,::-1]*fb; o[n*i:]+=y[:len(x)-n*i]
    return o/fb*.8
def duck(m,hits,depth=.55,rel=.2):
    e=np.ones(m.n); t=T(rel*3); s=1-depth*np.exp(-t/rel*2.2)
    for h in hits: i=int(h*SR); k=min(len(s),m.n-i); e[i:i+k]=np.minimum(e[i:i+k],s[:k])
    return lp(e-1,60,1)[:,None]+1
def lufs(x):
    y=S.lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x,axis=0); y=S.lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],y,axis=0); w=int(.4*SR); p=np.array([(y[i:i+w]**2).mean(0).sum() for i in range(0,len(y)-w,w//4)]); L=-.691+10*np.log10(p+1e-12); g=p[L>-70]; th=-.691+10*np.log10(g.mean())-10; return -.691+10*np.log10(p[L>th].mean())
def master(m,out,target=-17.3):
    x=out.copy(); x[:m.n-m.len]+=x[m.len:]; x=x[:m.len]   # la cola vuelve al principio: bucle sin corte
    x=hp(np.vstack([x[-SR:],x]),28)[SR:]; x=x*10**((target-lufs(x))/20)
    for _ in range(3): x=np.tanh(x/.92)*.92 if abs(x).max()>.92 else x; x=x*10**((target-lufs(x))/20)
    pk=abs(x).max(); x=x*min(1,.95/pk); return x
def save(name,x):
    import soundfile as sf, subprocess; h=SR//2; y=np.vstack([x[-h:],x,x[:h]]); sf.write(f'{name}.wav',y,SR,subtype='PCM_16'); sf.write(f'{name}_solo.wav',x,SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-y','-v','error','-i',f'{name}.wav','-c:a','libmp3lame','-b:a','112k',f'{name}.mp3'],check=True); d=abs(np.diff(np.vstack([x[-400:],x[:400]]),axis=0)).max(1); print(name,'dura',round(len(x)/SR,6),'LUFS',round(lufs(x),1),'pico',round(abs(x).max(),2),'salto en la unión',round(d[395:405].max(),3),'normal',round(d.max(),3))
