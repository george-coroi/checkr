# Training lines with the things students really do: going back to add something, crossing out, going over a symbol twice, joined-up
# strokes, boxes, "a)", units, %, ratios, degrees and formulas. gen: made-up GCSE lines in one real person's symbols. real: real lines, with habits added.
import random,sys,pickle,numpy as np,os
from multiprocessing import Pool
from ink2 import *
from order import reading_order
import gen3
from gen3 import num,var,power,tough,term,expr,line as oldline
XH=dict(gen3.XH);XH.update({'o°':.5,'%':1.,':':.5,'°':.5,'of':.7})
UP='ABCDEFGHIJKLMNOPQRSTUVWXYZ'
def box(st): a=np.concatenate(st);return a[:,0].min(),a[:,1].min(),a[:,0].max(),a[:,1].max()
def wob(r,pts,k=.012):
    o=[]
    for a,b in zip(pts,pts[1:]):
        n=max(2,int(np.hypot(b[0]-a[0],b[1]-a[1])/.12)+1)
        for j in range(n): o.append([a[0]+(b[0]-a[0])*j/n+r.gauss(0,k),a[1]+(b[1]-a[1])*j/n+r.gauss(0,k)])
    o.append(list(pts[-1]));return np.array(o,np.float32)
class W: # one writer
    def __init__(s,r):
        s.r=r;k=r.random();s.u=r.choice(FW) if k<.6 else r.choice(UW) if k<.85 else None;m=r.random()**1.5;s.gap=r.uniform(-.08*m,.34);s.jit=r.uniform(0,.05+.12*m);s.sz=r.uniform(.03,.12+.16*m);s.mess=m;s.words=r.random()<.6
    def get(s,c):
        r=s.r;c={'°':'0','·':'.'}.get(c,c)
        if s.u and c in s.u and r.random()<.95: st=r.choice(s.u[c])
        elif c in POOL: st=r.choice(POOL[c])
        else: return None
        return [q.copy() for q in st]
    def glyph(s,c):
        r=s.r
        if c=='·': c='.'
        st=s.get(c)
        if c in '-=' and (st is None or r.random()<.15):
            w=r.uniform(.4,.75);th=lambda y:[wob(r,[[0,y],[w*r.uniform(.9,1.1),y+r.uniform(-.06,.06)]])];y=-.38+r.uniform(-.07,.07);return th(y) if c=='-' else th(y-r.uniform(.08,.17))+th(y+r.uniform(.05,.12))
        if c=='.' and (st is None or r.random()<.5): return [np.cumsum(np.random.default_rng(r.getrandbits(32)).normal(0,.012,(r.randint(1,5),2)),0).astype(np.float32)-np.float32([0,.02])]
        if c=='/' and (st is None or r.random()<.4): h=r.uniform(.8,1.45);w=r.uniform(.12,.75);q=wob(r,[[w,-h+.12],[0,.12]]);return [q if r.random()<.93 else q[::-1].copy()]
        if c==':': d=lambda y:np.array([[0,y],[r.uniform(.005,.05),y+r.uniform(0,.04)]],np.float32);y=r.uniform(.3,.5);a=[d(-y),d(-r.uniform(.02,.1))];return a if r.random()<.8 else a[::-1]
        if c=='%':
            o=s.get('0') or s.get('o');p=s.get('0') or o
            if o is None: return None
            def sm(st,x,y): b=box(st);k=r.uniform(.3,.42)/max(b[3]-b[1],b[2]-b[0],1e-3);return [(q-[b[0],b[1]])*k+[x,y] for q in st]
            a=sm(o,0,-1.);b=sm(p,r.uniform(.42,.62),-r.uniform(.3,.42));sl=[wob(r,[[r.uniform(.68,.85),-1.05],[r.uniform(.0,.18),.05]])];return [np.float32(q) for q in (a+sl+b if r.random()<.75 else sl+a+b)]
        if c=='¤': # signs the app has no use for: ∴ ⇒ →
            k=r.random();L=lambda *p:wob(r,[list(x) for x in p])
            if k<.45: return [L([.2,-.45],[.22,-.44]),L([0,-.05],[.02,-.04]),L([.42,-.05],[.44,-.04])][::r.choice([1,-1])]
            if k<.75: return [L([0,-.45],[.62,-.45]),L([0,-.25],[.62,-.25]),L([.5,-.65],[.85,-.35],[.5,-.05])]
            return [L([0,-.35],[.8,-.35]),L([.58,-.55],[.85,-.35],[.58,-.15])]
        if st is None: return None
        x0,y0,x1,y1=box(st);h=max(y1-y0,1e-3)
        if c=='-': k=r.uniform(.4,.8)/max(x1-x0,1e-3);return [np.float32((q-[x0,(y0+y1)/2])*k+[0,-.38+r.uniform(-.08,.08)]) for q in st]
        if c=='=': k=r.uniform(.42,.8)/max(x1-x0,1e-3);return [np.float32((q-[x0,(y0+y1)/2])*k+[0,-.38+r.uniform(-.08,.08)]) for q in st]
        t=(XH.get(c) or 1.)*r.uniform(1-s.sz*1.5,1+s.sz*1.5);k=min(t/h,1.5/max(x1-x0,1e-3));base={'+':-.12,'<':-.12,'>':-.12,'≤':-.05,'≥':-.05,'±':-.05,'×':-.15,'÷':-.12,'(':.15,')':.15,'|':.12,'∫':.35,',':.14,'.':0}.get(c,.3 if c in 'gpqy' else 0)
        an=r.gauss(0,.16*s.mess);sl=r.gauss(0,.15*s.mess);o=[]
        for q in st: q=(q-[(x0+x1)/2,y1])*k;q=np.stack([q[:,0]+sl*q[:,1],q[:,1]],1);q=np.stack([q[:,0]-an*q[:,1],q[:,1]+an*q[:,0]],1);o.append(np.float32(q+[0,base]))
        return o
class Miss(Exception): pass
def strike(r,b): # ways of crossing something out
    x0,y0,x1,y1=b;w=max(x1-x0,.2);h=max(y1-y0,.25);k=r.random();a=lambda:r.uniform(-.12,.12)*w;c=lambda:r.uniform(-.12,.12)*h
    if k<.38: q=[[x0-.1*w+a(),y1+c()],[x1+.1*w+a(),y0+c()]];return [wob(r,q if r.random()<.6 else [[q[0][0],q[1][1]],[q[1][0],q[0][1]]])]
    if k<.55: y=(y0+y1)/2+c();return [wob(r,[[x0-.15*w,y],[x1+.15*w,y+c()]])]+([wob(r,[[x0-.15*w,y+.15*h],[x1+.15*w,y+.15*h+c()]])] if r.random()<.3 else [])
    if k<.68: return [wob(r,[[x0+a(),y0+c()],[x1+a(),y1+c()]]),wob(r,[[x1+a(),y0+c()],[x0+a(),y1+c()]])]
    n=r.randint(4,12)
    if k<.9: # to and fro
        up=r.random()<.35;p=[]
        for i in range(n): f=i/(n-1);p.append([x0+w*f,(y0 if i%2 else y1)+c()] if up else [(x1+.08*w if i%2 else x0-.08*w)+a(),y0+h*f+c()*.5])
        return [wob(r,p,.02)]
    t=np.linspace(0,2*np.pi*r.uniform(2,5),n*8);f=t/t[-1];return [np.float32(np.stack([x0+w*(.15+.7*f)+.35*w*np.cos(t),(y0+y1)/2+.5*h*np.sin(t)],1))]
def put(G,dx,dy,k=1.): return [([q*k+np.float32([dx,dy]) for q in st],t) for st,t in G]
def gbox(G): return box([q for st,_ in G for q in st])
def lay(w,node): # groups (strokes of one symbol, tag) on baseline 0, and tokens
    out=[];tok=[];x=0.;r=w.r;prevh=(-1.,0.);i=0
    while i<len(node):
        n=node[i];i+=1
        if isinstance(n,str):
            fn=''.join(c for c in node[i-1:i+2] if isinstance(c,str))
            if w.words and fn in('sin','cos','tan','log') and w.u and fn in w.u: # a function name written in one go
                st=[q.copy() for q in r.choice(w.u[fn])];b=box(st);k=r.uniform(.75,1.05)/max(b[3]-b[1],1e-3);G=[([np.float32((q-[b[0],b[3]])*k) for q in st],fn)];t=list(fn);i+=2
            else:
                st=w.glyph(n)
                if st is None: raise Miss
                G=put([(st,n)],0,r.gauss(0,w.jit));t=['¤'] if n=='°' else [n]
        elif n[0]=='junk':
            G=[];xx=0.
            for c in n[1]:
                st=w.glyph(c)
                if st is None: raise Miss
                b=box(st);st=[q+np.float32([xx-b[0],0]) for q in st];xx+=b[2]-b[0]+r.uniform(.02,.2);G.append((st,'junk'))
            G=[([q for st,_ in G for q in st]+strike(r,gbox(G)),'junk')];t=[]
        elif n[0]=='^': G,t=lay(w,n[1]);G=put(G,0,prevh[0]+r.uniform(-.05,.42),r.uniform(.42,.85));t=['^']+t+['}']
        elif n[0]=='frac':
            a,ta=lay(w,n[1]);b,tb=lay(w,n[2]);k=r.uniform(.6,1.);a=put(a,0,0,k);b=put(b,0,0,k);A,B=gbox(a),gbox(b);wd=max(A[2]-A[0],B[2]-B[0])*r.uniform(1.02,1.35)+.1;m=-.38
            a=put(a,(wd-(A[2]-A[0]))/2-A[0]+r.gauss(0,.05),m-r.uniform(.08,.28)-A[3]);b=put(b,(wd-(B[2]-B[0]))/2-B[0]+r.gauss(0,.05),m+r.uniform(.08,.28)-B[1]);bar=None
            if w.u and 'bar' in w.u and r.random()<.8:
                q=r.choice(w.u['bar']);c=box(q);bar=[np.float32((z-[c[0],(c[1]+c[3])/2])*[wd/max(c[2]-c[0],1e-3),min(1.,wd/max(c[2]-c[0],1e-3))]+[0,m]) for z in q]
            bar=bar or [wob(r,[[0,m+r.uniform(-.05,.05)],[wd,m+r.uniform(-.05,.05)]])];k=r.random();G=a+[(bar,'bar')]+b if k<.84 else [(bar,'bar')]+a+b if k<.93 else b+[(bar,'bar')]+a if k<.96 else a+b+[(bar,'bar')];t=['Ƒ']+ta+['¦']+tb+['}']
        elif n[0]=='√':
            a,ta=lay(w,n[1]);A=gbox(a);top=A[1]-r.uniform(.06,.22);lead=r.uniform(.3,.5);a=put(a,lead-A[0]+.08,0);wd=(A[2]-A[0])*r.uniform(1.03,1.3)+.1;hook=None
            if w.u and '√' in w.u and r.random()<.75:
                q=r.choice(w.u['√'])
                if len(q)==1:
                    z=q[0].copy();v=int(np.argmax(z[:,1]));c=box(q);H=c[3]-c[1]
                    if 0<v<len(z)-2 and H>.2 and z[-1][0]-z[v][0]>.2: # stretch the roof to fit
                        k=(A[3]+.05-top)/H;z=(z-[z[v][0],c[1]])*k;hgt=z[v][1];rise=v+int(np.argmax(z[v:,1]<.25*hgt));ex=z[rise][0];R=z[-1][0]-ex
                        if R>.05: g=z[:,0]>ex;late=np.arange(len(z))>=rise;z[g&late,0]=ex+(z[g&late,0]-ex)*max(.1,(wd+lead-ex*0-lead*.55))/R;z=z+[lead*.55,top];hook=[np.float32(z)]
            hook=hook or [wob(r,[[0,-.35],[lead*.2,-.42],[lead*.5,A[3]+.05],[lead,top],[lead+wd,top+r.uniform(-.03,.03)]],.006)];G=[(hook,'√')]+a if r.random()<.93 else a+[(hook,'√')];t=['√']+ta+['}']
        b=gbox(G);g=w.gap*r.uniform(.4,1.6)+(.04 if out else 0)
        if isinstance(n,tuple) and n[0]=='^': g*=.4
        G=put(G,x+g-b[0],0);b=gbox(G);prevh=(b[1] if not(isinstance(n,tuple) and n[0]=='^') else prevh[0],b[3]);x=b[2];out+=G;tok+=t
    return out,tok
# ---------- what gets written ----------
N2=lambda r:list(str(r.choice([r.randint(1,9),r.randint(10,99),r.randint(10,99),r.randint(100,999)])))+(['.']+list(str(r.randint(0,99))) if r.random()<.25 else [])
fr=lambda a,b:('frac',list(a),list(b));up=lambda *k:('^',list(k))
UNIT=[['c','m'],['m'],['m','m'],['k','m'],['c','m',up('2')],['m',up('2')],['c','m',up('3')],['m',up('3')],['c','m',up('2')],['m','/','s'],['k','m','/','h'],['k','g'],['g'],['m','p','h'],['m','l']]
def formula(r):
    n=lambda:list(str(r.randint(2,20)))
    F=[['A','=','π','r',up('2')],['A','=','b','h'],['A','=',fr('1','2'),'b','h'],['A','=',fr('1','2'),'(','a','+','b',')','h'],['A','=','l','w'],['C','=','2','π','r'],['C','=','π','d'],['V','=','l','w','h'],['V','=','π','r',up('2'),'h'],['V','=',fr('1','3'),'π','r',up('2'),'h'],['V','=',fr('4','3'),'π','r',up('3')],['P','=','2','(','l','+','w',')'],['P','=',fr('F','A')],['F','=','m','a'],['D','=',fr('M','V')],['S','=',fr('D','T')],['T','=',fr('D','S')],['D','=','S','×','T'],['a',up('2'),'+','b',up('2'),'=','c',up('2')],[fr('a',['s','i','n','A']),'=',fr('b',['s','i','n','B'])],['A','=',fr('1','2'),'a','b','s','i','n','C'],['E','=','m','c',up('2')],['v','=','u','+','a','t'],['s','=','u','t','+',fr('1','2'),'a','t',up('2')],['v',up('2'),'=','u',up('2'),'+','2','a','s'],['y','=','m','x','+','c'],['r',up('2'),'=',fr('A','π')],['r','=',('√',[fr('A','π')])],['h','=',fr(['2','A'],'b')],['a','=',fr(['v','-','u'],'t')],['F','=',fr(['9','C'],'5'),'+','3','2']]
    G=[['A','=','π','×']+n()+[up('2')],['A','=']+n()+['π'],['V','=']+n()+['×']+n()+['×']+n(),['P','=']+n()+['+']+n(),['A','=']+N2(r),['V','=']+N2(r),['C','=']+N2(r),['P','=']+N2(r),['T','=']+N2(r),['A','=',fr('1','2'),'×']+n()+['×']+n(),['A','=',fr('1','2'),'(']+n()+['+']+n()+[')','×']+n(),['P','(',r.choice('ABR'),')','=',fr(n(),n())],['A','B','=']+N2(r),['A','B',up('2'),'=']+n()+[up('2'),'+']+n()+[up('2')],['B','C',up('2'),'=']+n()+[up('2'),'-']+n()+[up('2')],[r.choice(UP),'=']+n()+[r.choice('+-×÷')]+n()]
    return r.choice(F if r.random()<.45 else G)
def fresh(r):
    k=r.random();n=lambda:list(str(r.randint(2,99)))
    if k<.27: # per cent
        p=r.choice([['1','0'],['5'],['1'],['2','0'],['2','5'],['5','0'],['1','5'],['3','0'],n(),n()]);q=r.random()
        return p+['%'] if q<.2 else p+['%','=']+N2(r) if q<.55 else p+['%','o','f']+N2(r)+(['=']+N2(r) if r.random()<.5 else []) if q<.68 else ['=']+N2(r)+['%'] if q<.76 else [fr(n(),n()),'×','1','0','0','=']+N2(r)+['%'] if q<.86 else p+['%','×']+N2(r) if q<.93 else N2(r)+['×','1','.']+n()
    if k<.47: # ratio
        q=r.random();return n()+[':']+n() if q<.4 else n()+[':']+n()+['=']+n()+[':']+n() if q<.7 else ['x',':','y','=']+n()+[':']+n() if q<.8 else ['1',':']+[r.choice([*'n'])] if q<.84 else n()+[':']+n()+[':']+n()
    if k<.67: # degrees
        d=lambda:list(str(r.choice([30,45,60,90,180,360,r.randint(10,179),r.randint(10,99)])))+(['.',str(r.randint(1,9))] if r.random()<.2 else [])+[('^',['°'])];q=r.random();f=list(r.choice(['sin','cos','tan']))
        return ['x','=']+d() if q<.25 else f+['(']+d()+[')']+(['=']+N2(r) if r.random()<.6 else []) if q<.5 else f+d()+(['=']+r.choice([N2(r),[fr(['x'],n())],[fr(n(),n())]]) if r.random()<.7 else []) if q<.7 else d()+[r.choice('+-')]+d()+(['=']+d() if r.random()<.7 else []) if q<.88 else ['x','=']+f+[up('-','1'),'(']+r.choice([[fr(n(),n())],['0','.']+n()])+[')']
    if k<.93: return formula(r)
    return n()+['÷']+n()+['=']+n() if r.random()<.5 else ['3','×','1','0',up(*str(r.randint(2,9)))]+r.choice([[],['×','2','×','1','0',up(*str(r.randint(2,9)))]])
def content(r):
    L=list(fresh(r) if r.random()<.33 else oldline(r))
    flat=lambda x:isinstance(x,str)
    if flat(L[-1]) and L[-1].isdigit() and '=' in L and r.random()<.22: L+=r.choice(UNIT)
    if r.random()<.12: L=r.choice([lambda:[r.choice('abcdefgh'),')'],lambda:[r.choice('abcde'),')'],lambda:['(',r.choice('abcdefgh'),')'],lambda:[r.choice('123456789'),')'],lambda:['Q',r.choice('123456789')],lambda:['i']*r.randint(1,3)+[')'],lambda:[r.choice('123456789'),'.']])()+[('gap',)]+L
    elif r.random()<.05: L=['¤']+L
    # something wrong first, crossed out, then the right thing
    if r.random()<.2:
        spots=[i for i,x in enumerate(L) if flat(x) and x!='¤'];deep=[x[1] for x in L if isinstance(x,tuple) and x[0]=='frac' and all(map(flat,x[1]))]
        T,i=(r.choice(deep),0) if deep and r.random()<.2 else (L,r.choice(spots) if spots else 0)
        junk=[r.choice('0123456789' if r.random()<.6 else 'xy+-abn=') for _ in range(r.choice([1,1,1,2,2,3]))]
        if T is L: L=L[:i]+[('junk',junk)]+L[i:]
        else: L=[('frac',[('junk',junk)]+x[1],x[2]) if x[0]=='frac' and x[1] is T else x for x in L]
    return L
# ---------- what the hand does ----------
def habits(r,G,strong=1.): # G: [(strokes, tag)] in the order written
    n=len(G);real=[i for i,g in enumerate(G) if g[1]!='junk']
    if n>2 and r.random()<.27*strong: # goes back to add something
        for _ in range(r.choice([1,1,1,2])): i=r.randrange(n-1);g=G.pop(i);G.insert(n-1 if r.random()<.6 else r.randint(i,n-1),g)
    if r.random()<.08*strong and real: # goes over a symbol again
        i=r.randrange(len(G));st,t=G[i];d=np.float32([r.gauss(0,.04),r.gauss(0,.04)]);again=[q+d+np.random.default_rng(r.getrandbits(32)).normal(0,.012,q.shape).astype(np.float32) for q in st];G[i]=(st+again,t) if r.random()<.75 else (st+again[:1],t)
    S=[q for st,_ in G for q in st]
    if r.random()<.14*strong and len(S)>2: # does not lift the pen
        for _ in range(r.choice([1,1,2,3])):
            i=r.randrange(len(S)-1);a,b=S[i],S[i+1];d=np.hypot(*(b[0]-a[-1]))
            if d<1.1 and len(S)>2: S[i:i+2]=[np.concatenate([a,wob(r,[a[-1],b[0]],.006)[1:-1],b])]
            if len(S)<3: break
    x0,y0,x1,y1=box(S);k=r.random();e=lambda s=.06:r.gauss(0,s)
    if k<.045*strong: S.append(wob(r,[[x0-.1+e(),y1+.2+e()],[x1+.1+e(),y1+.2+e()]]));S+=[S[-1]+np.float32([e(.03),.14])] if r.random()<.35 else []
    elif k<.085*strong: a,b,c,d=x0-.25,y0-.22,x1+.25,y1+.22;S.append(wob(r,[[a+e(),b+e()],[c+e(),b+e()],[c+e(),d+e()],[a+e(),d+e()],[a+e(),b+e()]]))
    elif k<.105*strong: t=np.linspace(0,6.6,60)+r.uniform(0,6);S.append(np.float32(np.stack([(x0+x1)/2+((x1-x0)*.6+.35)*np.cos(t),(y0+y1)/2+((y1-y0)*.7+.3)*np.sin(t)],1)))
    elif k<.13*strong: p=[x0+r.random()*(x1-x0),y1+r.uniform(.1,.4)];S.append(np.float32([p,[p[0]+.03,p[1]+.02]]))
    return S
def finish(S,t,r,order=.4):
    if r.random()<order: S=[S[i] for i in reading_order(S)]
    if len(t)>42 or len(S)>70 or not t: return None
    p,f=patches([np.asarray(q,np.float32) for q in S])
    if len(p)>420 or len(p)<len(t)+sum(a==b for a,b in zip(t,t[1:])): return None
    return p.astype(np.float16),f,[ID[x] for x in t]
def made(a):
    seed,n=a;r=random.Random(seed);o=[]
    while len(o)<n:
        L=content(r);w=W(r);gap=0.
        try:
            if ('gap',) in L: i=L.index(('gap',));A,ta=lay(w,L[:i]);B,tb=lay(w,L[i+1:]);G=A+put(B,gbox(A)[2]+r.uniform(.2,1.2)-gbox(B)[0],0);t=ta+tb
            else: G,t=lay(w,L)
        except Miss: continue
        q=finish(habits(r,G),t,r)
        if q: o.append(q)
    return o
def real(a): # real lines: as written, then in a few messed-about versions
    seed,ix,times=a;r=random.Random(seed);o=[]
    for i in ix:
        x=LINES[i];q=finish(x['st'],x['t'],r,0.);o.append(q) if q else 0
        q=finish(x['st'],x['t'],r,1.);o.append(q) if q else 0
        for _ in range(times):
            seg=[v for _,v in x['seg']];done={j for v in seg for j in v}
            if not seg or len(done)!=len(x['st']): G=[([q.copy()],'') for q in x['st']]
            else: G=[([x['st'][j].copy() for j in sorted(v)],c) for c,v in sorted(x['seg'],key=lambda z:min(z[1]))]
            if r.random()<.3 and len(G)>1: # crossed something out first
                k=r.randrange(len(G));b=box(G[k][0]);src=[g for g in G if g[1] and len(g[1])==1 and g[1] not in '-=.,√' and box(g[0])[2]-box(g[0])[0]<1.6]
                if src and b[3]-b[1]>.3 and b[2]-b[0]<1.6:
                    g=r.choice(src);c=box(g[0]);kk=(b[3]-b[1])/max(c[3]-c[1],.2)*r.uniform(.8,1.1);J=[np.float32((q-[c[0],c[3]])*kk+[b[0],b[3]]) for q in g[0]];c=box(J);J+=strike(r,c);sh=c[2]-c[0]+r.uniform(.05,.25);edge=b[0]-.02
                    def move(st):
                        b2=box(st)
                        if b2[2]-b2[0]>1.6 and b2[0]<edge: return [np.where((q[:,:1]>edge),q+np.float32([sh,0]),q) for q in st]
                        return [q+np.float32([sh,0]) for q in st] if (b2[0]+b2[2])/2>edge else st
                    G=[(move(st),t) for st,t in G];G.insert(k,(J,'junk'))
            q=finish(habits(r,G,1.6),x['t'],r)
            if q: o.append(q)
    return o
def big(a): # Google's real lines: another copy in reading order when that differs, or with a habit
    seed,lo,hi=a;r=random.Random(seed);P_,F_,T_,N_,M_=RAW;o=[]
    for i in range(lo,hi):
        s,e=PO[i],PO[i+1];p=np.asarray(P_[s:e],np.float32);f=np.asarray(F_[s:e]);sid=np.cumsum(f&1)-1;S=[np.concatenate([p[sid==k][0][:1],*(z[1:] for z in p[sid==k])]) for k in range(sid[-1]+1)];t=[TOK[z] for z in T_[TO[i]:TO[i+1]]]
        ro=reading_order(S)
        if ro!=list(range(len(S))) and r.random()<.75: q=finish([S[j] for j in ro],t,r,0.)
        elif r.random()<.22: q=finish(habits(r,[([z],'') for z in S],1.6),t,r)
        else: continue
        if q: o.append(q)
    return o
def init():
    global LINES,FW,UW,POOL,RAW,PO,TO
    import json
    L,F=pickle.load(open('crohme7.pkl','rb'));LINES=[x for x in L if not x['dev']];FW=[d for d in F.values() if len(d)>=14]
    def fair(c,st): # mislabelled bits: an = that is one line, a + that is a dash
        a=np.concatenate(st);w,h=np.ptp(a[:,0]),np.ptp(a[:,1]);return h>.13*w and (len(st)>1 or h>.3*w) if c in'=≤≥÷±' else .4<h/max(w,1e-3)<2.5 if c in'+×' else h<.45*w if c=='-' else True
    for d in F.values():
        for c in list(d):
            d[c]=[v for v in d[c] if fair(c,v)]
            if not d[c]: del d[c]
    U,G=gen3.load();UW=[{c:v for c,v in d.items() if c not in'-='} for d in U.values()];POOL={}
    for d in FW:
        for c,v in d.items(): POOL.setdefault(c,[]).extend(v)
    for c,v in G.items(): POOL.setdefault({'×':'×'}.get(c,c),[]).extend(v if c not in POOL or len(POOL[c])<400 else v[:200])
    for d in UW:
        for c,v in d.items(): POOL.setdefault(c,[]).extend(v[:2])
    RAW=[np.load(f'raw/train2.{k}.npy',mmap_mode='r') for k in'pft']+[np.load('raw/train2.n.npy'),np.load('raw/train2.m.npy')];PO=np.r_[0,np.cumsum(RAW[3])];TO=np.r_[0,np.cumsum(RAW[4])]
def save(name,d):
    p,f,t=zip(*d);z=dict(p=np.concatenate(p),f=np.concatenate(f),n=np.array([len(x) for x in p]),t=np.concatenate([np.array(x,np.int16) for x in t]),m=np.array([len(x) for x in t]))
    for k,v in z.items(): np.save(f'raw/{name}.{k}.npy',v)
    print(name,len(d),'lines',flush=True)
if __name__=='__main__':
    import ctypes,time;ctypes.windll.kernel32.SetPriorityClass(ctypes.c_void_p(-1),0x40);t0=time.time();what=sys.argv[1];n=int(sys.argv[2])
    with Pool(6,init) as pool:
        if what=='made': save(sys.argv[3],[x for b in pool.imap_unordered(made,[(7000000+i,250) for i in range(n//250)]) for x in b])
        if what=='real':
            init();ix=list(range(len(LINES)));save(sys.argv[3],[x for b in pool.imap_unordered(real,[(8000000+i,ix[i::120],n) for i in range(120)]) for x in b])
        if what=='big':
            N=len(np.load('raw/train2.n.npy'));save(sys.argv[3],[x for b in pool.imap_unordered(big,[(9000000+i,i,min(N,i+1500)) for i in range(0,N,1500)]) for x in b])
    print(round(time.time()-t0),'s')
