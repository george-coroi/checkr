import sys,re,tarfile,numpy as np,time
from multiprocessing import Pool
from ink2 import *
LAB=re.compile(rb'normalizedLabel">([^<]*)');LAB2=re.compile(rb'type="label">([^<]*)');TR=re.compile(rb'<trace [^>]*>([^<]*)')
def work(a):
    split,b=a
    m=LAB.search(b) or LAB2.search(b)
    if not m: return None
    try: t=tokens(m[1].decode())
    except Exception: return None
    if len(t)>56: return None
    st=[]
    for x in TR.findall(b):
        q=np.array([[float(v) for v in p.split()[:2]] for p in x.split(b',') if p.strip()],np.float32)
        if len(q): st.append(q)
    if not st or len(st)>70: return None
    p,f=patches(st)
    if len(p)>420 or len(p)<len(t)+sum(a==b for a,b in zip(t,t[1:])): return None
    return split,p.astype(np.float16),f,[ID[x] for x in t]
def stream():
    with tarfile.open('../mw/full.tgz','r|gz') as T:
        for m in T:
            if m.isfile() and m.name.endswith('.inkml') and not('/synthetic/' in m.name and hash(m.name)%2): yield m.name.split('/')[-2],T.extractfile(m).read()
if __name__=='__main__':
    import guard;guard.on(6.)
    D={};n=0;t0=time.time()
    with Pool(4) as pool:
        for r in pool.imap_unordered(work,stream(),chunksize=200):
            n+=1
            if n%100000==0: print(n,{k:len(v[2]) for k,v in D.items()},round(time.time()-t0),flush=True)
            if r is None: continue
            s,p,f,t=r; d=D.setdefault(s,([],[],[])); d[0].append(p); d[1].append(f); d[2].append(t)
    for s,(p,f,t) in D.items():
        np.savez(f'{s}2.npz',p=np.concatenate(p),f=np.concatenate(f),n=np.array([len(x) for x in p]),t=np.concatenate([np.array(x,np.int16) for x in t]),m=np.array([len(x) for x in t]))
        print(s,len(t),flush=True)
