# Practice tests from the 76 writers kept back: their real lines, and lines with real-life habits
import pickle,json,random,numpy as np,gen7
from ink2 import *
L,F=pickle.load(open('crohme7.pkl','rb'));D=[x for x in L if x['dev']];plain_={'Ƒ':'((','¦':')/('}
def text(t):
    s='';st=[]
    for c in t:
        if c=='Ƒ': s+='((';st.append('))')
        elif c=='¦': s+=')/('
        elif c in'^√_': s+=c+'(';st.append(')')
        elif c=='}': s+=st.pop()
        else: s+='×' if c=='·' else c
    return s
json.dump([dict(want=text(x['t']),t=[ID[c] for c in x['t']],strokes=[q.round(4).tolist() for q in x['st']],who=x['who'],set='dev7',file=x['f']) for x in D],open('dev7.json','w',encoding='utf8'),ensure_ascii=False)
gen7.init();gen7.LINES=D;gen7.FW=[d for w,d in ((x,{}) for x in {z['who'] for z in D}) ]
fonts={}
for x in D:
    for c,v in x['seg']:
        st=[x['st'][i] for i in v];a=np.concatenate(st);w=np.ptp(a[:,0])
        if c=='-' and w>1.35: c='bar'
        if len(st)<=5 and (len(c)==1 or c in('bar','sin','cos','tan','log')): fonts.setdefault(x['who'],{}).setdefault(c,[]).append(st)
gen7.FW=[d for d in fonts.values() if len(d)>=14];gen7.UW=gen7.FW;r=random.Random(77);H=[];cap=[]
gen7.finish=lambda S,t,r,order=.4:(cap.append((S,t)) or None)
gen7.real((99,list(range(len(D))),1));H+=cap[2::3]
while len(H)<2200:
    L_=gen7.content(r);w=gen7.W(r)
    try:
        if ('gap',) in L_: i=L_.index(('gap',));A,a=gen7.lay(w,L_[:i]);B,b=gen7.lay(w,L_[i+1:]);G=A+gen7.put(B,gen7.gbox(A)[2]+.5-gen7.gbox(B)[0],0);t=a+b
        else: G,t=gen7.lay(w,L_)
    except gen7.Miss: continue
    H.append((gen7.habits(r,G,1.3),t))
H=[(S,t) for S,t in H if len(t)<=36 and len(S)<=60]
json.dump([dict(want=text(t),t=[ID[c] for c in t],strokes=[np.asarray(q).round(4).tolist() for q in S],set='hab7') for S,t in H],open('hab7.json','w',encoding='utf8'),ensure_ascii=False);print('real practice lines',len(D),'| with habits',len(H),'| fonts',len(gen7.FW))
