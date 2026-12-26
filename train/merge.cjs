const fs=require('fs');const ms=process.argv.slice(3).map(f=>JSON.parse(fs.readFileSync(f)));const n=ms.length,C=ms[0].B2.length,W2=[];
for(let k=0;k<C;k++)for(const m of ms)for(let j=0;j<m.H;j++)W2.push(m.W2[k*m.H+j]/n);
fs.writeFileSync(process.argv[2],JSON.stringify({H:ms.reduce((s,m)=>s+m.H,0),W1:ms.flatMap(m=>m.W1),B1:ms.flatMap(m=>m.B1),W2,B2:ms[0].B2.map((_,k)=>ms.reduce((s,m)=>s+m.B2[k],0)/n)}));
