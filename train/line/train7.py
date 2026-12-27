import re
import os,sys
GPU='--gpu' in sys.argv
if GPU: sys.argv.remove('--gpu')
os.environ['HIP_VISIBLE_DEVICES']='1' if GPU else '-1'
import guard;guard.on(9.,3.) # if this ever takes too much memory, this program stops and nothing else does
import torch,numpy as np,time,sys,json,math,argparse
from net2 import *; from ink2 import *
A=argparse.ArgumentParser();[A.add_argument('--'+k,type=t,default=v) for k,t,v in [('d',int,192),('L',int,7),('h',int,6),('steps',int,12000),('bs',int,160),('lr',float,8e-4),('out',str,'m.pt'),('init',str,''),('drop',float,.1),('rest',float,8),('every',int,1000),('mix',str,'train:1,synthetic:0.35,gcse:0.7,symbols:0.05')]];a=A.parse_args()
dev='cuda' if GPU else 'cpu';torch.set_num_threads(2 if GPU else 5)
if GPU:
    assert '7800' in torch.cuda.get_device_name(0);torch.cuda.set_per_process_memory_fraction(.4);torch.backends.cudnn.enabled=False;torch.manual_seed(1);rng=np.random.default_rng(1)
class Set: # the data stays on disk; only one batch at a time is brought in
    def __init__(s,f):
        f='raw/'+f.replace('.npz','');s.p,s.f,s.t=(np.load(f'{f}.{k}.npy',mmap_mode='r') for k in'pft');s.n=np.load(f+'.n.npy');s.m=np.load(f+'.m.npy');s.po=np.concatenate([[0],np.cumsum(s.n)]);s.to=np.concatenate([[0],np.cumsum(s.m)]);s.N=len(s.n)
    def batch(s,ix,raw=False):
        n=s.n[ix];m=s.m[ix];B=len(ix);T=-(-int(n.max())//16)*16;M=int(m.max());p=np.zeros((B,T,P,2),np.float32);f=np.zeros((B,T),np.uint8);t=np.zeros((B,M),np.int64)
        for j,i in enumerate(ix): a,b=s.po[i],s.to[i];p[j,:n[j]]=s.p[a:a+n[j]];f[j,:n[j]]=s.f[a:a+n[j]];t[j,:m[j]]=s.t[b:b+m[j]]
        n=torch.as_tensor(n)
        if raw: return p,f,(np.arange(T)[None]<np.asarray(n)[:,None]),t,n,torch.as_tensor(m)
        return torch.from_numpy(p).to(dev),torch.from_numpy(f).to(dev),(torch.arange(T)[None]<n[:,None]).to(dev),torch.from_numpy(t),n,torch.as_tensor(m)
BUD=a.bs/192
def fit(S,c): # long lines cost far more, so there are fewer of them at a time
    T=int(S.n[c].max());return c[:max(8,min(len(c),int(BUD*1.5e6/T**2),int(BUD*14000/T)))]
def feed(D,pr,rng,bs):
    import queue,threading;Q=queue.Queue(6)
    def work(seed):
        r=np.random.default_rng(seed)
        while True:
            S=D[r.choice(len(D),p=pr)][0];c=r.integers(0,S.N,bs*8);c=c[np.argsort(S.n[c]+r.random(len(c)))];o=r.integers(0,8)*bs;Q.put(S.batch(fit(S,c[o:o+bs]),True))
    for i in range(3): threading.Thread(target=work,args=(int(rng.integers(1<<30))+i,),daemon=True).start()
    while True:
        p,f,k,t,n,m=Q.get();yield torch.from_numpy(p).to(dev),torch.from_numpy(f).to(dev),torch.from_numpy(k).to(dev),torch.from_numpy(t),n,m
def aug(p,mask,f):
    B,T=mask.shape;r=lambda s:torch.randn(B,1,1,device=dev)*s;mess=torch.rand(B,1,1,device=dev)**1.5
    # corners cut by writing fast: each piece is pulled towards a straight line
    u=torch.linspace(0,1,P,device=dev)[None,None,:,None];b=(torch.rand(B,T,1,1,device=dev)*.5*mess[...,None]);p=p*(1-b)+(p[:,:,:1]*(1-u)+p[:,:,-1:]*u)*b
    # every stroke lands a bit wrong: moved, tilted, stretched
    sid=((f&1).long().cumsum(1)-1).clamp(0,79);w=mask.float();n=torch.zeros(B,80,device=dev).scatter_add_(1,sid,w).clamp(min=1);c=torch.stack([torch.zeros(B,80,device=dev).scatter_add_(1,sid,p[...,k].mean(2)*w)/n for k in(0,1)],-1)
    g=lambda s:(torch.randn(B,80,device=dev)*s*mess[:,:,0]).gather(1,sid)[...,None];C=c.gather(1,sid[...,None].expand(-1,-1,2))
    x,y=p[...,0]-C[...,None,0],p[...,1]-C[...,None,1];an=g(.13);k=torch.exp(g(.13));sl=g(.12);x,y=(x+sl*y-an*y)*k,(y+an*x)*k;x=x+C[...,None,0]+g(.05);y=y+C[...,None,1]+g(.06)
    k=torch.exp(r(.16));x=x*k*torch.exp(r(.13));y=y*k;x=x+(r(.12)+r(.18)*mess)*y;an=r(.035)+r(.05)*mess;x,y=x-an*y,y+an*x;y=y+r(.12);y=y*(1+(r(.03)*mess*x).clamp(-.35,.35))
    p=torch.stack([x,y],-1);p=p+torch.randn_like(p)*(torch.rand(B,1,1,1,device=dev)**2)*.04
    q=torch.randn(B,2,2,device=dev)*.03*(1+mess);fr=torch.rand(B,2,1,device=dev)*3+.5;ph=torch.rand(B,2,1,device=dev)*6.28;X=x.flatten(1)
    p=p+torch.stack([(q[:,0,None]*torch.sin(fr[:,0]*X+ph[:,0])[...,None]).sum(-1).view_as(x),(q[:,1,None]*torch.sin(fr[:,1]*X+ph[:,1])[...,None]).sum(-1).view_as(x)],-1)
    return p*mask[...,None,None]
def greedy(lo,n):
    b=lo.argmax(-1).cpu().numpy();out=[]
    for r,k in zip(b,n): 
        r=r[:k];out.append([int(c) for i,c in enumerate(r) if c and (i==0 or c!=r[i-1])])
    return out
class Real: # lines by people kept out of training, marked symbol by symbol
    def __init__(s,f,only=None):
        s.q=[]
        for e in json.load(open(f,encoding='utf8')):
            if only and not e.get(only): continue
            p,fl=patches([np.array(x,np.float32)[:,:2] for x in e['strokes']])
            if len(p)<=420: s.q.append((p,fl,[DOT if c==ID['·'] else c for c in e['t']]))
        s.q.sort(key=lambda q:len(q[0]))
DOT=ID['×']
def right(net,E): g=[[DOT if c==ID['·'] else c for c in x] for x in run(net,E.q)];return sum(a==q[2] for a,q in zip(g,E.q))/len(E.q)
class Exam:
    def __init__(s,f):
        s.q=[]
        for e in json.load(open(f,encoding='utf8')):
            p,fl=patches([np.array(x,np.float32)[:,:2] for x in e['strokes']]);s.q.append((p,fl,re.sub(r'\^(\d)',r'^(\1)',e['want']).replace('×','x').replace('·','x')))
        s.q.sort(key=lambda q:len(q[0]))
def plain(ids): # tokens to the checker's way of writing
    o='';st=[]
    for i in ids:
        c=TOK[i]
        if c=='Ƒ': o+='((';st.append('))')
        elif c=='¦': o+=')/('
        elif c=='^': o+='^(';st.append(')')
        elif c=='_': o+='_(';st.append(')')
        elif c=='√': o+='√(';st.append(')')
        elif c=='}': o+=st.pop() if st else ''
        else: o+='x' if c in'×·' else c
    return o+''.join(reversed(st))
def run(net,items):
    net.eval();o=[]
    with torch.no_grad(),torch.autocast(dev,dtype=torch.bfloat16):
        for i in range(0,len(items),128):
            q=items[i:i+128];T=max(len(x[0]) for x in q);p=torch.zeros(len(q),T,P,2,device=dev);f=torch.zeros(len(q),T,dtype=torch.uint8,device=dev);n=[len(x[0]) for x in q]
            for j,x in enumerate(q): p[j,:n[j]]=torch.from_numpy(x[0]);f[j,:n[j]]=torch.from_numpy(x[1])
            mask=torch.arange(T,device=dev)[None]<torch.tensor(n,device=dev)[:,None];o+=greedy(net(p,f,mask).float(),n)
    net.train();return o
def score(net,E): 
    g=[plain(x) for x in run(net,E.q)];ok=[a.lower()==q[2].lower() for a,q in zip(g,E.q)];return sum(ok)/len(ok),[(q[2],a) for a,q,k in zip(g,E.q,ok) if not k]
def valid(net,S,N=1500):
    net.eval();ix=np.argsort(S.n[:N]);good=0;ed=0
    with torch.no_grad(),torch.autocast(dev,dtype=torch.bfloat16):
        for i in range(0,len(ix),200):
            b=ix[i:i+200];p,f,mask,t,n,m=S.batch(b);g=greedy(net(p,f,mask).float(),n.tolist())
            for x,y,k in zip(g,t.tolist(),m.tolist()): good+=x==y[:k]
    net.train();return good/len(ix)
if __name__=='__main__':
    net=Net(a.d,a.L,a.h,a.drop).to(dev)
    if a.init: net.load_state_dict(torch.load(a.init)['w'])
    print('parameters',sum(p.numel() for p in net.parameters()),flush=True)
    D=[(Set(k+'.npz'),float(w)) for k,w in (x.split(':') for x in a.mix.split(','))];V=Set('valid2.npz');X={k:Exam(f'exam_{k}.json') for k in('uji','messy')};Y={'real':Real('dev7.json'),'real GCSE':Real('dev7.json','g'),'habits':Real('hab7.json')};BEST=0
    pr=np.array([d.N*w for d,w in D]);pr/=pr.sum();print('lines',[d.N for d,_ in D],'mix',pr.round(2),flush=True)
    dec=[p for n,p in net.named_parameters() if p.ndim>1];nod=[p for n,p in net.named_parameters() if p.ndim<2]
    opt=torch.optim.AdamW([{'params':dec,'weight_decay':.02},{'params':nod,'weight_decay':0}],lr=a.lr,betas=(.9,.98));ema={k:v.clone() for k,v in net.state_dict().items()}
    t0=time.time();run_=0;first=1;CK=a.out+'.resume'
    if os.path.exists(CK):
        c=torch.load(CK,map_location=dev);net.load_state_dict(c['net']);opt.load_state_dict(c['opt']);ema=c['ema'];first=c['st']+1;rng=np.random.default_rng(first);print('carrying on from',first,flush=True)
    B=feed(D,pr,rng,a.bs)
    for st in range(first,a.steps+1):
        if GPU and a.rest: time.sleep(a.rest/1000) # a breath between steps, so the screen always gets its turn
        lr=a.lr*min(1,st/600)*(.5+.5*math.cos(math.pi*st/a.steps))+1e-6
        for g in opt.param_groups: g['lr']=lr
        p,f,mask,t,n,m=next(B)
        
        with torch.autocast(dev,dtype=torch.bfloat16): lo=net(aug(p,mask,f),f,mask)
        l=F.ctc_loss(lo.float().log_softmax(-1).transpose(0,1).cpu(),t,n,m,zero_infinity=True)
        opt.zero_grad();l.backward();torch.nn.utils.clip_grad_norm_(net.parameters(),1.);opt.step();run_+=l.detach()
        if st%10==0:
            k=min(.9995,(1+st)/(10+st))**10
            with torch.no_grad():
                for q,v in net.state_dict().items(): ema[q].lerp_(v,1-k)
        if st%a.every==0 or st==200:
            w={k:v.clone() for k,v in net.state_dict().items()};net.load_state_dict(ema);s={k:score(net,x) for k,x in X.items()};v=valid(net,V)
            y={k:right(net,e) for k,e in Y.items()};print(f"{st} {time.time()-t0:.0f}s loss {run_.item()/a.every:.3f} | "+' '.join(f'{k} {z:.3f}' for k,z in y.items())+f" | google {v:.3f} uji {s['uji'][0]:.3f} messy {s['messy'][0]:.3f}",flush=True);run_=0
            torch.save({'w':net.state_dict(),'cfg':net.cfg},a.out);net.load_state_dict(w)
        if st%250==0: torch.save({'net':net.state_dict(),'opt':opt.state_dict(),'ema':ema,'st':st},CK+'.tmp');os.replace(CK+'.tmp',CK)
