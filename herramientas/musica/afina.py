# Mide el tono real, el ataque y el volumen de cada nota grabada. Escribe notas.json
import glob,json,re,os,sys; import numpy as np, soundfile as sf
from concurrent.futures import ProcessPoolExecutor
R=os.environ.get('VSCO','vsco-2-ce').rstrip('/')+'/'; I={'vln':'Strings/Violin Section/susVib','vln_trem':'Strings/Violin Section/Trem','vln_spic':'Strings/Violin Section/Spic','vln_pizz':'Strings/Violin Section/Pizz','vla':'Strings/Viola Section/susvib','vla_trem':'Strings/Viola Section/trem','vla_spic':'Strings/Viola Section/spic','vla_pizz':'Strings/Viola Section/pizz','vc':'Strings/Cello Section/susvib','vc_trem':'Strings/Cello Section/trem','vc_spic':'Strings/Cello Section/spic','vc_pizz':'Strings/Cello Section/pizzT','cb':'Strings/Solo Contrabass/SusVib','cb_pizz':'Strings/Solo Contrabass/Pizz','cb_spic':'Strings/Solo Contrabass/Spic','solo':'Strings/Solo Violin/Arco Vib','harp':'Strings/Harp','hn':'Brass/F Horn/sus','hn_stac':'Brass/F Horn/stac','tbn':'Brass/Tenor Trombone/sus','tbn_stac':'Brass/Tenor Trombone/stac','tba':'Brass/Tuba/sus','tpt':'Brass/Trumpet/sus','tpt_mute':'Brass/Trumpet/straightM-sus','tpt_stac':'Brass/Trumpet/stac','fl':'Woodwinds/Flute/susvib','ob':'Woodwinds/Oboe/Vib','cl':'Woodwinds/Clarinet/susLong','bn':'Woodwinds/Bassoon/vib','timp':'Percussion/Timpani','timp_roll':'Percussion/Timpani/Rolls','glock':'Percussion/Glock','marimba':'Percussion/Marimba'}
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}; RANGO={'vln':(54,100),'vla':(47,90),'vc':(35,79),'cb':(23,62),'solo':(54,106),'harp':(23,104),'hn':(34,80),'tbn':(33,75),'tba':(21,65),'tpt':(51,90),'fl':(58,100),'ob':(57,95),'cl':(48,92),'bn':(33,76),'timp':(35,58),'glock':(77,110),'marimba':(35,100)}
def mide(a):
    k,f=a; x,sr=sf.read(f,always_2d=True); m=x.mean(1); e=np.sqrt(np.convolve(m*m,np.ones(441)/441,'same')); p=e.max(); 
    if p<1e-5: return None
    on=int(np.argmax(e>p*.05)); on=max(0,on-220); g=re.search(r'_([A-G]#?)(-?\d)(?=[_.])',os.path.basename(f)); base=k.split('_')[0]; lo,hi=RANGO[base]
    seg=m[on+int(.12*sr):on+int(.12*sr)+int(1.2*sr)] if base in('timp','harp','glock','marimba') or 'pizz' in k or 'spic' in k or 'stac' in k else m[on+int(.6*sr):on+int(3*sr)]
    if len(seg)<4000: seg=m[on:on+sr]
    w=seg*np.hanning(len(seg)); n=1<<19; F=np.abs(np.fft.rfft(w,n)); fr=lambda h:h*n/sr
    c=[12*(int(g[2])+1+(k.split('_')[0] not in('solo','harp')))+N[g[1][0]]+('#' in g[1])] if g else list(range(lo,hi+1)); c=[q for q in c if lo<=q<=hi]
    if not c: return dict(i=k,f=f[len(R):],mal='sin candidato')
    def punt(hz):
        s=0
        for h in range(1,9):
            i=fr(hz*h); 
            if i>len(F)-9: break
            s+=np.log(F[int(i*.992):int(i*1.008)+2].max()+1e-6)/h**.5
            j=fr(hz*(h-.5)); s-=.75*np.log(F[int(j*.992):int(j*1.008)+2].max()+1e-6)/h**.5
        return s
    q=max(c,key=lambda q:punt(440*2**((q-69)/12)))
    hz=440*2**((q-69)/12); cen=[];  # afinación fina con los primeros armónicos
    for h in(1,2,3):
        a0,b0=int(fr(hz*h)*2**(-.8/12)),int(fr(hz*h)*2**(.8/12)); j=a0+int(np.argmax(F[a0:b0+1])); cen.append((F[j]*h**.3,12*np.log2(j/fr(hz*h))))
    d=max(cen)[1]; v=re.search(r'_v(\d)',f); din=int(v[1]) if v else {'pp':1,'p':1,'mp':2,'mf':2,'f':3,'ff':4}.get((re.search(r'_(pp|p|mp|mf|ff|f)(?=[_.])',f) or [0,'mf'])[1],2)
    s=e[on+int(.3*sr):on+int(4*sr)]; r=float(np.sqrt((s**2).mean())) if len(s)>1000 else float(p); return dict(i=k,f=f[len(R):],n=round(q+d,3),nom=q,din=din,on=on,pico=float(p),rms=r,dura=round((len(m)-on)/sr,2))
if __name__=='__main__':
    T=[(k,f) for k,d in I.items() for f in sorted(glob.glob(R+d+'/*.wav'))]
    with ProcessPoolExecutor(3) as ex: L=[x for x in ex.map(mide,T,chunksize=8) if x]
    json.dump(L,open(os.path.dirname(__file__)+'/notas.json','w')); 
    for k in I:
        q=[x for x in L if x['i']==k and 'n' in x]; ma=[x for x in L if x['i']==k and 'n' not in x]; d=[x['n']-x['nom'] for x in q]; print(f"{k:10} {len(q):3} notas {min(x['nom'] for x in q) if q else 0}-{max(x['nom'] for x in q) if q else 0} desafino medio {np.mean(np.abs(d))*100:4.0f} cent, máx {max(map(abs,d))*100 if d else 0:4.0f} capas {sorted({x['din'] for x in q})} {'MAL '+str(len(ma)) if ma else ''}")
