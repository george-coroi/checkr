import os;os.environ['HIP_VISIBLE_DEVICES']='-1'
import sys,torch,json,base64,numpy as np
from ink import TOK
c=torch.load(sys.argv[1],map_location='cpu');parts=[];data=b''
for k,v in c['w'].items():
    a=v.float().numpy();rows=a.reshape(a.shape[0],-1) if a.ndim>1 else a.reshape(1,-1);s=np.maximum(np.abs(rows).max(1),1e-9)/127
    data+=np.clip(np.round(rows/s[:,None]),-127,127).astype(np.int8).tobytes();parts.append([k,a.size,[float('%.5g'%x) for x in s]])
o=dict(tokens=TOK,**c['cfg'],habits=json.load(open('lm.json',encoding='utf8')),parts=parts,data=base64.b64encode(data).decode())
open(sys.argv[2],'w',encoding='utf8',newline='\n').write(sys.argv[3].replace('\\n','\n')+'const READER = '+json.dumps(o,ensure_ascii=False,separators=(',',':'))+";\nif (typeof module !== 'undefined') module.exports = { READER };\n")
print(round(os.path.getsize(sys.argv[2])/1e6,2),'MB')
