// node train.cjs hidden epochs seed all(0/1) out
const fs=require('fs'),lib=require('./lib.cjs'),{build}=require('./shapes.cjs');const [H,E,seed,all]=process.argv.slice(2,6).map(Number),out=process.argv[6];
let r0=seed*7919+1;const rnd=()=>{r0=(r0*1664525+1013904223)>>>0;return r0/4294967296},rn=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.2832*rnd());
const {features,CLASSES}=require('./net.cjs');const LET='abcdefghijklmnopqrstuvwz';
const D=build('0123456789()<>xy'+LET).filter(q=>CLASSES.includes(q.c));const ws=[...new Set(D.map(q=>q.w))].filter(w=>w!=='syn');const held=new Set(ws.filter((_,i)=>i%4===0));
for(const f of ['tra','tes']){const L=fs.readFileSync(__dirname+'/data/pendigits-orig.'+f,'utf8').split('\n');let c=null,st=null,cur=null,n=0;const push=()=>{if(c!==null&&st.length)D.push({c,w:'pd',st})};for(const l of L){if(l.startsWith('.SEGMENT')){push();c=l.match(/"(\d)"/)[1];st=[]}else if(l.startsWith('.PEN_DOWN')){cur=[];}else if(l.startsWith('.PEN_UP')){if(cur&&cur.length&&st)st.push(cur);cur=null}else if(cur){const q=l.trim().split(/\s+/).map(Number);if(q.length===2)cur.push([q[0],-q[1]])}}push()}
const tr=D.filter(q=>all||!held.has(q.w)),te=D.filter(q=>held.has(q.w));
const byC=CLASSES.map(c=>tr.filter(q=>q.c===c)),old=byC.map(a=>a.filter(q=>q.w!=='pd'));const LETS='abcdefghijklmnopqrstuvwz';const pool=[];CLASSES.forEach((c,i)=>{if(c!=='?')for(let k=0;k<(LETS.includes(c)?2:'xy+'.includes(c)?6:4);k++)pool.push(i)});
const J=CLASSES.length-1,box=lib.ink.boxOf;
const straight=s=>{const a=s[0],b=s.at(-1),d=Math.hypot(b[0]-a[0],b[1]-a[1]);let l=0;for(let i=1;i<s.length;i++)l+=Math.hypot(s[i][0]-s[i-1][0],s[i][1]-s[i-1][1]);return d>.93*l};
const multi=tr.filter(q=>q.w!=='pd'&&q.st.length>1&&'45xykt7π'.includes(q.c)),singles=tr.filter(q=>q.w!=='pd');
const place=(st,x,h)=>{const b=box(st),k=h/(Math.max(b.h,.5*b.w)||1);return st.map(s=>s.map(([X,Y])=>[(X-b.x0)*k+x,(Y-b.y1)*k]))};
function junk(){if(rnd()<.35){for(let t=0;t<20;t++){const q=multi[rnd()*multi.length|0],s=q.st[rnd()*q.st.length|0];if(straight(s)&&!(s[0][0]<s.at(-1)[0]===s[0][1]<s.at(-1)[1]&&Math.abs(s[0][0]-s.at(-1)[0])>.4*Math.abs(s[0][1]-s.at(-1)[1])))continue;return[s]}}
 const a=singles[rnd()*singles.length|0],b=singles[rnd()*singles.length|0];const A=place(a.st,0,80+rnd()*40),w=box(A).w;let B=place(b.st,w+rnd()*30-5,80+rnd()*40);if(rnd()<.3)B=B.slice(0,1);if(rnd()<.25)B=[[[w+5,-45],[w+55,-47]]];if(rnd()<.12){const g=8+rnd()*10,q=-52+rnd()*14,W=30+rnd()*25,z=w+4+rnd()*20;B=[[[z,q],[z+W,q-2+rnd()*4]],[[z,q+g],[z+W,q+g-2+rnd()*4]]]}if(rnd()<.2)B=B.map(s=>s.map(([x,y])=>[x*.6+w*.4,y*.6-70]));return[...A,...B]}
function warp(st){const b=box(st),z=Math.max(b.w,b.h)||1,an=rn()*.12,sh=rn()*.15,sx=Math.exp(rn()*.18),c=Math.cos(an),s=Math.sin(an);const ax=rn()*.05,ay=rn()*.05,px=rnd()*6.3,py=rnd()*6.3,fx=2+rnd()*3,fy=2+rnd()*3;const flip=.12;
 let o=st.map(q=>{let p=q.map(([X,Y])=>{let x=(X-b.cx)/z,y=(Y-b.cy)/z;x+=ax*Math.sin(fx*y+px);y+=ay*Math.sin(fy*x+py);x=x*sx+sh*y;return[x*c-y*s,x*s+y*c]});if(rnd()<flip)p=p.slice().reverse();const dx=rn()*.025,dy=rn()*.025;return st.length>1?p.map(([x,y])=>[x+dx,y+dy]):p});return o}
const N=features([[[0,0],[1,1]]]).length,C=CLASSES.length;
const W1=new Float32Array(N*H).map(()=>rn()*Math.sqrt(2/N)),B1=new Float32Array(H),W2=new Float32Array(H*C).map(()=>rn()*Math.sqrt(1/H)),B2=new Float32Array(C);
const P=[W1,B1,W2,B2],G=P.map(p=>new Float32Array(p.length)),M=P.map(p=>new Float32Array(p.length)),V=P.map(p=>new Float32Array(p.length));
const h=new Float32Array(H),z=new Float32Array(C),gh=new Float32Array(H);
function fwd(f,drop){for(let j=0;j<H;j++){let s=B1[j];const o=j*N;for(let i=0;i<N;i++)s+=W1[o+i]*f[i];h[j]=s>0&&!(drop&&rnd()<.2)?(drop?s/.8:s):0}let m=-1e9;for(let k=0;k<C;k++){let s=B2[k];const o=k*H;for(let j=0;j<H;j++)s+=W2[o+j]*h[j];z[k]=s;if(s>m)m=s}let t=0;for(let k=0;k<C;k++)t+=z[k]=Math.exp(z[k]-m);for(let k=0;k<C;k++)z[k]/=t}
const nj=1300,per=6400,BS=32,steps=Math.ceil(per*E/BS);const t0=Date.now();
for(let st=1;st<=steps;st++){G.forEach(g=>g.fill(0));for(let b=0;b<BS;b++){let y,s;if(rnd()<nj/per){y=J;s=junk()}else{y=pool[rnd()*pool.length|0];const a=byC[y].length>old[y].length&&rnd()<.6?byC[y]:old[y];s=a[rnd()*a.length|0].st}const f=features(warp(s));fwd(f,true);gh.fill(0);for(let k=0;k<C;k++){const g=z[k]-(k===y?.95:0)-.05/C;const o=k*H;G[3][k]+=g;for(let j=0;j<H;j++)if(h[j]){gh[j]+=g*W2[o+j];G[2][o+j]+=g*h[j]}}for(let j=0;j<H;j++)if(h[j]){const g=gh[j]/.8,o=j*N;G[1][j]+=g;for(let i=0;i<N;i++)G[0][o+i]+=g*f[i]}}
 const lr=.002*(.5+.5*Math.cos(Math.PI*st/steps))+1e-5,c1=1-.9**st,c2=1-.999**st;P.forEach((p,q)=>{const g=G[q],m=M[q],v=V[q];for(let i=0;i<p.length;i++){const x=g[i]/BS;m[i]=.9*m[i]+.1*x;v[i]=.999*v[i]+.001*x*x;p[i]-=lr*(m[i]/c1/(Math.sqrt(v[i]/c2)+1e-7)+(q%2?0:.01*p[i]))}})}
let ok=0;for(const q of te){fwd(features(q.st));if(CLASSES[z.indexOf(Math.max(...z))]===q.c)ok++}
console.log(`H${H} E${E} s${seed} all${all} ${((Date.now()-t0)/1000).toFixed(0)}s  UJI held-out writers ${(100*ok/te.length).toFixed(1)}% (n=${te.length})${all?' [trained on them]':''}`);
fs.writeFileSync(out,JSON.stringify({H,W1:[...W1],B1:[...B1],W2:[...W2],B2:[...B2]}));
