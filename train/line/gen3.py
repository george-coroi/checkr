# GCSE-style lines laid out from real handwritten symbols
import json,random,sys,numpy as np,re
from multiprocessing import Pool
from ink import *
import xml.etree.ElementTree as ET
def box(st): a=np.concatenate(st); return a[:,0].min(),a[:,1].min(),a[:,0].max(),a[:,1].max()
def load():
    U={w:{c:[[np.array(s,np.float32) for s in st] for st in v] for c,v in d.items()} for w,d in json.load(open('uji_train.json')).items()}
    G={}; back={'\\theta':'θ','\\pi':'π','\\sqrt':'√','\\int':'∫','\\le':'≤','\\ge':'≥','\\pm':'±','\\times':'×','\\div':'÷','\\frac':'bar'}
    import glob; root=glob.glob('../mw/data/*/')[0]; need={}
    for l in open(root+'symbols.jsonl'): r=json.loads(l); need.setdefault(r['sourceSampleId'],[]).append(r)
    for sid,rs in need.items():
        try: b=open(f'{root}train/{sid}.inkml','rb').read()
        except OSError: continue
        tr=[np.array([[float(v) for v in p.split()[:2]] for p in x.split(b',') if p.strip()],np.float32) for x in re.findall(rb'<trace [^>]*>([^<]*)',b)]
        for r in rs:
            c=back.get(r['label'],r['label'])
            if len(c)==1 or c=='bar': G.setdefault(c,[]).append([tr[i] for i in r['strokeIndices']])
    return U,G
XH=dict.fromkeys('acemnorsuvwxz',.6); XH.update(dict.fromkeys('gpqy',.9)); XH.update({'(':1.25,')':1.25,'|':1.2,'+':.55,'<':.5,'>':.5,'≤':.7,'≥':.7,'±':.75,'×':.45,'÷':.5,'π':.6,'∫':1.7,'t':.9,'.':.06,',':.22})
class W:
    def __init__(s,r,U,G): s.r=r; s.G=G; s.mess=0.; s.u=r.choice(list(U.values())) if r.random()<.6 else None; m=r.random()**1.5; s.gap=r.uniform(-.08*m,.32); s.jit=r.uniform(.0,.05+.12*m); s.sz=r.uniform(.03,.12+.16*m); s.mess=m; s.flat=r.uniform(.4,.75)
    def get(s,c):
        r=s.r
        if s.u and c in s.u and r.random()<.93: st=r.choice(s.u[c])
        elif c in s.G: st=r.choice(s.G[c])
        else: st=r.choice(s.u[c] if s.u and c in s.u else s.G['x'])
        return [q.copy() for q in st]
    def glyph(s,c):
        r=s.r
        if c in '-=':
            w=r.uniform(.4,.75); th=lambda y:[np.array([[0,y],[w*.5,y+r.uniform(-.03,.03)],[w*r.uniform(.9,1.1),y+r.uniform(-.06,.06)]],np.float32)]
            y=-.38+r.uniform(-.07,.07); return th(y) if c=='-' else th(y-r.uniform(.08,.17))+th(y+r.uniform(.05,.12))
        if c=='.': 
            q=np.cumsum(np.random.default_rng(r.getrandbits(32)).normal(0,.012,(r.randint(1,5),2)),0).astype(np.float32); return [q-[0,.02]]
        if c=='/' : h=r.uniform(.8,1.45); w=r.uniform(.12,.75); q=np.array([[w,-h+.12],[w*.52+r.uniform(-.03,.03),-h/2+.1],[0,.12]],np.float32); return [q if r.random()<.93 else q[::-1].copy()]
        st=s.get(c); x0,y0,x1,y1=box(st); h=max(y1-y0,1e-3); t=XH.get(c,1.)*r.uniform(1-s.sz*1.5,1+s.sz*1.5)
        k=t/h; k=min(k,1.4/max(x1-x0,1e-3)); base={'+':-.12,'<':-.12,'>':-.12,'≤':-.05,'≥':-.05,'±':-.05,'×':-.15,'÷':-.12,'(':.15,')':.15,'|':.12,'∫':.35,',':.14}.get(c,.3 if c in 'gpqy' else 0)
        an=r.gauss(0,.16*s.mess); sl=r.gauss(0,.15*s.mess); o=[]
        for q in st:
            q=(q-[(x0+x1)/2,y1])*k; q=np.stack([q[:,0]+sl*q[:,1],q[:,1]],1); q=np.stack([q[:,0]-an*q[:,1],q[:,1]+an*q[:,0]],1); o.append(q+[0,base])
        return o
def put(st,dx,dy,k=1.): return [q*k+[dx,dy] for q in st]
def lay(w,node): # returns strokes on baseline 0, starting x=0, and tokens
    out=[];tok=[];x=0.;r=w.r
    prevh=(-1.,0.)
    for n in node:
        if isinstance(n,str): st=w.glyph(n); st=put(st,0,r.gauss(0,w.jit)); t=[n]
        elif n[0]=='^': st,t=lay(w,n[1]); st=put(st,0,prevh[0]+r.uniform(-.05,.42),r.uniform(.42,.85)); t=['^']+t+['}']
        elif n[0]=='frac':
            a,ta=lay(w,n[1]); b,tb=lay(w,n[2]); k=r.uniform(.65,1.); a=put(a,0,0,k); b=put(b,0,0,k); A,B=box(a),box(b); wd=max(A[2]-A[0],B[2]-B[0])*r.uniform(1.05,1.3)+.1; m=-.38
            a=put(a,(wd-(A[2]-A[0]))/2-A[0],m-r.uniform(.1,.25)-A[3]); b=put(b,(wd-(B[2]-B[0]))/2-B[0],m+r.uniform(.1,.25)-B[1]); bar=[np.array([[0,m+r.uniform(-.05,.05)],[wd/2,m],[wd,m+r.uniform(-.05,.05)]],np.float32)]
            st=a+bar+b if r.random()<.9 else bar+a+b; t=['Ƒ']+ta+['¦']+tb+['}']
        elif n[0]=='√':
            a,ta=lay(w,n[1]); A=box(a); top=A[1]-r.uniform(.08,.2); lead=r.uniform(.3,.5); a=put(a,lead-A[0]+.08,0)
            hook=[np.array([[0,-.35],[lead*.2,-.42],[lead*.5,A[3]+.05],[lead,top],[lead+(A[2]-A[0])*.6,top+r.uniform(-.03,.03)],[lead+(A[2]-A[0])*r.uniform(1.05,1.25)+.08,top]],np.float32)]
            st=hook+a; t=['√']+ta+['}']
        b=box(st); g=w.gap*r.uniform(.4,1.6)+(.04 if out else 0)
        if isinstance(n,tuple) and n[0]=='^': g*=.4
        st=put(st,x+g-b[0],0); b=box(st); prevh=(b[1] if not(isinstance(n,tuple) and n[0]=='^') else prevh[0],b[3]); x=b[2]; out+=st; tok+=t
    return out,tok
def num(r): return list(str(r.choice([r.randint(0,9),r.randint(0,9),r.randint(10,99),r.randint(10,99),r.randint(100,999),r.randint(10,150)])))+(['.']+list(str(r.randint(0,99))) if r.random()<.13 else [])
def var(r): return r.choice('xxxxxxyyyyzabcdefghkmnpqrstuvwx')
def power(r):
    k=r.random()
    if k<.34: return ('^',list(str(r.choice([2,2,2,3,3,4,5,6,7,8,9,10,11,12]))))
    if k<.62: return ('^',['-']+list(str(r.choice([1,1,2,2,3,4,5,6,7,8,9,10,12,15,16]))))
    if k<.72: return ('^',num(r))
    if k<.80: return ('^',(['-'] if r.random()<.4 else [])+[r.choice('123456789'),'/',r.choice('23456789')])
    if k<.90: return ('^',[r.choice('nxkmab')]+([r.choice('+-'),r.choice('123')] if r.random()<.5 else []))
    return ('^',list(str(r.randint(1,9)))+[r.choice('+-')]+list(str(r.randint(1,9))))
def tough(r): # the shapes it kept getting wrong
    k=r.random()
    if k<.16: return num(r)+['×','1','0',power(r)]+(['='] +num(r) if r.random()<.2 else [])
    if k<.34:
        o=[]
        for i in range(r.choice([1,2,2,3])): o+=([r.choice('+-×')] if o else (['-'] if r.random()<.12 else []))+([r.choice('xxxy')] if r.random()<.75 else num(r))+[power(r)]
        return o+(['=']+(num(r) if r.random()<.6 else [('frac',num(r),num(r))]) if r.random()<.4 else [])
    if k<.50: return num(r)+['/']+num(r)+(['=']+num(r) if r.random()<.3 else [])
    if k<.58: return ['1','/']+r.choice([['x'],['y'],['x',power(r)],[('√',['x'])],[('√',num(r))]])
    if k<.72:
        o=num(r)
        for _ in range(r.choice([1,2,2,3,4])): o+=[r.choice('+++-×')]+num(r)
        return o+(['=']+num(r) if r.random()<.6 else [])
    if k<.80: return num(r)
    if k<.90: return (['-'] if r.random()<.35 else [])+[('frac',num(r),num(r))]+([r.choice('+-=×')]+[('frac',num(r),num(r))] if r.random()<.4 else [])
    if k<.95: return ['('+''] [:1]+num(r)[:2]+[r.choice('+-')]+[r.choice('xy')]+[')']+[power(r)]+(['=']+num(r) if r.random()<.4 else [])
    return ['(','x']+[r.choice('+-')]+num(r)[:1]+[')','(','x']+[r.choice('+-')]+num(r)[:1]+[')']+(['x'] if r.random()<.2 else [])
def term(r,d=0):
    v=var(r); k=r.random()
    if k<.3: return num(r)
    if k<.58: return (num(r) if r.random()<.6 else [])+[v]+([('^',list(str(r.choice([2,2,2,3,3,4,5,10]))))] if r.random()<.4 else [])
    if k<.7 and d<2: return (num(r) if r.random()<.6 else [])+['(']+expr(r,d+1)+[')']+([('^',['2'])] if r.random()<.25 else [])
    if k<.8 and d<2: return [('frac',expr(r,d+1) if r.random()<.5 else num(r),expr(r,d+1) if r.random()<.3 else num(r))]
    if k<.86 and d<2: return [('√',expr(r,2) if r.random()<.25 else num(r))]
    if k<.97:
        f=r.choice(['sin','sin','cos','cos','tan','log','ln']); pre=(num(r) if r.random()<.2 else []); a=r.choice([num(r),[r.choice('xyθ')],num(r)+[r.choice('xθ')]]); up=[('^',r.choice([['2'],['-','1']]))] if r.random()<.15 else []
        return pre+list(f)+up+(['(']+a+[')'] if r.random()<.7 else a)
    return [r.choice(['π','e'])]
def expr(r,d=0):
    o=(['-'] if r.random()<.1 else [])+term(r,d)
    if r.random()<.09: o+=['/']+r.choice([num(r),num(r),[var(r)],['(']+expr(r,2)+[')'] if d<2 else num(r)])
    for _ in range(r.choice([0,1,1,2] if d==0 else [0,1,1])): o+=[r.choice('+++---×÷' if r.random()<.25 else '+-')]+term(r,d)
    return o
def line(r):
    if r.random()<.62: return tough(r)
    k=r.random()
    if k<.62: return expr(r)+[r.choice('=====<>≤≥' if r.random()<.35 else '=')]+(num(r) if r.random()<.5 else (['-'] if r.random()<.2 else [])+expr(r,1))
    if k<.72: return [var(r),'=']+(['-'] if r.random()<.25 else [])+r.choice([num(r),[('frac',num(r),num(r))],['±']+num(r),['±',('√',num(r))]])
    if k<.76: return ['∫']+term(r,1)+['d','x']+(['=']+expr(r,1) if r.random()<.4 else [])
    if k<.80: return [('frac',['d','y'],['d','x']),'=']+expr(r,1)
    if k<.83: return expr(r,1)+['+','c']
    return expr(r)
def many(a):
    seed,n=a; r=random.Random(seed); o=[]
    while len(o)<n:
        L=line(r); w=W(r,*DATA)
        try: st,t=lay(w,L)
        except KeyError: continue
        if len(t)>34 or len(st)>70: continue
        p,f=patches([np.asarray(q,np.float32) for q in st])
        if len(p)>420: continue
        o.append((p.astype(np.float16),f,[ID[x] for x in t]))
    return o
def init():
    global DATA; DATA=load()
if __name__=='__main__':
    import ctypes;ctypes.windll.kernel32.SetPriorityClass(ctypes.c_void_p(-1),0x40) or print("PRIORITY NOT SET")
    N=int(sys.argv[1]); 
    with Pool(3,init) as pool: d=[x for part in pool.imap_unordered(many,[(int(sys.argv[2])*100000+i,500) for i in range(N//500)]) for x in part]
    p,f,t=zip(*d); np.savez(sys.argv[3],p=np.concatenate(p),f=np.concatenate(f),n=np.array([len(x) for x in p]),t=np.concatenate([np.array(x,np.int16) for x in t]),m=np.array([len(x) for x in t])); print(len(d),'lines;',''.join(TOK[i] for i in t[0]),'|',''.join(TOK[i] for i in t[1]),'|',''.join(TOK[i] for i in t[2]))
