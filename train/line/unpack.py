import numpy as np,os
for s in('train','synthetic','gcse','gcse2','symbols','valid','test'):
    if os.path.exists(f'raw/{s}.p.npy') or not os.path.exists(s+'.npz') : continue
    os.makedirs('raw',exist_ok=True);z=np.load(s+'.npz')
    for k in'fnmtp': np.save(f'raw/{s}.{k}.npy',z[k])
    print(s,'ready',flush=True)
