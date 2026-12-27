# Strokes in reading order, whatever order they were written in. The same rule as readingOrder() in line.js
import numpy as np
class K: __slots__=('i','s','a','b','c','d','w','h','x','y')
def reading_order(strokes):
    A=[]
    for i,s in enumerate(strokes):
        k=K();k.i=i;k.s=s;k.a,k.b=float(s[:,0].min()),float(s[:,1].min());k.c,k.d=float(s[:,0].max()),float(s[:,1].max());k.w=k.c-k.a;k.h=k.d-k.b;k.x=(k.a+k.c)/2;k.y=(k.b+k.d)/2;A.append(k)
    # the app's rule has a few sizes in pixels, for writing about 30 pixels high
    hs=sorted(max(k.h,0 if k.w>3*k.h else .5*k.w) for k in A);px=(hs[int(len(hs)*.7)] or 1.)/30
    def root(k):
        if k.w<.5*k.h or len(k.s)<4: return False
        lo=int(np.argmax(k.s[:,1]));e=k.s[-1];return 0<lo<len(k.s)-1 and e[1]<k.b+.35*k.h and e[0]>k.c-.15*k.w and k.s[lo][0]<k.a+.6*k.w and k.s[0][1]>k.b+.25*k.h
    flat=lambda k:k.h<.3*k.w
    def go(L):
        if len(L)<2: return L
        L=sorted(L,key=lambda q:q.a);cols=[];end=-1e9
        for k in L:
            if not cols or k.a+min(.12*k.w,2*px)>end: cols.append([k])
            else: cols[-1].append(k)
            end=max(end,k.c)
        if len(cols)>1: return [z for c in cols for z in go(c)]
        W=end-L[0].a
        sign=next((k for k in L if k.w>.45*W and root(k) and any(q is not k and q.x>k.a+.2*k.w and q.x<k.c and q.y>k.b for q in L)),None)
        if sign:
            un=[q for q in L if q is not sign and q.x>sign.a+.1*sign.w and q.x<sign.c and q.y>sign.b-.05*sign.h];rest=[q for q in L if q is not sign and q not in un];pre=[q for q in rest if q.x<sign.x]
            return [*go(pre),sign,*go(un),*go([q for q in rest if q not in pre])]
        for k in sorted((k for k in L if k.w>.5*W and k.h<.25*k.w),key=lambda k:-k.w):
            o=[q for q in L if q is not k and q.x>k.a-.1*k.w and q.x<k.c+.1*k.w];up=[q for q in o if q.y<k.y];dn=[q for q in o if q.y>=k.y];big=lambda q:q.h>.15*k.w or q.h>3*px
            if up and dn and not(all(map(flat,up)) and all(map(flat,dn))) and any(map(big,up)) and any(map(big,dn)):
                out=[q for q in L if q is not k and q not in o];pre=[q for q in out if q.x<k.x];return [*go(pre),*go(up),k,*go(dn),*go([q for q in out if q not in pre])]
        sets=[]
        for k in L:
            for S in sets:
                if any(min(k.c,q.c)-max(k.a,q.a)>=.5*min(k.w,q.w)-.01*px and (q.a<k.x<q.c or k.a<q.x<k.c) for q in S): S.append(k);break
            else: sets.append([k])
        return [z for S in sorted(sets,key=lambda S:min(k.x for k in S)) for z in sorted(S,key=lambda k:k.i)]
    return [k.i for k in go(A)]
