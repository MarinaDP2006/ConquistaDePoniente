# Comprueba que cada instrumento suena en las notas escritas y con qué fuerza mientras toca. Uso: VSCO=… python afinado.py [nombre…]
import os,sys; os.environ['PISTAS']='1'; import numpy as np; from concurrent.futures import ProcessPoolExecutor
from partituras import TODAS; from orquesta import SR,FUENTE
def una(k):
    o=TODAS[k](); m,fin=o.toca(); out=[]; ev=[(o.seg(t),o.seg(t+d)+(3 if i.split('_')[0] in('harp','timp','glock','marimba') or 'pizz' in i else .5),n,i.split('_')[0]) for i,t,d,n,v,*_ in o.ev if n is not None]; F={}
    tot={}
    for st,b in o.pistas.items():
        y=(b**2).mean(1); y=y[:len(y)//SR*SR].reshape(-1,SR).mean(1); y=y[y>4e-6]; r=20*np.log10(np.sqrt(y.mean())+1e-9) if len(y) else -99
        if st.startswith('perc'): tot[st]=(r,None); continue
        E=[x for x in ev if x[3]==st]; q=[]; x=b.mean(1); w=32768
        for t in np.arange(.5,fin-1,1.7):
            s=x[int(t*SR):int(t*SR)+w]; 
            if len(s)<w or np.sqrt((s**2).mean())<.002: continue
            A=np.abs(np.fft.rfft(s*np.hanning(w)))**2; f=np.fft.rfftfreq(w,1/SR); z=(f>60)&(f<3000); mi=np.zeros(len(f),bool); no={n for a,c,n,_ in E if a-.1<t+w/SR and c>t}
            for n in no:
                h0=440*2**((n-69)/12)
                for h in range(1,14): 
                    if h0*h<3000: d=max(h0*h*.021,2.2); mi|=(f>h0*h-d)&(f<h0*h+d)
            q.append((A[z&mi].sum()/A[z].sum(),A[z].sum()))
        q=np.array(q); tot[st]=(r,float((q[:,0]*q[:,1]).sum()/q[:,1].sum()) if len(q) else None)
    return k,tot
if __name__=='__main__':
    L=[k for k in TODAS if not sys.argv[1:] or any(a in k for a in sys.argv[1:])]
    with ProcessPoolExecutor(3) as ex:
        for k,t in ex.map(una,L): print(f'{k:16}',' '.join(f"{s}:{r:.0f}dB/{'--' if q is None else round(q*100)}%" for s,(r,q) in sorted(t.items(),key=lambda x:-x[1][0])),flush=True)
