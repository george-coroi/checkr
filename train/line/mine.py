# Teaches the reader one person's writing from their writing sheet, without forgetting everyone else's.
# python mine.py start.pt sheet.json out.pt   Every fourth line is kept back as an honest test.
import sys;START,SHEET,OUT=sys.argv[1:4];sys.argv=['x','--bs','128']+(['--gpu'] if '--gpu' in sys.argv else [])
exec(open('train5.py',encoding='utf8').read().split("if __name__=='__main__':")[0])
import re
def toks(s): # the checker's way of writing back into tokens
    s=s.replace('−','-');o=[];st=[];i=0
    while i<len(s):
        if s.startswith('((',i) and ')/(' in s[i:]:
            d=0;j=i+1
            while True:
                d+=(s[j]=='(')-(s[j]==')');j+=1
                if d==0: break
            if s.startswith('/(',j):
                k=j+1;d=0
                while True:
                    d+=(s[k]=='(')-(s[k]==')');k+=1
                    if d==0: break
                if s[k:k+1]==')': o+=['Ƒ']+toks(s[i+2:j-1])+['¦']+toks(s[j+2:k-1])+['}'];i=k+1;continue
        if s[i] in '^√' and s[i+1:i+2]=='(':
            d=0;j=i+1
            while True:
                d+=(s[j]=='(')-(s[j]==')');j+=1
                if d==0: break
            o+=[s[i]]+toks(s[i+2:j-1])+['}'];i=j;continue
        o.append(s[i]);i+=1
    return o
E=[e for e in json.load(open(SHEET,encoding='utf8')) if e['strokes']];Q=[]
for e in E:
    t=toks(e['want']);assert all(c in ID for c in t),e['want'];p,f=patches([np.array([q[:2] for q in s],np.float32) for s in e['strokes']]);Q.append((p,f,[ID[c] for c in t],e['want']))
held=Q[2::4];mine=[q for i,q in enumerate(Q) if i%4!=2];print(len(mine),'lines to learn from,',len(held),'kept back')
c=torch.load(START,map_location=dev);net=Net(c['cfg']['d'],c['cfg']['L'],c['cfg']['h'],.1).to(dev);net.load_state_dict(c['w'])
def test(S): g=run(net,[(p,f,w) for p,f,_,w in S]);return sum(a==t for a,(_,_,t,_) in zip(g,S)),[(w,plain(a)) for a,(_,_,t,w) in zip(g,S) if a!=t]
X=Exam('exam_messy.json');X.q=X.q[::3]
a0,m0=test(held);print('before: their kept-back lines',a0,'/',len(held),m0,'| strangers',round(score(net,X)[0],3),flush=True)
D=[(Set(k),w) for k,w in(('train2',1.),('gcse2',.5))];pr=np.array([d.N*w for d,w in D]);pr/=pr.sum();B=feed(D,pr,rng,128);opt=torch.optim.AdamW(net.parameters(),lr=1e-4,weight_decay=.02);net.train()
for st in range(1,401):
    for g in opt.param_groups: g['lr']=1e-4*min(1,st/40)*(1-st/420)
    ix=rng.integers(0,len(mine),48);T=-(-max(len(mine[i][0]) for i in ix)//16)*16;p=torch.zeros(48,T,P,2);f=torch.zeros(48,T,dtype=torch.uint8);n=[];t=[]
    for j,i in enumerate(ix): q=mine[i];p[j,:len(q[0])]=torch.from_numpy(q[0]);f[j,:len(q[0])]=torch.from_numpy(q[1]);n.append(len(q[0]));t.append(torch.tensor(q[2]))
    n=torch.tensor(n);k=torch.arange(T)[None]<n[:,None];m=torch.tensor([len(x) for x in t]);l=0
    for (pp,ff,kk,tt,nn_,mm),w in(((p.to(dev),f.to(dev),k.to(dev),torch.cat(t),n,m),.5),(next(B),1.)):
        with torch.autocast(dev,dtype=torch.bfloat16): lo=net(aug(pp,kk,ff),ff,kk)
        l=l+w*F.ctc_loss(lo.float().log_softmax(-1).transpose(0,1).cpu(),tt,nn_,mm,zero_infinity=True)
    opt.zero_grad();l.backward();torch.nn.utils.clip_grad_norm_(net.parameters(),1.);opt.step()
    if a.rest and GPU: time.sleep(.008)
a1,m1=test(held);print('after:  their kept-back lines',a1,'/',len(held),m1,'| strangers',round(score(net,X)[0],3));torch.save({'w':net.state_dict(),'cfg':net.cfg},OUT)
