import numpy as np, wave
from scipy.signal import butter, sosfilt
R=44100; T=7.875; n=int(R*T); t=np.arange(n)/R; rng=np.random.default_rng(4)
lp=lambda x,f,o=4: sosfilt(butter(o,f,'low',fs=R,output='sos'),x)
hp=lambda x,f,o=2: sosfilt(butter(o,f,'high',fs=R,output='sos'),x)
bp=lambda x,a,b: sosfilt(butter(2,[a,b],'band',fs=R,output='sos'),x)
# engine: slowing slightly as truck nears (rpm 30Hz -> 24Hz)
rpm=30-6*np.clip((t-4)/3.5,0,1); ph=2*np.pi*np.cumsum(rpm)/R
eng=sum(a*np.sin(k*ph+rng.uniform(0,6)) for k,a in [(1,1),(2,.6),(3,.35),(4,.2),(6,.1)])
eng*=1+.15*np.sin(2*np.pi*3.1*t); eng=lp(eng,300)*.22
road=lp(np.cumsum(rng.normal(0,1,n)),220); road=hp(road,30); road/=np.abs(road).max(); road*=.10*(1-.5*np.clip((t-5)/2.5,0,1))
cab=bp(rng.normal(0,1,n),300,1200)*.012  # cabin hiss
bumps=np.zeros(n)
for bt in (1.3,2.9,4.6):
    i=int(bt*R); k=np.arange(int(.25*R)); bumps[i:i+len(k)]+=np.sin(2*np.pi*55*k/R)*np.exp(-k/R*18)*.25
    rat=np.arange(int(.12*R)); bumps[i+200:i+200+len(rat)]+=bp(rng.normal(0,1,len(rat)),900,3000)*np.exp(-rat/R*30)*.05
# loudspeaker chime + horn-like garble, muffled through glass: lowpass 900 Hz, quiet
pa=np.zeros(n)
for st,f in ((3.0,784),(3.35,659),(3.7,523)):
    i=int(st*R); k=np.arange(int(.9*R)); tone=sum(np.sin(2*np.pi*f*h*k/R)/h for h in (1,2,3))*np.exp(-k/R*3.5); pa[i:i+len(k)]+=tone
# muffled "voice-like" announcement shape (no words): formant-ish buzz 4.4-7.2s
ann=np.zeros(n); i0,i1=int(4.4*R),int(7.3*R); k=np.arange(i1-i0)/R
f0=150+25*np.sin(2*np.pi*1.7*k); buzz=np.sign(np.sin(2*np.pi*np.cumsum(f0)/R))
env=np.clip(np.sin(2*np.pi*2.3*k)*.5+.6,0,1)*np.clip(np.sin(2*np.pi*0.9*k+1)*.5+.7,0,1)
ann[i0:i1]=bp(buzz,350,1100)*env*np.clip(k/.1,0,1)*np.clip((k[-1]-k)/.2,0,1)
pa=pa*.12+ann*.05
# small slap echo from the wall, then glass muffle
pa=pa+np.roll(pa,int(.09*R))*.4+np.roll(pa,int(.21*R))*.2
pa=lp(pa,900,6)
mix=eng+road+cab+bumps+pa
mix=mix/np.abs(mix).max()*.85
fi=int(.08*R); mix[:fi]*=np.linspace(0,1,fi); mix[-int(.3*R):]*=np.linspace(1,0,int(.3*R))
w=wave.open('v4.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((mix*32767).astype(np.int16).tobytes()); w.close()
