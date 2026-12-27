# what maths usually looks like: how often each symbol follows the few before it
import numpy as np,json,collections,sys
from ink2 import TOK
bad={TOK.index(c) for c in '¤_[]!%:ΣΔ∞αβλμ'}|{i for i,c in enumerate(TOK) if len(c)==1 and 'A'<=c<='Z'}
seqs=[]
for f,w in(('train2',1),('gcse',1)):
    t=np.load(f'raw/{f}.t.npy');m=np.load(f'raw/{f}.m.npy');o=np.r_[0,np.cumsum(m)]
    for i in range(0,len(m)):
        s=t[o[i]:o[i+1]].tolist()
        if not bad&set(s) and (f!='gcse' or i%3==0): seqs.append(''.join('×' if TOK[k]=='·' else TOK[k] for k in s))
print(len(seqs),'expressions',seqs[:4])
N=5;C=[collections.Counter() for _ in range(N+1)]
for s in seqs:
    s='$'*(N-1)+s+'$'
    for n in range(1,N+1):
        for i in range(N-1,len(s)): C[n][s[i-n+1:i+1]]+=1
keep={}
for n,least in((1,1),(2,2),(3,3),(4,5),(5,7)):
    for k,v in C[n].items():
        if v>=least: keep[k]=v
# contexts are needed too
ctx=collections.Counter()
for n in range(1,N+1):
    for k,v in C[n].items(): ctx[k[:-1]]+=v
P={}
import math
for k,v in keep.items(): P[k]=round(max(-9.9,math.log(v/ctx[k[:-1]])),1)
byn=[{k:v for k,v in P.items() if len(k)==n} for n in range(1,N+1)]
s='|'.join('') ; out=[]
for d in byn: out.append([''.join(sorted(d)),''.join(chr(40+min(99,int(round(-d[k]*10)))) for k in sorted(d))])
json.dump(out,open('lm.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'));import os;print({n+1:len(d) for n,d in enumerate(byn)},round(os.path.getsize('lm.json')/1e6,2),'MB')
