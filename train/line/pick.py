import numpy as np
from ink2 import TOK
P=lambda k:np.load(f'raw/train2.{k}.npy',mmap_mode='r')
n=P('n')[:];m=P('m')[:];p=P('p');f=P('f');t=P('t')[:];po=np.r_[0,np.cumsum(n)];to=np.r_[0,np.cumsum(m)]
bad={i for i,c in enumerate(TOK) if c in "¤_[]!%:'ΣΔ∞αβλμ" or (len(c)==1 and 'A'<=c<='Z')}
keep=[]
for i in range(len(n)):
    s=t[to[i]:to[i+1]].tolist()
    if len(s)>26 or len(s)<3 or bad&set(s): continue
    c=[TOK[k] for k in s];w=''.join(c)
    for x in('sin','cos','tan','log','ln'): w=w.replace(x,'')
    if len({x for x in w if 'a'<=x<='z'})>2: continue
    d=0;st=[];ok=True
    for x in c:
        if x in 'Ƒ√^':
            if x in st and x!='√': ok=False;break
            st.append(x)
        elif x=='}' and st: st.pop()
    if ok: keep.append(i)
keep=np.array(keep);print(len(keep),'of',len(n),[''.join(TOK[k] for k in t[to[i]:to[i+1]]) for i in keep[:10]])
np.save('raw/real.n.npy',n[keep]);np.save('raw/real.m.npy',m[keep]);np.save('raw/real.t.npy',np.concatenate([t[to[i]:to[i+1]] for i in keep]));np.save('raw/real.f.npy',np.concatenate([f[po[i]:po[i+1]] for i in keep]));np.save('raw/real.p.npy',np.concatenate([p[po[i]:po[i+1]] for i in keep]))
