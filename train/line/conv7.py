# The competition's TRAINING lines (never the 2016, 2019 or 2023 tests): tokens, strokes, which strokes make which symbol, and who wrote them
import re,glob,os,html,pickle,zlib,collections,numpy as np
from ink2 import tokens,Bad,scale
R='../crohme23/TC11_CROHME23/INKML/train/';SYM={'\\sqrt':'√','\\sin':'sin','\\cos':'cos','\\tan':'tan','\\log':'log','\\lim':'lim','\\theta':'θ','\\pi':'π','\\sum':'Σ','\\int':'∫','\\times':'×','\\div':'÷','\\leq':'≤','\\geq':'≥','\\pm':'±','\\lt':'<','\\gt':'>','\\alpha':'α','\\beta':'β','\\infty':'∞','\\{':'{','\\}':'}','\\prime':"'",'\\mu':'μ','\\lambda':'λ','\\Delta':'Δ','\\cdot':'·','\\ldots':'...'}
def tex(s):
    s=html.unescape(s).strip().strip('$').strip();s=re.sub(r'\\mbox\s*\{\s*\$?([^{}$]*)\$?\s*\}',r'\1',s)
    s=re.sub(r'\\(sin|cos|tan|log|ln|lim|exp|max|min)(?![a-zA-Z])',r' \1 ',s);s=re.sub(r'\\(left|right|displaystyle|limits|quad|qquad|mathrm|mbox|rm)(?![a-zA-Z])','',s);return s.replace('\\ldots','...').replace('\\cdots','\\cdot\\cdot\\cdot').replace('\\lbrack','[').replace('\\rbrack',']')
L=[];bad=0
for f in sorted(glob.glob(R+'CROHME2019/*.inkml')+glob.glob(R+'CROHME2023_train/*.inkml')):
    s=open(f,encoding='utf8',errors='replace').read();m=re.search(r'<annotation type="truth">([^<]*)</annotation>',s)
    if not m: bad+=1;continue
    try: t=tokens(tex(m[1]))
    except (Bad,IndexError): bad+=1;continue
    ids=[];st=[]
    for x in re.finditer(r'<trace [^>]*?id="([^"]+)"[^>]*>([^<]*)',s):
        p=[[float(v) for v in q.split()[:2]] for q in x[2].strip().split(',') if q.strip()]
        if p: ids.append(x[1]);st.append(np.array(p,np.float32))
    if not st: bad+=1;continue
    seg=[];ix={k:i for i,k in enumerate(ids)}
    for g in re.split(r'<traceGroup ',s[s.find('<traceGroup'):])[1:]:
        l=re.search(r'type="truth">([^<]*)',g);v=[ix[k] for k in re.findall(r'traceDataRef="([^"]+)"',g) if k in ix]
        if l and v: c=html.unescape(l[1]).strip();seg.append((SYM.get(c,c),v))
    w=re.search(r'<annotation type="writer">([^<]*)',s);who=(w[1].strip() if w and w[1].strip() else re.sub(r'[_-]?\w*\.inkml$','',os.path.basename(f)));H=scale(st);L.append(dict(t=t,st=[q/H for q in st],seg=seg,who=who,f=os.path.basename(f),dev=zlib.crc32(who.encode())%100<13))
W=collections.Counter(x['who'] for x in L);print(len(L),'lines,',bad,'skipped,',len(W),'writers; kept back for practice tests:',sum(x['dev'] for x in L),'lines by',len({x['who'] for x in L if x['dev']}))
F={}
for x in L:
    if x['dev']: continue
    for c,v in x['seg']:
        st=[x['st'][i] for i in v];a=np.concatenate(st);w,h=np.ptp(a[:,0]),np.ptp(a[:,1])
        if c=='-' and w>1.35: c='bar'
        if len(st)>5 or not(len(c)==1 or c in('bar','sin','cos','tan','log')): continue
        F.setdefault(x['who'],{}).setdefault(c,[]).append(st)
print('writers with symbols',len(F),'| distinct symbols',len({c for d in F.values() for c in d}),'| pieces',sum(len(v) for d in F.values() for v in d.values()));pickle.dump((L,F),open('crohme7.pkl','wb'))
