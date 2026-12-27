import torch,torch.nn as nn,torch.nn.functional as F,math
from ink2 import TOK,P
FAST=True
FX=torch.tensor([.25,.5,1.,2.,4.,8.]); FI=torch.tensor([1/64,1/32,1/16,1/8,1/4,1/2,1.])
def feats(p,flag): # p: B,T,P,2 in line heights; flag: B,T
    c=(p.amin(2)+p.amax(2))/2; r=(p-c[:,:,None])*4
    end=p[:,:,-1]; prev=torch.cat([p[:,:1,0],end[:,:-1]],1); d=(p[:,:,0]-prev).clamp(-4,4)
    fx=FX.to(p.device); a=c[...,None]*fx; i=torch.arange(p.shape[1],device=p.device)[None,:,None]*FI.to(p.device); i=i.expand(p.shape[0],-1,-1)
    return torch.cat([r.flatten(2),d,c[...,1:],(flag&1)[...,None].float(),(flag>>1)[...,None].float(),a.sin().flatten(2),a.cos().flatten(2),i.sin(),i.cos()],-1)
IN=16+2+1+2+24+14
class Block(nn.Module):
    def __init__(s,d,h,drop):
        super().__init__(); s.h=h; s.n1=nn.LayerNorm(d); s.n2=nn.LayerNorm(d); s.qkv=nn.Linear(d,3*d); s.o=nn.Linear(d,d); s.a=nn.Linear(d,4*d); s.b=nn.Linear(4*d,d); s.drop=drop
    def forward(s,x,mask):
        B,T,D=x.shape; q,k,v=s.qkv(s.n1(x)).view(B,T,3,s.h,D//s.h).permute(2,0,3,1,4)
        v=F.scaled_dot_product_attention(q,k,v,attn_mask=mask[:,None,None]) if FAST else ((q@k.transpose(-1,-2))/math.sqrt(D//s.h)).masked_fill(~mask[:,None,None],-1e9).softmax(-1)@v
        x=x+F.dropout(s.o(v.transpose(1,2).reshape(B,T,D)),s.drop,s.training)
        return x+F.dropout(s.b(F.relu(s.a(s.n2(x)))),s.drop,s.training)
class Net(nn.Module):
    def __init__(s,d=192,L=7,h=6,drop=.1):
        super().__init__(); s.cfg=dict(d=d,L=L,h=h); s.i=nn.Linear(IN,d); s.b=nn.ModuleList(Block(d,h,drop) for _ in range(L)); s.n=nn.LayerNorm(d); s.o=nn.Linear(d,len(TOK))
    def forward(s,p,flag,mask):
        x=s.i(feats(p,flag))
        for b in s.b: x=b(x,mask)
        return s.o(s.n(x))
